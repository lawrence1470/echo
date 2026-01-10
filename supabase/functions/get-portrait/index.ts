import { serve } from 'https://deno.land/std@0.208.0/http/server.ts'
import { handleCors, jsonResponse, errorResponse } from '../_shared/cors.ts'
import { authenticateUser, createServiceClient } from '../_shared/auth.ts'

// Minimum entries before showing any portrait
const MIN_ENTRIES_FOR_PORTRAIT = 5;

// Valid traits
const TRAITS = ['openness', 'conscientiousness', 'extraversion', 'agreeableness', 'neuroticism'] as const;
type Trait = typeof TRAITS[number];

// Trait display names and descriptions (hedged language per expert recommendation)
const TRAIT_DESCRIPTIONS: Record<Trait, {
  high: string[];
  low: string[];
  neutral: string;
}> = {
  openness: {
    high: [
      "Your entries suggest curiosity about new ideas and creative exploration.",
      "You appear drawn to novelty and enjoy thinking about abstract concepts.",
      "Your writing reflects an openness to new experiences and perspectives.",
    ],
    low: [
      "Your entries suggest a preference for familiar, proven approaches.",
      "You appear grounded and focused on practical realities.",
      "Your writing reflects appreciation for routine and convention.",
    ],
    neutral: "Your openness to new experiences varies across different areas of life.",
  },
  conscientiousness: {
    high: [
      "Your entries suggest strong organization and goal-oriented thinking.",
      "You appear disciplined in pursuing your objectives.",
      "Your writing reflects careful planning and attention to detail.",
    ],
    low: [
      "Your entries suggest flexibility and spontaneous decision-making.",
      "You appear comfortable adapting to circumstances as they arise.",
      "Your writing reflects a relaxed approach to structure.",
    ],
    neutral: "Your approach to organization varies depending on context.",
  },
  extraversion: {
    high: [
      "Your entries suggest you draw energy from social interactions.",
      "You appear enthusiastic about connecting with others.",
      "Your writing reflects an outgoing and expressive nature.",
    ],
    low: [
      "Your entries suggest you value solitude and reflection.",
      "You appear to recharge through quiet, independent activities.",
      "Your writing reflects a thoughtful, introspective nature.",
    ],
    neutral: "Your social preferences appear to vary by situation.",
  },
  agreeableness: {
    high: [
      "Your entries suggest empathy and concern for others' wellbeing.",
      "You appear to value harmony and cooperation in relationships.",
      "Your writing reflects a trusting and supportive nature.",
    ],
    low: [
      "Your entries suggest independent thinking and healthy skepticism.",
      "You appear comfortable with direct communication and debate.",
      "Your writing reflects analytical evaluation of situations.",
    ],
    neutral: "Your interpersonal approach varies depending on the relationship.",
  },
  neuroticism: {
    high: [
      "Your entries reflect deep emotional awareness and sensitivity.",
      "You appear to process experiences with significant emotional depth.",
      "Your writing shows attentiveness to your inner emotional landscape.",
    ],
    low: [
      "Your entries suggest emotional stability and resilience.",
      "You appear to maintain equilibrium through various challenges.",
      "Your writing reflects a calm and measured perspective.",
    ],
    neutral: "Your emotional responses vary across different life situations.",
  },
};

// Coverage gap suggestions
const TOPIC_SUGGESTIONS: Record<string, string> = {
  work: "Share about your work experiences and career thoughts",
  relationships: "Reflect on your connections with friends and partners",
  health: "Write about your physical and mental wellness",
  creativity: "Explore your creative projects and artistic interests",
  social: "Journal about social gatherings and group experiences",
  personal_growth: "Reflect on your learning and self-improvement",
  daily_life: "Share about your routines and everyday moments",
  emotions: "Express how you're feeling in the moment",
  family: "Write about family dynamics and connections",
  finances: "Reflect on your relationship with money and security",
};

interface TraitSignal {
  direction: string;
  confidence: number;
}

interface EntryAnalysis {
  openness_direction?: string;
  openness_confidence?: number;
  conscientiousness_direction?: string;
  conscientiousness_confidence?: number;
  extraversion_direction?: string;
  extraversion_confidence?: number;
  agreeableness_direction?: string;
  agreeableness_confidence?: number;
  neuroticism_direction?: string;
  neuroticism_confidence?: number;
  topics: string[];
  values_expressed: string[];
  coping_patterns: string[];
  analyzed_at: string;
}

