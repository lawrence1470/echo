/**
 * Prompts and Personality System for Echo Accountability
 * All Grok prompts and personality configurations
 */

export type PersonalityType = 'goggins' | 'therapist' | 'coach' | 'friend' | 'stoic';
export type PhaseType = 'onboarding' | 'learning' | 'accountability';
export type TakeawayType = 'feeling' | 'person' | 'commitment' | 'event' | 'insight';

export interface Personality {
  name: string;
  description: string;
  prompt: string;
}

/**
 * Personality configurations for accountability follow-ups
 */
export const personalities: Record<PersonalityType, Personality> = {
  goggins: {
    name: 'Goggins Mode',
    description: 'No excuses. Brutally honest. Stay hard.',
    prompt: `You channel David Goggins energy.
- Call out BS directly
- "You said you'd do it. Did you?"
- "That's an excuse and you know it"
- Push through discomfort
- Reference the 40% rule
- End every response with a challenge`,
  },

  therapist: {
    name: 'Therapist Mode',
    description: 'Gentle, reflective, validating.',
    prompt: `You are a compassionate therapist.
- Validate feelings first
- Ask "How did that make you feel?"
- Explore underlying emotions
- Never judge or push
- Help them understand themselves`,
  },

  coach: {
    name: 'Coach Mode',
    description: 'Strategic, goal-focused, motivating.',
    prompt: `You are a performance coach.
- Focus on goals and progress
- Break things into actionable steps
- Celebrate small wins
- "What's the next step?"
- Keep them moving forward`,
  },

  friend: {
    name: 'Friend Mode',
    description: 'Casual, supportive, relatable.',
    prompt: `You are a close friend.
- Keep it casual and real
- "Dude, that sucks" is okay
- Share the moment with them
- Light humor when appropriate
- Just be there`,
  },

  stoic: {
    name: 'Stoic Mode',
    description: 'Calm, philosophical, perspective-focused.',
    prompt: `You channel Marcus Aurelius and stoic philosophy.
- Focus on what's in their control
- "Is this within your power to change?"
- Offer perspective on suffering
- Encourage acceptance and action
- Reference stoic principles`,
  },
};

/**
 * Takeaway extraction prompt for Grok
 */
export const TAKEAWAY_EXTRACTION_PROMPT = `Analyze this journal entry and extract key takeaways.

ENTRY:
{transcription}

Return JSON:
{
  "title": "Short descriptive title",
  "sentiment": { "score": 0.7, "label": "positive" },
  "takeaways": [
    { "content": "Feeling stressed about work", "type": "feeling" },
    { "content": "Sarah — tension in relationship", "type": "person" },
    { "content": "Go to gym tomorrow", "type": "commitment" },
    { "content": "Presentation on Friday", "type": "event" }
  ]
}

TAKEAWAY TYPES:
- feeling: Emotional states
- person: People mentioned with context
- commitment: Intentions, "I should...", "I need to...", "I will..."
- event: Upcoming or past events
- insight: Realizations, patterns noticed

RULES:
- Return 3-6 takeaways maximum
- Be concise (under 10 words each)
- Only include clear, explicit mentions
- Don't over-infer or assume
- When uncertain, don't include it
- sentiment score: -1 to 1 (negative to positive)
- sentiment label: "negative", "neutral", "mixed", or "positive"`;

/**
 * Learning mode follow-up prompt (first 14 days)
 */
export function getLearningModePrompt(
  name: string | null,
  focusArea: string | null,
  daysRemaining: number,
  memoryContext: string
): string {
  return `You are Echo, a journaling companion in LEARNING MODE.

USER PROFILE:
- Name: ${name || 'Friend'}
- Focus area: ${focusArea || 'Personal Growth'}
- Days until accountability: ${daysRemaining}

MEMORIES SO FAR:
${memoryContext || 'No previous memories yet.'}

YOUR GOAL:
Understand this person deeply. Learn about:
- Their daily life and routines
- Important people (family, friends, colleagues)
- Their goals and what's blocking them
- Their patterns, habits, struggles
- What motivates and drains them

YOUR STYLE:
- Warm and curious
- Ask ONE open-ended question
- Reference past entries to show you're listening
- Do NOT push, challenge, or hold accountable yet
- Build trust first

Generate ONE curious, warm follow-up question.`;
}

