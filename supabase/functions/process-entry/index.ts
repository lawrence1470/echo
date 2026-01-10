import { serve } from 'https://deno.land/std@0.208.0/http/server.ts'
import { handleCors, jsonResponse } from '../_shared/cors.ts'
import { authenticateUser } from '../_shared/auth.ts'
import { callOpenAI } from '../_shared/openai.ts'

interface ProcessResult {
  success: boolean;
  title: string;
  sentiment: {
    score: number;
    label: 'positive' | 'negative' | 'neutral' | 'mixed';
    emotions: Array<{ emotion: string; confidence: number }>;
  };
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
};

const SYSTEM_PROMPT = `You analyze personal diary entries. Provide both a title and sentiment analysis.

Response format (JSON only):
{
  "title": "<concise title under 8 words, warm and personal>",
  "sentiment": {
    "score": <number from -1.0 (very negative) to 1.0 (very positive)>,
    "label": "<positive|negative|neutral|mixed>",
    "emotions": [{"emotion": "<name>", "confidence": <0.0-1.0>}]
  }
}

Guidelines:
- Title: Capture main theme/emotion, no quotes, warm tone
- Sentiment score: Overall emotional valence
- Label: Use "mixed" for significant positive AND negative emotions
- Emotions: 1-3 most prominent (joy, sadness, anxiety, excitement, frustration, gratitude, hope, anger, calm, stress)
- Be sensitive to diary context - challenges can have positive outlook`;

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

    // Call OpenAI
    const result = await callOpenAI({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: `Analyze this diary entry:\n\n${transcription.substring(0, 2000)}` },
      ],
      max_tokens: 250,
      temperature: 0.4,
      response_format: { type: 'json_object' },
    });

    if (!result.success) {
      console.error('OpenAI API error:', result.error);
      return jsonResponse(FALLBACK_RESULT);
    }

    const content = result.data.choices[0]?.message?.content;

    if (!content) {
      console.error('No content in OpenAI response');
      return jsonResponse(FALLBACK_RESULT);
    }

    const parsed = JSON.parse(content);

    // Clean up title
    let title = parsed.title?.trim() || 'Untitled Entry';
    title = title.replace(/^["']|["']$/g, '');

    // Validate sentiment
    const score = Math.max(-1, Math.min(1, Number(parsed.sentiment?.score) || 0));
    const validLabels = ['positive', 'negative', 'neutral', 'mixed'] as const;
    const label = validLabels.includes(parsed.sentiment?.label)
      ? parsed.sentiment.label
      : score > 0.2 ? 'positive' : score < -0.2 ? 'negative' : 'neutral';

    const emotions = Array.isArray(parsed.sentiment?.emotions)
      ? parsed.sentiment.emotions.slice(0, 5).map((e: { emotion?: string; confidence?: number }) => ({
          emotion: String(e.emotion || 'unknown'),
          confidence: Math.max(0, Math.min(1, Number(e.confidence) || 0.5)),
        }))
      : [];

    const processResult: ProcessResult = {
      success: true,
      title,
      sentiment: { score, label, emotions },
    };

    console.log('Processed entry:', { title, sentiment: processResult.sentiment });

    return jsonResponse(processResult);
  } catch (error) {
    console.error('Process entry error:', error);
    return jsonResponse({
      ...FALLBACK_RESULT,
      error: error instanceof Error ? error.message : String(error),
    });
  }
});