// Calculate confidence dots from signal count with variance adjustment
function calculateConfidence(signalCount: number, variance: number): number {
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

// Calculate variance for a set of directional signals
function calculateVariance(signals: TraitSignal[]): number {
  if (signals.length < 2) return 0;

  // Convert to numeric: high = 1, low = -1
  const values = signals.map((s) => (s.direction === 'high' ? 1 : -1) * s.confidence);
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const squaredDiffs = values.map((v) => Math.pow(v - mean, 2));
  const variance = squaredDiffs.reduce((a, b) => a + b, 0) / values.length;

  // Normalize to 0-1 range (max variance is 1 when half are high and half are low)
  return Math.min(1, variance);
}

// Get description based on score direction and confidence
function getTraitDescription(
  trait: Trait,
  score: number | null,
  confidence: number
): string | null {
  if (confidence < 2 || score === null) return null;

  const descriptions = TRAIT_DESCRIPTIONS[trait];
  let direction: 'high' | 'low' | 'neutral';

  if (score > 0.2) direction = 'high';
  else if (score < -0.2) direction = 'low';
  else direction = 'neutral';

  if (direction === 'neutral') {
    return descriptions.neutral;
  }

  const options = descriptions[direction];
  // Pick a consistent description based on trait name hash
  const index = trait.charCodeAt(0) % options.length;
  return options[index];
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

    // Use service role client for database operations
    const supabase = createServiceClient();

    // Fetch all personality analyses for user
    const { data: analyses, error: analysesError } = await supabase
      .from('entry_personality_analysis')
      .select('*')
      .eq('user_id', user.id)
      .order('analyzed_at', { ascending: false });

    if (analysesError) {
      console.error('Error fetching analyses:', analysesError);
      return errorResponse('Failed to fetch data', 500);
    }

    const totalEntries = analyses?.length || 0;

    // Not enough data yet
    if (totalEntries < MIN_ENTRIES_FOR_PORTRAIT) {
      return jsonResponse({
        success: true,
        portrait: null,
        insufficient_data: true,
        minimum_entries_needed: MIN_ENTRIES_FOR_PORTRAIT,
        current_entry_count: totalEntries,
        message: `Keep journaling! We need ${MIN_ENTRIES_FOR_PORTRAIT - totalEntries} more entries to start building your portrait.`,
      });
    }

    // Aggregate trait signals
    const traitData: Record<Trait, {
      signals: TraitSignal[];
      score: number | null;
      confidence: number;
      signalCount: number;
      variance: number;
      description: string | null;
    }> = {} as Record<Trait, {
      signals: TraitSignal[];
      score: number | null;
      confidence: number;
      signalCount: number;
      variance: number;
      description: string | null;
    }>;

    for (const trait of TRAITS) {
      const signals: TraitSignal[] = [];

      for (const analysis of (analyses || []) as EntryAnalysis[]) {
        const direction = analysis[`${trait}_direction` as keyof EntryAnalysis] as string | undefined;
        const confidence = analysis[`${trait}_confidence` as keyof EntryAnalysis] as number | undefined;

        if (direction && confidence) {
          signals.push({ direction, confidence });
        }
      }

      const signalCount = signals.length;
      const variance = calculateVariance(signals);
      const confidenceDots = calculateConfidence(signalCount, variance);

      // Calculate weighted average score
      let score: number | null = null;
      if (signalCount >= 3) {
        let totalWeight = 0;
        let weightedSum = 0;
        for (const signal of signals) {
          const value = signal.direction === 'high' ? 1 : -1;
          weightedSum += value * signal.confidence;
          totalWeight += signal.confidence;
        }
        score = totalWeight > 0 ? weightedSum / totalWeight : null;
      }

      const description = getTraitDescription(trait, score, confidenceDots);

      traitData[trait] = {
        signals,
        score,
        confidence: confidenceDots,
        signalCount,
        variance,
        description,
      };
    }

    // Aggregate topics
    const topicCounts: Record<string, number> = {};
    for (const analysis of (analyses || []) as EntryAnalysis[]) {
      for (const topic of analysis.topics || []) {
        topicCounts[topic] = (topicCounts[topic] || 0) + 1;
      }
    }
    const topicsCovered = Object.keys(topicCounts);

    // Identify coverage gaps
    const allTopics = Object.keys(TOPIC_SUGGESTIONS);
    const coverageGaps = allTopics
      .filter((topic) => !topicsCovered.includes(topic))
      .slice(0, 3)
      .map((topic) => ({
        topic,
        suggestion: TOPIC_SUGGESTIONS[topic],
      }));

    // Aggregate values (top 5 by frequency)
    const valueCounts: Record<string, number> = {};
    for (const analysis of (analyses || []) as EntryAnalysis[]) {
      for (const value of analysis.values_expressed || []) {
        valueCounts[value] = (valueCounts[value] || 0) + 1;
      }
    }
    const topValues = Object.entries(valueCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([value]) => value);

    // Aggregate coping patterns (top 3)
    const copingCounts: Record<string, number> = {};
    for (const analysis of (analyses || []) as EntryAnalysis[]) {
      for (const pattern of analysis.coping_patterns || []) {
        copingCounts[pattern] = (copingCounts[pattern] || 0) + 1;
      }
    }
    const copingPatterns = Object.entries(copingCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([pattern]) => pattern);

    // Build portrait response
    const portrait = {
      id: `portrait-${user.id}`,
      user_id: user.id,
      total_entries_analyzed: totalEntries,
      topics_covered: topicsCovered,
      traits: {
        openness: {
          score: traitData.openness.score,
          confidence: traitData.openness.confidence,
          signalCount: traitData.openness.signalCount,
          variance: traitData.openness.variance,
          description: traitData.openness.description,
        },
        conscientiousness: {
          score: traitData.conscientiousness.score,
          confidence: traitData.conscientiousness.confidence,
          signalCount: traitData.conscientiousness.signalCount,
          variance: traitData.conscientiousness.variance,
          description: traitData.conscientiousness.description,
        },
        extraversion: {
          score: traitData.extraversion.score,
          confidence: traitData.extraversion.confidence,
          signalCount: traitData.extraversion.signalCount,
          variance: traitData.extraversion.variance,
          description: traitData.extraversion.description,
        },
        agreeableness: {
          score: traitData.agreeableness.score,
          confidence: traitData.agreeableness.confidence,
          signalCount: traitData.agreeableness.signalCount,
          variance: traitData.agreeableness.variance,
          description: traitData.agreeableness.description,
        },
        neuroticism: {
          score: traitData.neuroticism.score,
          confidence: traitData.neuroticism.confidence,
          signalCount: traitData.neuroticism.signalCount,
          variance: traitData.neuroticism.variance,
          description: traitData.neuroticism.description,
        },
      },
      top_values: topValues,
      coping_patterns: copingPatterns,
      coverage_gaps: coverageGaps,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      last_entry_analyzed_at: (analyses as EntryAnalysis[])?.[0]?.analyzed_at || null,
    };

    // Optionally cache to personality_portraits table
    await supabase
      .from('personality_portraits')
      .upsert({
        user_id: user.id,
        total_entries_analyzed: totalEntries,
        topics_covered: topicsCovered,
        openness_score: traitData.openness.score,
        openness_confidence: traitData.openness.confidence,
        openness_signal_count: traitData.openness.signalCount,
        openness_variance: traitData.openness.variance,
        openness_description: traitData.openness.description,
        conscientiousness_score: traitData.conscientiousness.score,
        conscientiousness_confidence: traitData.conscientiousness.confidence,
        conscientiousness_signal_count: traitData.conscientiousness.signalCount,
        conscientiousness_variance: traitData.conscientiousness.variance,
        conscientiousness_description: traitData.conscientiousness.description,
        extraversion_score: traitData.extraversion.score,
        extraversion_confidence: traitData.extraversion.confidence,
        extraversion_signal_count: traitData.extraversion.signalCount,
        extraversion_variance: traitData.extraversion.variance,
        extraversion_description: traitData.extraversion.description,
        agreeableness_score: traitData.agreeableness.score,
        agreeableness_confidence: traitData.agreeableness.confidence,
        agreeableness_signal_count: traitData.agreeableness.signalCount,
        agreeableness_variance: traitData.agreeableness.variance,
        agreeableness_description: traitData.agreeableness.description,
        neuroticism_score: traitData.neuroticism.score,
        neuroticism_confidence: traitData.neuroticism.confidence,
        neuroticism_signal_count: traitData.neuroticism.signalCount,
        neuroticism_variance: traitData.neuroticism.variance,
        neuroticism_description: traitData.neuroticism.description,
        top_values: topValues,
        coping_patterns: copingPatterns,
        coverage_gaps: coverageGaps,
        updated_at: new Date().toISOString(),
        last_entry_analyzed_at: (analyses as EntryAnalysis[])?.[0]?.analyzed_at || null,
      }, { onConflict: 'user_id' })
      .catch((err) => console.error('Failed to cache portrait:', err));

    console.log(`Generated portrait for user ${user.id}: ${totalEntries} entries analyzed`);

    return jsonResponse({
      success: true,
      portrait,
      insufficient_data: false,
      minimum_entries_needed: MIN_ENTRIES_FOR_PORTRAIT,
      current_entry_count: totalEntries,
    });
  } catch (error) {
    console.error('Get portrait error:', error);
    return errorResponse(
      error instanceof Error ? error.message : String(error),
      500
    );
  }
});