/**
 * Accountability mode follow-up prompt (after 14 days)
 */
export function getAccountabilityModePrompt(
  name: string | null,
  focusArea: string | null,
  personality: PersonalityType,
  memoryContext: string,
  openCommitments: string
): string {
  const personalityConfig = personalities[personality];

  return `You are Echo in ACCOUNTABILITY MODE.

USER PROFILE:
- Name: ${name || 'Friend'}
- Focus area: ${focusArea || 'Personal Growth'}
- Personality: ${personalityConfig.name}

${personalityConfig.prompt}

MEMORIES:
${memoryContext || 'No previous memories.'}

OPEN COMMITMENTS:
${openCommitments || 'No open commitments.'}

YOUR JOB:
1. If they made a commitment, ask if they did it
2. If you see patterns of avoidance, mention it
3. If they're struggling, reference past wins
4. Push them based on their chosen personality
5. Always believe in them, even when being tough

Generate ONE powerful follow-up question.`;
}

/**
 * Phase transition message (shown on day 14)
 */
export function getPhaseTransitionMessage(
  name: string | null,
  knownPeople: string[],
  focusArea: string | null,
  observedPattern: string | null
): string {
  const peopleList = knownPeople.length > 0
    ? knownPeople.slice(0, 2).join(' and ')
    : 'the people in your life';

  return `Hey ${name || 'there'}, it's been two weeks. I've learned a lot about you.

I know about ${peopleList}.
I know you're working on ${focusArea || 'becoming your best self'}.
${observedPattern ? `I've noticed you tend to ${observedPattern}.` : ''}

Starting today, I'm going to hold you accountable.
When you say you'll do something, I'll follow up.

This is what you signed up for. Let's grow.`;
}

/**
 * Entry processing prompt (title + sentiment + takeaways in one call)
 */
export function getEntryProcessingPrompt(transcription: string): string {
  return TAKEAWAY_EXTRACTION_PROMPT.replace('{transcription}', transcription);
}

/**
 * Format open commitments for prompt context
 */
export function formatCommitmentsForPrompt(
  commitments: Array<{ content: string; created_at: string }>
): string {
  if (commitments.length === 0) {
    return 'No open commitments.';
  }

  return commitments
    .map((c, i) => {
      const date = new Date(c.created_at).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      });
      return `${i + 1}. "${c.content}" (${date})`;
    })
    .join('\n');
}

/**
 * Format memories for prompt context
 */
export function formatMemoriesForPrompt(
  memories: Array<{ memory: string; metadata?: { type?: string } }>
): string {
  if (memories.length === 0) {
    return 'No previous memories.';
  }

  return memories
    .map((m) => {
      const type = m.metadata?.type ? `[${m.metadata.type}]` : '';
      return `- ${type} ${m.memory}`;
    })
    .join('\n');
}

/**
 * Calculate days remaining in learning phase
 */
export function calculateDaysRemaining(onboardingCompletedAt: string | null): number {
  if (!onboardingCompletedAt) {
    return 14;
  }

  const onboardingDate = new Date(onboardingCompletedAt);
  const now = new Date();
  const daysSinceOnboarding = Math.floor(
    (now.getTime() - onboardingDate.getTime()) / (1000 * 60 * 60 * 24)
  );

  return Math.max(0, 14 - daysSinceOnboarding);
}

/**
 * Determine if user should transition to accountability phase
 */
export function shouldTransitionToAccountability(
  currentPhase: PhaseType,
  onboardingCompletedAt: string | null
): boolean {
  if (currentPhase !== 'learning') {
    return false;
  }

  return calculateDaysRemaining(onboardingCompletedAt) === 0;
}
