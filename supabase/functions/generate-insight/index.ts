import { serve } from 'https://deno.land/std@0.208.0/http/server.ts'
import { handleCors, jsonResponse, errorResponse } from '../_shared/cors.ts'
import { authenticateUser, createServiceClient } from '../_shared/auth.ts'
import { callOpenAI } from '../_shared/openai.ts'

const FALLBACK_TEXT = 'Start journaling to see your weekly reflection';

interface EntryData {
  title: string | null;
  transcription: string | null;
  sentiment_score: number | null;
  sentiment_label: string | null;
  sentiment_emotions: Array<{ emotion: string; confidence: number }> | null;
  created_at: string;
}

const SYSTEM_PROMPT = `You write brief, warm reflections for a personal voice diary app.
Based on the user's journal entries from the specified time period, write exactly 2 sentences:
- First sentence: mention entry count and the SPECIFIC themes/topics they journaled about (reference actual content, events, or thoughts)
- Second sentence: describe their emotional state based on the sentiments and emotions

Rules:
- Be warm but not overly cheerful
- Be SPECIFIC - mention actual topics, events, people, or thoughts from their entries
- No emojis
- If entries are negative/difficult, be supportive not dismissive
- Keep total under 40 words
- Use "you" to address the user directly
- Reference the time period naturally (e.g., "this week", "over the past month")`;

serve(async (req) => {
  // Handle CORS preflight
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  try {
    // Authenticate user
    const authResult = await authenticateUser(req);
    if (authResult instanceof Response) return authResult;

    const { user } = authResult;

    // Use service role client for database operations
    const supabase = createServiceClient();

    // Parse request body for custom date range
    const body = await req.json().catch(() => ({}));
    const { period_start: customStart, period_end: customEnd } = body;

    // Get entries from custom range or default to last 7 days
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const periodStart = customStart || sevenDaysAgo.toISOString();
    const periodEnd = customEnd || new Date().toISOString();
    const isCustomPeriod = Boolean(customStart);

    const { data: entries, error: entriesError } = await supabase
      .from('diary_entries')
      .select('title, transcription, sentiment_score, sentiment_label, sentiment_emotions, created_at')
      .eq('user_id', user.id)
      .gte('created_at', periodStart)
      .lte('created_at', periodEnd)
      .order('created_at', { ascending: false });

    if (entriesError) {
      console.error('Error fetching entries:', entriesError);
      return errorResponse('Failed to fetch entries', 500);
    }

    const entryCount = entries?.length || 0;

    // If no entries, save fallback and return
    if (entryCount === 0) {
      await supabase
        .from('user_insights')
        .upsert({
          user_id: user.id,
          insight_text: FALLBACK_TEXT,
          entry_count: 0,
          dominant_sentiment: null,
          dominant_emotions: null,
          period_start: periodStart,
          period_end: periodEnd,
        }, { onConflict: 'user_id' });

      return jsonResponse({
        success: true,
        insight: FALLBACK_TEXT,
        entry_count: 0,
      });
    }

    // Compile data for GPT
    const typedEntries = entries as EntryData[];

    // Calculate dominant sentiment
    const sentimentCounts: Record<string, number> = {};
    let totalScore = 0;
    let scoreCount = 0;
    const allEmotions: Record<string, number> = {};

    typedEntries.forEach((entry) => {
      if (entry.sentiment_label) {
        sentimentCounts[entry.sentiment_label] = (sentimentCounts[entry.sentiment_label] || 0) + 1;
      }
      if (entry.sentiment_score !== null) {
        totalScore += entry.sentiment_score;
        scoreCount++;
      }
      if (entry.sentiment_emotions && Array.isArray(entry.sentiment_emotions)) {
        entry.sentiment_emotions.forEach((e) => {
          allEmotions[e.emotion] = (allEmotions[e.emotion] || 0) + e.confidence;
        });
      }
    });

    const dominantSentiment = Object.entries(sentimentCounts)
      .sort((a, b) => b[1] - a[1])[0]?.[0] || 'neutral';

    const topEmotions = Object.entries(allEmotions)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([emotion]) => emotion);

    // Build context for GPT - use more content for better accuracy
    // For few entries, include more content; for many entries, use shorter snippets
    const maxContentLength = entryCount <= 3 ? 1500 : entryCount <= 7 ? 800 : 500;
    const entrySnippets = typedEntries.map((entry) => ({
      title: entry.title || 'Untitled',
      content: entry.transcription?.substring(0, maxContentLength) || '',
      sentiment: entry.sentiment_label,
      emotions: entry.sentiment_emotions?.map((e) => e.emotion) || [],
    }));

    // Format date range for context
    const startDate = new Date(periodStart);
    const endDate = new Date(periodEnd);
    const dateRangeStr = `${startDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - ${endDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;

    // Generate personalized insight with GPT
    const result = await callOpenAI({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        {
          role: 'user',
          content: JSON.stringify({
            entry_count: entryCount,
            date_range: dateRangeStr,
            overall_mood: dominantSentiment,
            top_emotions: topEmotions,
            journal_entries: entrySnippets,
          }),
        },
      ],
      max_tokens: 150,
      temperature: 0.7,
    });

    const insightText = result.success
      ? result.data.choices[0]?.message?.content?.trim() ||
        `${entryCount} ${entryCount === 1 ? 'entry' : 'entries'} this week. You've been feeling mostly ${dominantSentiment}.`
      : `${entryCount} ${entryCount === 1 ? 'entry' : 'entries'} this week. You've been feeling mostly ${dominantSentiment}.`;

    // Save to database
    const { error: upsertError } = await supabase
      .from('user_insights')
      .upsert({
        user_id: user.id,
        insight_text: insightText,
        entry_count: entryCount,
        dominant_sentiment: dominantSentiment,
        dominant_emotions: topEmotions,
        period_start: periodStart,
        period_end: periodEnd,
      }, { onConflict: 'user_id' });

    if (upsertError) {
      console.error('Error saving insight:', upsertError);
      // Still return the insight even if save fails
    }

    console.log('Generated insight:', insightText);

    return jsonResponse({
      success: true,
      insight: insightText,
      entry_count: entryCount,
      dominant_sentiment: dominantSentiment,
      top_emotions: topEmotions,
    });
  } catch (error) {
    console.error('Generate insight error:', error);
    return errorResponse(
      error instanceof Error ? error.message : String(error),
      500
    );
  }
});
