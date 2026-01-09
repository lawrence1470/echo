export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      categories: {
        Row: {
          created_at: string
          icon: string | null
          id: string
          name: string
          user_id: string
        }
        Insert: {
          created_at?: string
          icon?: string | null
          id?: string
          name: string
          user_id: string
        }
        Update: {
          created_at?: string
          icon?: string | null
          id?: string
          name?: string
          user_id?: string
        }
        Relationships: []
      }
      diary_entries: {
        Row: {
          audio_path: string | null
          category: string | null
          created_at: string | null
          duration_ms: number | null
          id: string
          title: string | null
          transcription: string | null
          user_id: string | null
          sentiment_score: number | null
          sentiment_label: string | null
          sentiment_emotions: Json | null
          sentiment_analysis_method: string | null
          sentiment_analyzed_at: string | null
        }
        Insert: {
          audio_path?: string | null
          category?: string | null
          created_at?: string | null
          duration_ms?: number | null
          id?: string
          title?: string | null
          transcription?: string | null
          user_id?: string | null
          sentiment_score?: number | null
          sentiment_label?: string | null
          sentiment_emotions?: Json | null
          sentiment_analysis_method?: string | null
          sentiment_analyzed_at?: string | null
        }
        Update: {
          audio_path?: string | null
          category?: string | null
          created_at?: string | null
          duration_ms?: number | null
          id?: string
          title?: string | null
          transcription?: string | null
          user_id?: string | null
          sentiment_score?: number | null
          sentiment_label?: string | null
          sentiment_emotions?: Json | null
          sentiment_analysis_method?: string | null
          sentiment_analyzed_at?: string | null
        }
        Relationships: []
      }
      otp_codes: {
        Row: {
          code: string
          created_at: string | null
          email: string
          expires_at: string
          id: string
          used: boolean | null
        }
        Insert: {
          code: string
          created_at?: string | null
          email: string
          expires_at: string
          id?: string
          used?: boolean | null
        }
        Update: {
          code?: string
          created_at?: string | null
          email?: string
          expires_at?: string
          id?: string
          used?: boolean | null
        }
        Relationships: []
      }
      user_insights: {
        Row: {
          id: string
          user_id: string
          insight_text: string
          entry_count: number
          dominant_sentiment: string | null
          dominant_emotions: string[] | null
          period_start: string
          period_end: string
          generated_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          insight_text: string
          entry_count?: number
          dominant_sentiment?: string | null
          dominant_emotions?: string[] | null
          period_start: string
          period_end: string
          generated_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          insight_text?: string
          entry_count?: number
          dominant_sentiment?: string | null
          dominant_emotions?: string[] | null
          period_start?: string
          period_end?: string
          generated_at?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const

// Helper types for easier usage
export type DiaryEntry = Tables<'diary_entries'>
export type Category = Tables<'categories'>
export type UserInsight = Tables<'user_insights'>

// API response types
export interface TranscribeAudioResponse {
  success: boolean
  transcription: string
  entry?: DiaryEntry
}

export interface SendOtpResponse {
  success: boolean
  message?: string
}

export interface VerifyOtpResponse {
  success: boolean
  message?: string
  token?: string
}

// Sentiment analysis types
export interface SentimentEmotion {
  emotion: string
  confidence: number
}

export interface SentimentData {
  score: number
  label: 'positive' | 'negative' | 'neutral' | 'mixed'
  emotions: SentimentEmotion[]
}

export interface SentimentAnalysisResponse {
  success: boolean
  sentiment?: SentimentData
  method: 'assemblyai' | 'openai' | 'fallback'
  error?: string
}

export interface GenerateInsightResponse {
  success: boolean
  insight?: string
  entry_count?: number
  dominant_sentiment?: string
  top_emotions?: string[]
  error?: string
}

// ============================================================================
// Personality Analysis Types (Journal Portrait)
// ============================================================================

export type PersonalityTrait =
  | 'openness'
  | 'conscientiousness'
  | 'extraversion'
  | 'agreeableness'
  | 'neuroticism';

export type TraitDirection = 'high' | 'low';

// Life topics that can be detected in journal entries
export type LifeTopic =
  | 'work'
  | 'relationships'
  | 'health'
  | 'creativity'
  | 'social'
  | 'personal_growth'
  | 'daily_life'
  | 'emotions'
  | 'family'
  | 'finances';

// Mapping of topics to the traits they typically reveal
export const TOPIC_TRAIT_MAP: Record<LifeTopic, { primary: PersonalityTrait[]; secondary: PersonalityTrait[] }> = {
  work: { primary: ['conscientiousness'], secondary: ['neuroticism', 'extraversion'] },
  relationships: { primary: ['agreeableness', 'extraversion'], secondary: ['neuroticism'] },
  health: { primary: ['conscientiousness'], secondary: ['neuroticism'] },
  creativity: { primary: ['openness'], secondary: ['extraversion'] },
  social: { primary: ['extraversion', 'agreeableness'], secondary: ['openness'] },
  personal_growth: { primary: ['openness', 'conscientiousness'], secondary: [] },
  daily_life: { primary: [], secondary: ['conscientiousness', 'neuroticism'] },
  emotions: { primary: ['neuroticism'], secondary: ['agreeableness', 'openness'] },
  family: { primary: ['agreeableness'], secondary: ['neuroticism', 'extraversion'] },
  finances: { primary: ['conscientiousness'], secondary: ['neuroticism'] },
};

// Human-readable trait names and descriptions
export const TRAIT_INFO: Record<PersonalityTrait, { name: string; description: string }> = {
  openness: {
    name: 'Openness to Experience',
    description: 'Curiosity, creativity, and interest in new ideas',
  },
  conscientiousness: {
    name: 'Conscientiousness',
    description: 'Organization, discipline, and goal orientation',
  },
  extraversion: {
    name: 'Extraversion',
    description: 'Social energy, assertiveness, and enthusiasm',
  },
  agreeableness: {
    name: 'Agreeableness',
    description: 'Cooperation, empathy, and trust',
  },
  neuroticism: {
    name: 'Emotional Sensitivity',
    description: 'Depth of emotional response and awareness',
  },
};

// Signal extracted from a single entry
export interface TraitSignal {
  direction: TraitDirection;
  confidence: number; // 0.0 - 1.0
  evidence: string;   // Quote or summary from entry
}

// Per-entry personality analysis result
export interface EntryPersonalityAnalysis {
  id: string;
  entry_id: string;
  user_id: string;
  word_count: number;
  topics: LifeTopic[];

  // Trait signals (undefined = no clear signal in this entry)
  openness?: TraitSignal;
  conscientiousness?: TraitSignal;
  extraversion?: TraitSignal;
  agreeableness?: TraitSignal;
  neuroticism?: TraitSignal;

  values_expressed: string[];
  coping_patterns: string[];
  analyzed_at: string;
  analysis_version: string;
  prompt_version: string;
}

// Aggregated trait portrait with confidence based on SIGNAL count (not entry count)
export interface TraitPortrait {
  score: number | null;       // -1 to 1, null if insufficient data
  confidence: number;         // 0-5 dots based on signal count
  signalCount: number;        // Entries with signals for this trait
  variance: number;           // 0-1, high = contradictory signals
  description: string | null; // Human-readable pattern description (hedged language)
}

// Coverage gap suggestion
export interface CoverageGap {
  topic: LifeTopic;
  suggestion: string;
}

// Topic coverage tracking
export interface TopicCoverage {
  topic: LifeTopic;
  entry_count: number;
  last_entry_at: string | null;
}

// Accuracy rating for portrait feedback
export type AccuracyRating = 'yes' | 'somewhat' | 'no';

// Full personality portrait for a user
export interface PersonalityPortrait {
  id: string;
  user_id: string;
  total_entries_analyzed: number;
  topics_covered: LifeTopic[];

  traits: {
    openness: TraitPortrait;
    conscientiousness: TraitPortrait;
    extraversion: TraitPortrait;
    agreeableness: TraitPortrait;
    neuroticism: TraitPortrait;
  };

  top_values: string[];
  coping_patterns: string[];
  coverage_gaps: CoverageGap[];

  // Feedback fields
  user_accuracy_rating: AccuracyRating | null;
  feedback_given_at: string | null;

  created_at: string;
  updated_at: string;
  last_entry_analyzed_at: string | null;
}

// ============================================================================
// Personality API Response Types
// ============================================================================

export interface AnalyzeEntryPersonalityResponse {
  success: boolean;
  analysis?: {
    topics: LifeTopic[];
    traits: Partial<Record<PersonalityTrait, TraitSignal>>;
    values_expressed: string[];
    coping_patterns: string[];
  };
  skipped?: boolean;           // True if entry too short for analysis
  minimum_words?: number;      // Minimum words required
  error?: string;
}

export interface GetPortraitResponse {
  success: boolean;
  portrait: PersonalityPortrait | null;
  insufficient_data: boolean;
  minimum_entries_needed: number;
  current_entry_count: number;
  message?: string;            // Friendly message about data status
  error?: string;
}

export interface UpdatePortraitResponse {
  success: boolean;
  portrait?: PersonalityPortrait;
  entries_processed: number;
  error?: string;
}

// ============================================================================
// Confidence Calculation Utilities
// ============================================================================

/**
 * Calculate confidence level (0-5 dots) from signal count
 * Per expert recommendation: based on SIGNALS, not entries
 */
export function calculateTraitConfidence(signalCount: number, variance: number = 0): number {
  let dots = 0;
  if (signalCount >= 15) dots = 5;
  else if (signalCount >= 10) dots = 4;
  else if (signalCount >= 6) dots = 3;
  else if (signalCount >= 3) dots = 2;
  else if (signalCount >= 1) dots = 1;

  // High variance = contradictory signals = reduce confidence
  if (variance > 0.5 && dots > 1) {
    dots -= 1;
  }

  return dots;
}

/**
 * Check if we have enough data to show a meaningful portrait
 * Requires at least 5 entries total with at least 1 trait having 2+ signals
 */
export function hasMinimumPortraitData(portrait: PersonalityPortrait): boolean {
  if (portrait.total_entries_analyzed < 5) return false;

  const hasAnyConfidentTrait = Object.values(portrait.traits).some(
    (trait) => trait.signalCount >= 3
  );

  return hasAnyConfidentTrait;
}

/**
 * Get human-readable confidence label
 */
export function getConfidenceLabel(confidence: number): string {
  switch (confidence) {
    case 0: return 'No data yet';
    case 1: return 'Very early';
    case 2: return 'Emerging';
    case 3: return 'Moderate';
    case 4: return 'Good';
    case 5: return 'Strong';
    default: return 'Unknown';
  }
}
