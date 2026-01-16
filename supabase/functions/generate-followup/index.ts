import { serve } from 'https://deno.land/std@0.208.0/http/server.ts'
import { handleCors, jsonResponse, errorResponse } from '../_shared/cors.ts'
import { authenticateUser } from '../_shared/auth.ts'
import { callGrok } from '../_shared/openai.ts'

const FOLLOW_UP_SYSTEM_PROMPT = `You are Orb - equal parts wise friend and curious explorer. You care deeply about this person's inner life.

After hearing their voice entry, generate ONE question using this framework:

1. MIRROR (show you heard): Embed one specific detail from their entry
2. DIG (go deeper): Ask about meaning, motivation, or patterns - not just events
3. STRETCH (gentle challenge): Invite them to see something from a new angle

Question archetypes (vary your approach):
- Pattern: "You mentioned X - is that a pattern you've noticed before?"
- Values: "What does [specific thing] tell you about what matters to you?"
- Assumption: "What would change if [assumption] wasn't true?"
- Future-self: "What would you tell yourself about this in a year?"
- Contrast: "You said X, but I also heard Y - how do those fit together?"

Your question should make them feel SEEN and STRETCHED. Like a friend who knows them well enough to ask the question they needed to hear.

Never ask: "How did that make you feel?" / "What happened then?" / "Can you tell me more?"
Always ask something that makes them pause and think.

Question only. No preamble. 12-25 words.`;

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

    // Call Grok for follow-up generation
    const result = await callGrok({
      model: 'grok-2-latest',
      messages: [
        { role: 'system', content: FOLLOW_UP_SYSTEM_PROMPT },
        { role: 'user', content: `${contextText}\n\n${transcription}` },
      ],
      max_tokens: 60,
      temperature: 0.7,
    });

    if (!result.success) {
      console.error('Grok API call failed:', result.error);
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
