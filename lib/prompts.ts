/**
 * Guided Prompts - Types and Definitions
 *
 * Guided prompts are structured conversation topics that help users
 * who don't know what to talk about. Each prompt has a series of
 * questions the Orb asks with pauses for user responses.
 */

import { Ionicons } from '@expo/vector-icons';

// ============================================
// Types
// ============================================

export interface PromptQuestion {
  id: string;
  question: string;
  follow_up?: string;
}

export interface GuidedPrompt {
  id: string;
  icon: string;
  title: string;
  description: string;
  phase: 'learning' | 'accountability' | 'both';
  questions: PromptQuestion[];
  topics?: string[] | null;
  depth_tier?: number | null;
  entries_required?: number | null;
  streak_required?: number | null;
  gap_topics?: string[];
  is_newly_unlocked?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface ProgressionInfo {
  userTier: number;
  totalEntries: number;
  currentStreak: number;
  upcomingUnlocks: UpcomingUnlock[];
}

export interface UpcomingUnlock {
  id: string;
  title: string;
  depth_tier: number;
  entries_required: number;
  streak_required: number;
}

export interface CompletedPrompt {
  id: string;
  user_id: string;
  prompt_id: string;
  entry_id: string | null;
  completed_at: string;
}

export type PromptCategory =
  | 'background'
  | 'life'
  | 'mindfulness'
  | 'reflection'
  | 'growth'
  | 'accountability';

export type PromptPhase = 'learning' | 'accountability' | 'both';

// ============================================
// Icon Mapping
// ============================================

type IoniconName = keyof typeof Ionicons.glyphMap;

export const PROMPT_ICONS: Record<string, IoniconName> = {
  home: 'home-outline',
  briefcase: 'briefcase-outline',
  heart: 'heart-outline',
  sparkles: 'sparkles-outline',
  cloud: 'cloud-outline',
  star: 'star-outline',
  calendar: 'calendar-outline',
  target: 'flag-outline',
  'eye-off': 'eye-off-outline',
  trophy: 'trophy-outline',
  people: 'people-outline',
  fitness: 'fitness-outline',
  sunny: 'sunny-outline',
  bulb: 'bulb-outline',
} as const;

export function getPromptIcon(icon: string): IoniconName {
  return PROMPT_ICONS[icon] || 'chatbubble-outline';
}

// ============================================
// Helpers
// ============================================

/**
 * Get estimated duration for a guided prompt session (in milliseconds)
 * Assumes ~2 minutes per question on average
 */
export function getPromptDuration(prompt: GuidedPrompt): number {
  const minutesPerQuestion = 2;
  return prompt.questions.length * minutesPerQuestion * 60 * 1000;
}

/**
 * Calculate estimated duration based on question count
 */
export function calculatePromptDuration(questions: PromptQuestion[]): number {
  // Estimate ~2 minutes per question (TTS + response + transition)
  return questions.length * 2;
}

/**
 * Filter prompts by user's current phase
 */
export function filterPromptsByPhase(
  prompts: GuidedPrompt[],
  userPhase: 'learning' | 'accountability'
): GuidedPrompt[] {
  return prompts.filter(
    (p) => p.phase === userPhase || p.phase === 'both'
  );
}

/**
 * Sort prompts by relevance and completion status
 */
export function sortPrompts(
  prompts: GuidedPrompt[],
  completedIds: Set<string>
): GuidedPrompt[] {
  return [...prompts].sort((a, b) => {
    // Uncompleted prompts first
    const aCompleted = completedIds.has(a.id);
    const bCompleted = completedIds.has(b.id);
    if (aCompleted !== bCompleted) {
      return aCompleted ? 1 : -1;
    }
    // Then by creation date (older first)
    const aDate = a.created_at ? new Date(a.created_at).getTime() : 0;
    const bDate = b.created_at ? new Date(b.created_at).getTime() : 0;
    return aDate - bDate;
  });
}

/**
 * Get recently completed prompt IDs (within last 7 days)
 */
export function getRecentlyCompletedIds(
  completed: CompletedPrompt[]
): Set<string> {
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  return new Set(
    completed
      .filter((c) => new Date(c.completed_at) > sevenDaysAgo)
      .map((c) => c.prompt_id)
  );
}

/**
 * Check if a prompt was completed today
 */
export function wasCompletedToday(
  promptId: string,
  completed: CompletedPrompt[]
): boolean {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return completed.some((c) => {
    if (c.prompt_id !== promptId) return false;
    const completedDate = new Date(c.completed_at);
    completedDate.setHours(0, 0, 0, 0);
    return completedDate.getTime() === today.getTime();
  });
}

// ============================================
// Session State Types
// ============================================

export interface GuidedSessionResponse {
  questionIndex: number;
  audioUri: string;
  transcription?: string;
  duration: number;
}

export interface GuidedSessionState {
  promptId: string;
  prompt: GuidedPrompt | null;
  currentQuestionIndex: number;
  responses: GuidedSessionResponse[];
  isRecording: boolean;
  isOrbSpeaking: boolean;
  sessionStartedAt: Date;
  status: 'loading' | 'speaking' | 'listening' | 'processing' | 'complete' | 'error';
}

export const INITIAL_GUIDED_SESSION_STATE: Omit<GuidedSessionState, 'promptId'> = {
  prompt: null,
  currentQuestionIndex: 0,
  responses: [],
  isRecording: false,
  isOrbSpeaking: false,
  sessionStartedAt: new Date(),
  status: 'loading',
};

// ============================================
// Category Metadata
// ============================================

export const CATEGORY_INFO: Record<
  PromptCategory,
  { label: string; description: string }
> = {
  background: {
    label: 'Background',
    description: 'Understanding where you came from',
  },
  life: {
    label: 'Life',
    description: 'Daily life and relationships',
  },
  mindfulness: {
    label: 'Mindfulness',
    description: 'Presence and gratitude',
  },
  reflection: {
    label: 'Reflection',
    description: 'Processing thoughts and feelings',
  },
  growth: {
    label: 'Growth',
    description: 'Goals and aspirations',
  },
  accountability: {
    label: 'Accountability',
    description: 'Progress and commitments',
  },
};
