import { serve } from 'https://deno.land/std@0.208.0/http/server.ts'
import { handleCors, jsonResponse } from '../_shared/cors.ts'
import { authenticateUser } from '../_shared/auth.ts'
import { callGrok } from '../_shared/openai.ts'
import { getEntryProcessingPrompt, TakeawayType } from '../_shared/prompts.ts'

interface Takeaway {
  id: string;
  content: string;
  type: TakeawayType;
  validated: boolean;
  user_added: boolean;
}

interface ProcessResult {
  success: boolean;
  title: string;
  sentiment: {
    score: number;
    label: 'positive' | 'negative' | 'neutral' | 'mixed';
    emotions: Array<{ emotion: string; confidence: number }>;
  };
  takeaways: Takeaway[];
  error?: string;
}

const FALLBACK_RESULT: ProcessResult = {
  success: true,
  title: 'Untitled Entry',
  sentiment: {
    score: 0,
    label: 'neutral',
    emotions: [],
  },
  takeaways: [],
};

serve(async (req) => {
  // Handle CORS preflight
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  try {
    // Authenticate user
    const authResult = await authenticateUser(req);
    if (authResult instanceof Response) return authResult;

    // Parse request body
    const { transcription } = await req.json();

    if (!transcription || transcription.trim().length === 0) {
      return jsonResponse(FALLBACK_RESULT);
    }

    // Skip takeaway extraction for very short entries
    const skipTakeaways = transcription.trim().split(/\s+/).length < 20;

    // Get the processing prompt
    const prompt = getEntryProcessingPrompt(transcription.substring(0, 2000));

    // Call Grok for analysis
    const result = await callGrok({
      model: 'grok-3',
      messages: [
        { role: 'system', content: 'You analyze personal diary entries. Respond with valid JSON only.' },
        { role: 'user', content: prompt },
      ],
      max_tokens: 500,
      temperature: 0.4,
    });

    if (!result.success) {
      console.error('Grok API error:', result.error);
      return jsonResponse(FALLBACK_RESULT);
    }

    const content = result.data.choices[0]?.message?.content;

    if (!content) {
      console.error('No content in Grok response');
      return jsonResponse(FALLBACK_RESULT);
    }

    // Extract JSON from response (handle potential markdown code blocks)
    let jsonContent = content;
    const jsonMatch = content.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (jsonMatch) {
      jsonContent = jsonMatch[1].trim();
    }

    let parsed;
    try {
      parsed = JSON.parse(jsonContent);
    } catch (parseError) {
      console.error('Failed to parse Grok response:', parseError, 'Content:', content);
      return jsonResponse(FALLBACK_RESULT);
    }

    // Clean up title
    let title = parsed.title?.trim() || 'Untitled Entry';
    title = title.replace(/^["']|["']$/g, '');

    // Validate sentiment
    const score = Math.max(-1, Math.min(1, Number(parsed.sentiment?.score) || 0));
    const validLabels = ['positive', 'negative', 'neutral', 'mixed'] as const;
    const label = validLabels.includes(parsed.sentiment?.label)
      ? parsed.sentiment.label
      : score > 0.2 ? 'positive' : score < -0.2 ? 'negative' : 'neutral';

    // Parse emotions (if provided, otherwise derive from label)
    const emotions = Array.isArray(parsed.sentiment?.emotions)
      ? parsed.sentiment.emotions.slice(0, 5).map((e: { emotion?: string; confidence?: number }) => ({
          emotion: String(e.emotion || 'unknown'),
          confidence: Math.max(0, Math.min(1, Number(e.confidence) || 0.5)),
        }))
      : [];

    // Process takeaways
    const validTakeawayTypes: TakeawayType[] = ['feeling', 'person', 'commitment', 'event', 'insight'];
    const takeaways: Takeaway[] = [];

    if (!skipTakeaways && Array.isArray(parsed.takeaways)) {
      parsed.takeaways.forEach((t: { content?: string; type?: string }, index: number) => {
        if (t.content && typeof t.content === 'string') {
          const takeawayType = validTakeawayTypes.includes(t.type as TakeawayType)
            ? (t.type as TakeawayType)
            : 'insight';

          takeaways.push({
            id: `takeaway_${Date.now()}_${index}`,
            content: t.content.trim().substring(0, 100),
            type: takeawayType,
            validated: true, // Default to validated, user can uncheck
            user_added: false,
          });
        }
      });
    }

    const processResult: ProcessResult = {
      success: true,
      title,
      sentiment: { score, label, emotions },
      takeaways: takeaways.slice(0, 6), // Max 6 takeaways
    };

    console.log('Processed entry:', {
      title,
      sentiment: processResult.sentiment,
      takeawayCount: takeaways.length,
    });

    return jsonResponse(processResult);
  } catch (error) {
    console.error('Process entry error:', error);
    return jsonResponse({
      ...FALLBACK_RESULT,
      error: error instanceof Error ? error.message : String(error),
    });
  }
});
