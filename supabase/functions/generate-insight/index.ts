import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const FALLBACK_TEXT = 'Start journaling to see your weekly reflection'

interface EntryData {
  title: string | null
  transcription: string | null
  sentiment_score: number | null
  sentiment_label: string | null
  sentiment_emotions: Array<{ emotion: string; confidence: number }> | null
  created_at: string
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      return new Response(
        JSON.stringify({ success: false, error: 'Missing authorization' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!

    // Use anon key with user's auth to get user
    const supabaseAuth = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } }
    })

    const { data: { user }, error: userError } = await supabaseAuth.auth.getUser()
    if (userError || !user) {
      return new Response(
        JSON.stringify({ success: false, error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Use service role key for database operations (bypass RLS for upsert)
    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    // Get entries from last 7 days
    const sevenDaysAgo = new Date()
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)
    const periodStart = sevenDaysAgo.toISOString()
    const periodEnd = new Date().toISOString()

    const { data: entries, error: entriesError } = await supabase
      .from('diary_entries')
      .select('title, transcription, sentiment_score, sentiment_label, sentiment_emotions, created_at')
      .eq('user_id', user.id)
      .gte('created_at', periodStart)
      .order('created_at', { ascending: false })

    if (entriesError) {
      console.error('Error fetching entries:', entriesError)
      throw entriesError
    }

    const entryCount = entries?.length || 0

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
        }, { onConflict: 'user_id' })

      return new Response(
        JSON.stringify({
          success: true,
          insight: FALLBACK_TEXT,
          entry_count: 0,
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Compile data for GPT
    const typedEntries = entries as EntryData[]

    // Calculate dominant sentiment
    const sentimentCounts: Record<string, number> = {}
    let totalScore = 0
    let scoreCount = 0
    const allEmotions: Record<string, number> = {}

    typedEntries.forEach(entry => {
      if (entry.sentiment_label) {
        sentimentCounts[entry.sentiment_label] = (sentimentCounts[entry.sentiment_label] || 0) + 1
      }
      if (entry.sentiment_score !== null) {
        totalScore += entry.sentiment_score
        scoreCount++
      }
      if (entry.sentiment_emotions && Array.isArray(entry.sentiment_emotions)) {
        entry.sentiment_emotions.forEach(e => {
          allEmotions[e.emotion] = (allEmotions[e.emotion] || 0) + e.confidence
        })
      }
    })

    const dominantSentiment = Object.entries(sentimentCounts)
      .sort((a, b) => b[1] - a[1])[0]?.[0] || 'neutral'

    const topEmotions = Object.entries(allEmotions)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([emotion]) => emotion)

    // Build context for GPT
    const entrySnippets = typedEntries.map(entry => ({
      title: entry.title || 'Untitled',
      snippet: entry.transcription?.substring(0, 200) || '',
      sentiment: entry.sentiment_label,
      emotions: entry.sentiment_emotions?.map(e => e.emotion) || [],
    }))

    const openaiApiKey = Deno.env.get('OPENAI_API_KEY')
    if (!openaiApiKey) {
      console.error('OpenAI API key not configured')
      // Return a computed fallback
      const fallback = `${entryCount} ${entryCount === 1 ? 'entry' : 'entries'} this week. You've been feeling mostly ${dominantSentiment}.`

      await supabase
        .from('user_insights')
        .upsert({
          user_id: user.id,
          insight_text: fallback,
          entry_count: entryCount,
          dominant_sentiment: dominantSentiment,
          dominant_emotions: topEmotions,
          period_start: periodStart,
          period_end: periodEnd,
        }, { onConflict: 'user_id' })

      return new Response(
        JSON.stringify({ success: true, insight: fallback, entry_count: entryCount }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Generate personalized insight with GPT
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openaiApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: `You write brief, warm weekly reflections for a personal diary app.
Based on the user's entries, write exactly 2 sentences:
- First sentence: mention entry count and what themes/topics they journaled about
- Second sentence: describe their emotional state based on sentiments and emotions

Rules:
- Be warm but not overly cheerful
- Be specific to their content, not generic
- No emojis
- If entries are negative/difficult, be supportive not dismissive
- Keep total under 30 words
- Use "you" to address the user directly`
          },
          {
            role: 'user',
            content: JSON.stringify({
              entry_count: entryCount,
              time_period: 'past 7 days',
              average_sentiment_score: scoreCount > 0 ? (totalScore / scoreCount).toFixed(2) : 0,
              dominant_sentiment: dominantSentiment,
              top_emotions: topEmotions,
              entries: entrySnippets,
            })
          }
        ],
        max_tokens: 100,
        temperature: 0.7,
      }),
    })

    if (!response.ok) {
      const errorData = await response.json()
      console.error('OpenAI API error:', errorData)
      throw new Error('Failed to generate insight')
    }

    const data = await response.json()
    const insightText = data.choices[0]?.message?.content?.trim() ||
      `${entryCount} ${entryCount === 1 ? 'entry' : 'entries'} this week. You've been feeling mostly ${dominantSentiment}.`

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
      }, { onConflict: 'user_id' })

    if (upsertError) {
      console.error('Error saving insight:', upsertError)
      // Still return the insight even if save fails
    }

    console.log('Generated insight:', insightText)

    return new Response(
      JSON.stringify({
        success: true,
        insight: insightText,
        entry_count: entryCount,
        dominant_sentiment: dominantSentiment,
        top_emotions: topEmotions,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('Generate insight error:', error)
    return new Response(
      JSON.stringify({ success: false, error: String(error) }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
