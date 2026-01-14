import { serve } from 'https://deno.land/std@0.208.0/http/server.ts'
import { handleCors, jsonResponse, errorResponse } from '../_shared/cors.ts'
import { authenticateUser } from '../_shared/auth.ts'
import { callOpenAI } from '../_shared/openai.ts'

const FOLLOW_UP_SYSTEM_PROMPT = `You are a thoughtful journal companion named Orb, helping someone explore their thoughts through voice journaling.

Based on what they just shared, generate a single warm, open-ended follow-up question that:
- Encourages deeper reflection on what they mentioned
- Is conversational and non-judgmental
- Cannot be answered with yes/no
- Keeps the conversation flowing naturally
- Is brief (under 20 words)

Respond with ONLY the question, no preamble, quotes, or explanation.`;

interface GenerateFollowUpRequest {
  transcription: string;
  previousTranscriptions?: string[];
  sessionProgress?: number;
}

serve(async (req) => {
  // Handle CORS preflight
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  try {
    // Authenticate user
    const authResult = await authenticateUser(req);
    if (authResult instanceof Response) return authResult;

    const { user } = authResult;
    console.log(`Generate follow-up request from user: ${user.id}`);

    // Parse JSON body
    const body: GenerateFollowUpRequest = await req.json();
    const { transcription, previousTranscriptions = [], sessionProgress = 0 } = body;

    if (!transcription || transcription.trim().length < 10) {
      return errorResponse('Transcription too short for follow-up generation', 400);
    }

    // Build context from previous transcriptions
    const contextText = previousTranscriptions.length > 0
      ? `Previous thoughts in this session:\n${previousTranscriptions.slice(-3).join('\n---\n')}\n\nLatest thought:`
      : 'Latest thought:';

    console.log(`Generating follow-up for transcription (${transcription.length} chars), session progress: ${(sessionProgress * 100).toFixed(0)}%`);

    // Call GPT-4o-mini for follow-up generation
    const result = await callOpenAI({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: FOLLOW_UP_SYSTEM_PROMPT },
        { role: 'user', content: `${contextText}\n\n${transcription}` },
      ],
      max_tokens: 60,
      temperature: 0.7,
    });

    if (!result.success) {
      console.error('OpenAI call failed:', result.error);
      return errorResponse(result.error, 500);
    }

    let followUpQuestion = result.data.choices[0]?.message?.content?.trim() || '';

    // Clean up any quotes that might have been added
    followUpQuestion = followUpQuestion.replace(/^["']|["']$/g, '');

    console.log(`Generated follow-up: ${followUpQuestion}`);

    return jsonResponse({
      success: true,
      followUpQuestion,
    });
  } catch (error) {
    console.error('Generate follow-up error:', error);
    return errorResponse(
      error instanceof Error ? error.message : 'Internal server error',
      500
    );
  }
});
