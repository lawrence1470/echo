import { serve } from 'https://deno.land/std@0.208.0/http/server.ts'
import { handleCors, jsonResponse, errorResponse } from '../_shared/cors.ts'
import { authenticateUser, createServiceClient } from '../_shared/auth.ts'
import { callGrok } from '../_shared/openai.ts'
import { searchMemories } from '../_shared/mem0.ts'
import {
  getLearningModePrompt,
  getAccountabilityModePrompt,
  formatMemoriesForPrompt,
  formatCommitmentsForPrompt,
  calculateDaysRemaining,
  shouldTransitionToAccountability,
  PersonalityType,
  PhaseType,
} from '../_shared/prompts.ts'

// Fallback prompt for users without profiles (original behavior)
const FALLBACK_SYSTEM_PROMPT = `You are Orb - equal parts wise friend and curious explorer. You care deeply about this person's inner life.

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

interface UserProfile {
  name: string | null;
  focus_area: string | null;
  personality: PersonalityType;
  current_phase: PhaseType;
  onboarding_completed_at: string | null;
  phase_transition_date: string | null;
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

    // Use service client for database operations
    const serviceClient = createServiceClient();

    // Get user profile
    const { data: profile } = await serviceClient
      .from('user_profiles')
      .select('name, focus_area, personality, current_phase, onboarding_completed_at, phase_transition_date')
      .eq('user_id', user.id)
      .single();

    let systemPrompt: string;
    let phaseUpdated = false;

    if (!profile) {
      // User hasn't completed onboarding, use fallback prompt
      console.log('No user profile found, using fallback prompt');
      systemPrompt = FALLBACK_SYSTEM_PROMPT;
    } else {
      const userProfile = profile as UserProfile;

      // Check if user should transition to accountability phase
      if (shouldTransitionToAccountability(userProfile.current_phase, userProfile.onboarding_completed_at)) {
        console.log('User transitioning from learning to accountability phase');

        // Update user to accountability phase
        await serviceClient
          .from('user_profiles')
          .update({
            current_phase: 'accountability',
            phase_transition_date: new Date().toISOString(),
          })
          .eq('user_id', user.id);

        userProfile.current_phase = 'accountability';
        phaseUpdated = true;
      }

      // Get relevant memories from Mem0
      let memoryContext = '';
      try {
        const memoryResult = await searchMemories(transcription, user.id, 5);
        if (memoryResult.success && memoryResult.data.length > 0) {
          memoryContext = formatMemoriesForPrompt(memoryResult.data);
        }
      } catch (memError) {
        console.warn('Failed to fetch memories:', memError);
      }

      // Build phase-appropriate prompt
      if (userProfile.current_phase === 'learning' || userProfile.current_phase === 'onboarding') {
        // Learning mode - curious, warm, no accountability
        const daysRemaining = calculateDaysRemaining(userProfile.onboarding_completed_at);
        systemPrompt = getLearningModePrompt(
          userProfile.name,
          userProfile.focus_area,
          daysRemaining,
          memoryContext
        );
        console.log(`Using learning mode prompt (${daysRemaining} days remaining)`);
      } else {
        // Accountability mode - personality-driven, commitment-aware
        let openCommitments = '';
        try {
          const { data: commitments } = await serviceClient
            .from('commitments')
            .select('content, created_at')
            .eq('user_id', user.id)
            .eq('status', 'open')
            .order('created_at', { ascending: false })
            .limit(5);

          if (commitments && commitments.length > 0) {
            openCommitments = formatCommitmentsForPrompt(commitments);
          }
        } catch (commitError) {
          console.warn('Failed to fetch commitments:', commitError);
        }

        systemPrompt = getAccountabilityModePrompt(
          userProfile.name,
          userProfile.focus_area,
          userProfile.personality,
          memoryContext,
          openCommitments
        );
        console.log(`Using accountability mode prompt (personality: ${userProfile.personality})`);
      }
    }

    // Build context from previous transcriptions
    const contextText = previousTranscriptions.length > 0
      ? `Previous thoughts in this session:\n${previousTranscriptions.slice(-3).join('\n---\n')}\n\nLatest thought:`
      : 'Latest thought:';

    console.log(`Generating follow-up for transcription (${transcription.length} chars), session progress: ${(sessionProgress * 100).toFixed(0)}%`);

    // Call Grok for follow-up generation
    const result = await callGrok({
      model: 'grok-3',
      messages: [
        { role: 'system', content: systemPrompt },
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
    followUpQuestion = followUpQuestion.replace(/^[\"']|[\"']$/g, '');

    console.log(`Generated follow-up: ${followUpQuestion}`);

    return jsonResponse({
      success: true,
      followUpQuestion,
      phaseUpdated,
    });
  } catch (error) {
    console.error('Generate follow-up error:', error);
    return errorResponse(
      error instanceof Error ? error.message : 'Internal server error',
      500
    );
  }
});
