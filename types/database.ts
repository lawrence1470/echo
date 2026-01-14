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
          sentiment_analysis_method: string | null
          sentiment_analyzed_at: string | null
          sentiment_emotions: Json | null
          sentiment_label: string | null
          sentiment_score: number | null
          title: string | null
          transcription: string | null
          user_id: string | null
        }
        Insert: {
          audio_path?: string | null
          category?: string | null
          created_at?: string | null
          duration_ms?: number | null
          id?: string
          sentiment_analysis_method?: string | null
          sentiment_analyzed_at?: string | null
          sentiment_emotions?: Json | null
          sentiment_label?: string | null
          sentiment_score?: number | null
          title?: string | null
          transcription?: string | null
          user_id?: string | null
        }
        Update: {
          audio_path?: string | null
          category?: string | null
          created_at?: string | null
          duration_ms?: number | null
          id?: string
          sentiment_analysis_method?: string | null
          sentiment_analyzed_at?: string | null
          sentiment_emotions?: Json | null
          sentiment_label?: string | null
          sentiment_score?: number | null
          title?: string | null
          transcription?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      entry_personality_analysis: {
        Row: {
          agreeableness_confidence: number | null
          agreeableness_direction: string | null
          agreeableness_evidence: string | null
          analysis_version: string | null
          analyzed_at: string | null
          conscientiousness_confidence: number | null
          conscientiousness_direction: string | null
          conscientiousness_evidence: string | null
          coping_patterns: string[] | null
          entry_id: string | null
          extraversion_confidence: number | null
          extraversion_direction: string | null
          extraversion_evidence: string | null
          id: string
          neuroticism_confidence: number | null
          neuroticism_direction: string | null
          neuroticism_evidence: string | null
          openness_confidence: number | null
          openness_direction: string | null
          openness_evidence: string | null
          prompt_version: string | null
          topics: string[] | null
          user_id: string
          values_expressed: string[] | null
          word_count: number | null
        }
        Insert: {
          agreeableness_confidence?: number | null
          agreeableness_direction?: string | null
          agreeableness_evidence?: string | null
          analysis_version?: string | null
          analyzed_at?: string | null
          conscientiousness_confidence?: number | null
          conscientiousness_direction?: string | null
          conscientiousness_evidence?: string | null
          coping_patterns?: string[] | null
          entry_id?: string | null
          extraversion_confidence?: number | null
          extraversion_direction?: string | null
          extraversion_evidence?: string | null
          id?: string
          neuroticism_confidence?: number | null
          neuroticism_direction?: string | null
          neuroticism_evidence?: string | null
          openness_confidence?: number | null
          openness_direction?: string | null
          openness_evidence?: string | null
          prompt_version?: string | null
          topics?: string[] | null
          user_id: string
          values_expressed?: string[] | null
          word_count?: number | null
        }
        Update: {
          agreeableness_confidence?: number | null
          agreeableness_direction?: string | null
          agreeableness_evidence?: string | null
          analysis_version?: string | null
          analyzed_at?: string | null
          conscientiousness_confidence?: number | null
          conscientiousness_direction?: string | null
          conscientiousness_evidence?: string | null
          coping_patterns?: string[] | null
          entry_id?: string | null
          extraversion_confidence?: number | null
          extraversion_direction?: string | null
          extraversion_evidence?: string | null
          id?: string
          neuroticism_confidence?: number | null
          neuroticism_direction?: string | null
          neuroticism_evidence?: string | null
          openness_confidence?: number | null
          openness_direction?: string | null
          openness_evidence?: string | null
          prompt_version?: string | null
          topics?: string[] | null
          user_id?: string
          values_expressed?: string[] | null
          word_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "entry_personality_analysis_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: true
            referencedRelation: "diary_entries"
            referencedColumns: ["id"]
          },
        ]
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
      personality_portraits: {
        Row: {
          agreeableness_confidence: number | null
          agreeableness_description: string | null
          agreeableness_score: number | null
          agreeableness_signal_count: number | null
          agreeableness_variance: number | null
          conscientiousness_confidence: number | null
          conscientiousness_description: string | null
          conscientiousness_score: number | null
          conscientiousness_signal_count: number | null
          conscientiousness_variance: number | null
          coping_patterns: string[] | null
          coverage_gaps: Json | null
          created_at: string | null
          extraversion_confidence: number | null
          extraversion_description: string | null
          extraversion_score: number | null
          extraversion_signal_count: number | null
          extraversion_variance: number | null
          feedback_given_at: string | null
          id: string
          last_entry_analyzed_at: string | null
          neuroticism_confidence: number | null
          neuroticism_description: string | null
          neuroticism_score: number | null
          neuroticism_signal_count: number | null
          neuroticism_variance: number | null
          openness_confidence: number | null
          openness_description: string | null
          openness_score: number | null
          openness_signal_count: number | null
          openness_variance: number | null
          top_values: string[] | null
          topics_covered: string[] | null
          total_entries_analyzed: number | null
          updated_at: string | null
          user_accuracy_rating: string | null
          user_id: string
        }
        Insert: {
          agreeableness_confidence?: number | null
          agreeableness_description?: string | null
          agreeableness_score?: number | null
          agreeableness_signal_count?: number | null
          agreeableness_variance?: number | null
          conscientiousness_confidence?: number | null
          conscientiousness_description?: string | null
          conscientiousness_score?: number | null
          conscientiousness_signal_count?: number | null
          conscientiousness_variance?: number | null
          coping_patterns?: string[] | null
          coverage_gaps?: Json | null
          created_at?: string | null
          extraversion_confidence?: number | null
          extraversion_description?: string | null
          extraversion_score?: number | null
          extraversion_signal_count?: number | null
          extraversion_variance?: number | null
          feedback_given_at?: string | null
          id?: string
          last_entry_analyzed_at?: string | null
          neuroticism_confidence?: number | null
          neuroticism_description?: string | null
          neuroticism_score?: number | null
          neuroticism_signal_count?: number | null
          neuroticism_variance?: number | null
          openness_confidence?: number | null
          openness_description?: string | null
          openness_score?: number | null
          openness_signal_count?: number | null
          openness_variance?: number | null
          top_values?: string[] | null
          topics_covered?: string[] | null
          total_entries_analyzed?: number | null
          updated_at?: string | null
          user_accuracy_rating?: string | null
          user_id: string
        }
        Update: {
          agreeableness_confidence?: number | null
          agreeableness_description?: string | null
          agreeableness_score?: number | null
          agreeableness_signal_count?: number | null
          agreeableness_variance?: number | null
          conscientiousness_confidence?: number | null
          conscientiousness_description?: string | null
          conscientiousness_score?: number | null
          conscientiousness_signal_count?: number | null
          conscientiousness_variance?: number | null
          coping_patterns?: string[] | null
          coverage_gaps?: Json | null
          created_at?: string | null
          extraversion_confidence?: number | null
          extraversion_description?: string | null
          extraversion_score?: number | null
          extraversion_signal_count?: number | null
          extraversion_variance?: number | null
          feedback_given_at?: string | null
          id?: string
          last_entry_analyzed_at?: string | null
          neuroticism_confidence?: number | null
          neuroticism_description?: string | null
          neuroticism_score?: number | null
          neuroticism_signal_count?: number | null
          neuroticism_variance?: number | null
          openness_confidence?: number | null
          openness_description?: string | null
          openness_score?: number | null
          openness_signal_count?: number | null
          openness_variance?: number | null
          top_values?: string[] | null
          topics_covered?: string[] | null
          total_entries_analyzed?: number | null
          updated_at?: string | null
          user_accuracy_rating?: string | null
          user_id?: string
        }
        Relationships: []
      }
      topic_coverage: {
        Row: {
          entry_count: number | null
          id: string
          last_entry_at: string | null
          topic: string
          user_id: string
        }
        Insert: {
          entry_count?: number | null
          id?: string
          last_entry_at?: string | null
          topic: string
          user_id: string
        }
        Update: {
          entry_count?: number | null
          id?: string
          last_entry_at?: string | null
          topic?: string
          user_id?: string
        }
        Relationships: []
      }
      transcription_usage: {
        Row: {
          audio_duration_ms: number
          billable_duration_ms: number | null
          created_at: string
          diary_entry_id: string | null
          ended_at: string | null
          error: string | null
          estimated_cost_cents: number | null
          id: string
          language_code: string | null
          model: string
          provider: string
          session_id: string | null
          started_at: string
          user_id: string
        }
        Insert: {
          audio_duration_ms: number
          billable_duration_ms?: number | null
          created_at?: string
          diary_entry_id?: string | null
          ended_at?: string | null
          error?: string | null
          estimated_cost_cents?: number | null
          id?: string
          language_code?: string | null
          model?: string
          provider?: string
          session_id?: string | null
          started_at?: string
          user_id: string
        }
        Update: {
          audio_duration_ms?: number
          billable_duration_ms?: number | null
          created_at?: string
          diary_entry_id?: string | null
          ended_at?: string | null
          error?: string | null
          estimated_cost_cents?: number | null
          id?: string
          language_code?: string | null
          model?: string
          provider?: string
          session_id?: string | null
          started_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "transcription_usage_diary_entry_id_fkey"
            columns: ["diary_entry_id"]
            isOneToOne: false
            referencedRelation: "diary_entries"
            referencedColumns: ["id"]
          },
        ]
      }
      user_goals: {
        Row: {
          created_at: string | null
          entries_per_week: number
          goal_key: string
          id: string
          minutes_per_session: number
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          entries_per_week: number
          goal_key: string
          id?: string
          minutes_per_session: number
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          entries_per_week?: number
          goal_key?: string
          id?: string
          minutes_per_session?: number
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_insights: {
        Row: {
          dominant_emotions: string[] | null
          dominant_sentiment: string | null
          entry_count: number
          generated_at: string
          id: string
          insight_text: string
          period_end: string
          period_start: string
          updated_at: string
          user_id: string
        }
        Insert: {
          dominant_emotions?: string[] | null
          dominant_sentiment?: string | null
          entry_count?: number
          generated_at?: string
          id?: string
          insight_text: string
          period_end: string
          period_start: string
          updated_at?: string
          user_id: string
        }
        Update: {
          dominant_emotions?: string[] | null
          dominant_sentiment?: string | null
          entry_count?: number
          generated_at?: string
          id?: string
          insight_text?: string
          period_end?: string
          period_start?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      monthly_transcription_summary: {
        Row: {
          avg_session_seconds: number | null
          estimated_cost_usd: number | null
          month: string | null
          session_count: number | null
          total_hours: number | null
          total_minutes: number | null
          user_id: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      get_emotion_distribution: {
        Args: { p_end_date?: string; p_start_date?: string; p_user_id: string }
        Returns: Json
      }
      get_emotion_quadrant_data: {
        Args: { p_period?: string; p_user_id: string }
        Returns: Json
      }
      get_mood_calendar_data: {
        Args: { p_end_date: string; p_start_date: string; p_user_id: string }
        Returns: Json
      }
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

// ============================================================================
// Helper Types for Easier Usage
// ============================================================================

export type DiaryEntry = Tables<'diary_entries'>
export type Category = Tables<'categories'>
export type UserInsight = Tables<'user_insights'>
export type EntryPersonalityAnalysisRow = Tables<'entry_personality_analysis'>
export type PersonalityPortraitRow = Tables<'personality_portraits'>
export type TopicCoverageRow = Tables<'topic_coverage'>
export type TranscriptionUsage = Tables<'transcription_usage'>
export type UserGoal = Tables<'user_goals'>

// ============================================================================
// API Response Types
// ============================================================================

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
  | 'neuroticism'

export type TraitDirection = 'high' | 'low'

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
  | 'finances'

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
}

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
}

// Signal extracted from a single entry
export interface TraitSignal {
  direction: TraitDirection
  confidence: number // 0.0 - 1.0
  evidence: string   // Quote or summary from entry
}

// Per-entry personality analysis result
export interface EntryPersonalityAnalysis {
  id: string
  entry_id: string
  user_id: string
  word_count: number
  topics: LifeTopic[]

  // Trait signals (undefined = no clear signal in this entry)
  openness?: TraitSignal
  conscientiousness?: TraitSignal
  extraversion?: TraitSignal
  agreeableness?: TraitSignal
  neuroticism?: TraitSignal

  values_expressed: string[]
  coping_patterns: string[]
  analyzed_at: string
  analysis_version: string
  prompt_version: string
}

// Aggregated trait portrait with confidence based on SIGNAL count (not entry count)
export interface TraitPortrait {
  score: number | null       // -1 to 1, null if insufficient data
  confidence: number         // 0-5 dots based on signal count
  signalCount: number        // Entries with signals for this trait
  variance: number           // 0-1, high = contradictory signals
  description: string | null // Human-readable pattern description (hedged language)
}

// Coverage gap suggestion
export interface CoverageGap {
  topic: LifeTopic
  suggestion: string
}

// Topic coverage tracking
export interface TopicCoverage {
  topic: LifeTopic
  entry_count: number
  last_entry_at: string | null
}

// Accuracy rating for portrait feedback
export type AccuracyRating = 'yes' | 'somewhat' | 'no'

// Full personality portrait for a user
export interface PersonalityPortrait {
  id: string
  user_id: string
  total_entries_analyzed: number
  topics_covered: LifeTopic[]

  traits: {
    openness: TraitPortrait
    conscientiousness: TraitPortrait
    extraversion: TraitPortrait
    agreeableness: TraitPortrait
    neuroticism: TraitPortrait
  }

  top_values: string[]
  coping_patterns: string[]
  coverage_gaps: CoverageGap[]

  // Feedback fields
  user_accuracy_rating: AccuracyRating | null
  feedback_given_at: string | null

  created_at: string
  updated_at: string
  last_entry_analyzed_at: string | null
}

// ============================================================================
// Personality API Response Types
// ============================================================================

export interface AnalyzeEntryPersonalityResponse {
  success: boolean
  analysis?: {
    topics: LifeTopic[]
    traits: Partial<Record<PersonalityTrait, TraitSignal>>
    values_expressed: string[]
    coping_patterns: string[]
  }
  skipped?: boolean           // True if entry too short for analysis
  minimum_words?: number      // Minimum words required
  error?: string
}

export interface GetPortraitResponse {
  success: boolean
  portrait: PersonalityPortrait | null
  insufficient_data: boolean
  minimum_entries_needed: number
  current_entry_count: number
  message?: string            // Friendly message about data status
  error?: string
}

export interface UpdatePortraitResponse {
  success: boolean
  portrait?: PersonalityPortrait
  entries_processed: number
  error?: string
}

// ============================================================================
// Confidence Calculation Utilities
// ============================================================================

/**
 * Calculate confidence level (0-5 dots) from signal count
 * Per expert recommendation: based on SIGNALS, not entries
 */
export function calculateTraitConfidence(signalCount: number, variance: number = 0): number {
  let dots = 0
  if (signalCount >= 15) dots = 5
  else if (signalCount >= 10) dots = 4
  else if (signalCount >= 6) dots = 3
  else if (signalCount >= 3) dots = 2
  else if (signalCount >= 1) dots = 1

  // High variance = contradictory signals = reduce confidence
  if (variance > 0.5 && dots > 1) {
    dots -= 1
  }

  return dots
}

/**
 * Check if we have enough data to show a meaningful portrait
 * Requires at least 5 entries total with at least 1 trait having 2+ signals
 */
export function hasMinimumPortraitData(portrait: PersonalityPortrait): boolean {
  if (portrait.total_entries_analyzed < 5) return false

  const hasAnyConfidentTrait = Object.values(portrait.traits).some(
    (trait) => trait.signalCount >= 3
  )

  return hasAnyConfidentTrait
}

/**
 * Get human-readable confidence label
 */
export function getConfidenceLabel(confidence: number): string {
  switch (confidence) {
    case 0: return 'No data yet'
    case 1: return 'Very early'
    case 2: return 'Emerging'
    case 3: return 'Moderate'
    case 4: return 'Good'
    case 5: return 'Strong'
    default: return 'Unknown'
  }
}

// ============================================================================
// Journaling Goal Types
// ============================================================================

export type GoalKey = 'quick' | 'focused' | 'deep';

export interface JournalingGoal {
  key: GoalKey;
  name: string;
  minutesPerSession: number;
  tagline: string;
}

export const JOURNALING_GOALS: Record<GoalKey, JournalingGoal> = {
  quick: {
    key: 'quick',
    name: 'Quick',
    minutesPerSession: 5,
    tagline: 'Capture thoughts on the go',
  },
  focused: {
    key: 'focused',
    name: 'Focused',
    minutesPerSession: 10,
    tagline: 'Balanced sessions for clarity',
  },
  deep: {
    key: 'deep',
    name: 'Deep',
    minutesPerSession: 15,
    tagline: 'Extended exploration of thoughts',
  },
};
