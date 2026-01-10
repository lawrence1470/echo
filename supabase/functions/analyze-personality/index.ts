import { serve } from 'https://deno.land/std@0.208.0/http/server.ts'
import { handleCors, jsonResponse, errorResponse } from '../_shared/cors.ts'
import { authenticateUser, createServiceClient } from '../_shared/auth.ts'
import { callOpenAI } from '../_shared/openai.ts'

// Minimum word count for meaningful personality analysis
const MIN_WORD_COUNT = 50;

// Current prompt version for tracking
const PROMPT_VERSION = '1.0';
const ANALYSIS_VERSION = '1.0';

// Valid topics and traits
const VALID_TOPICS = [
  'work', 'relationships', 'health', 'creativity', 'social',
  'personal_growth', 'daily_life', 'emotions', 'family', 'finances',
] as const;

const VALID_TRAITS = [
  'openness', 'conscientiousness', 'extraversion', 'agreeableness', 'neuroticism',
] as const;

type ValidTopic = typeof VALID_TOPICS[number];
type ValidTrait = typeof VALID_TRAITS[number];

interface TraitSignal {
  direction: 'high' | 'low';
  confidence: number;
  evidence: string;
}

interface AnalysisResult {
  topics: string[];
  traits: Partial<Record<string, TraitSignal>>;
  values_expressed: string[];
  coping_patterns: string[];
}

// GPT prompt - designed to be conservative and extract only clear signals
const PERSONALITY_ANALYSIS_PROMPT = `You analyze diary entries for personality patterns. Be CONSERVATIVE - only report signals you're confident about.

For each Big Five trait, determine IF there's a clear signal (many entries won't have any):
- Openness: curiosity, creativity, novelty-seeking vs routine, practical, conventional
- Conscientiousness: organization, discipline, goal-oriented vs flexible, spontaneous
- Extraversion: social energy, assertiveness, talkative vs reserved, reflective, solitary
- Agreeableness: cooperative, trusting, empathetic vs competitive, skeptical, challenging
- Neuroticism: emotional sensitivity, anxiety, stress-reactive vs calm, stable, resilient

Also identify:
- Topics: which life areas (work, relationships, health, creativity, social, personal_growth, daily_life, emotions, family, finances)
- Values: what matters to this person (e.g., family, achievement, creativity, security, freedom)
- Coping patterns: how they handle challenges (e.g., problem-solving, seeking support, avoidance, reflection)

Response format (JSON only):
{
  "topics": ["topic1", "topic2"],
  "traits": {
    "trait_name": {
      "direction": "high" | "low",
      "confidence": 0.0-1.0,
      "evidence": "brief quote or summary from entry"
    }
  },
  "values_expressed": ["value1", "value2"],
  "coping_patterns": ["pattern1"]
}

RULES:
- Only include traits with CLEAR signals (confidence > 0.5)
- Empty traits object is valid and expected for neutral/short entries
- Be conservative - patterns build over time across many entries
- Evidence must be specific to this entry, not inferred
- Focus on PATTERNS, not personality diagnoses
- Use hedged language in evidence ("suggests", "appears to", "shows signs of")`;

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

    const { entry_id, transcription } = await req.json();

    if (!entry_id) {
      return errorResponse('Missing entry_id', 400);
    }

    // Count words
    const wordCount = transcription?.trim().split(/\s+/).length || 0;

    // Skip analysis if entry too short
    if (wordCount < MIN_WORD_COUNT) {
      console.log(`Entry ${entry_id} skipped: only ${wordCount} words (min: ${MIN_WORD_COUNT})`);
      return jsonResponse({
        success: true,
        skipped: true,
        reason: 'Entry too short for meaningful personality analysis',
        word_count: wordCount,
        minimum_words: MIN_WORD_COUNT,
      });
    }

    // Call GPT-4o-mini for personality analysis
    const result = await callOpenAI({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: PERSONALITY_ANALYSIS_PROMPT },
        { role: 'user', content: `Analyze this diary entry for personality patterns:\n\n${transcription.substring(0, 3000)}` },
      ],
      max_tokens: 500,
      temperature: 0.3, // Lower temperature for more consistent analysis
      response_format: { type: 'json_object' },
    });

    if (!result.success) {
      console.error('OpenAI API error:', result.error);
      return errorResponse('AI analysis failed', 500);
    }

    const content = result.data.choices[0]?.message?.content;

    if (!content) {
      console.error('No content in OpenAI response');
      return errorResponse('Empty AI response', 500);
    }

    const parsed: AnalysisResult = JSON.parse(content);

    // Validate and sanitize topics
    const validTopics = (parsed.topics || [])
      .filter((t): t is string => typeof t === 'string')
      .filter((t): t is ValidTopic => VALID_TOPICS.includes(t as ValidTopic))
      .slice(0, 5);

    // Validate and sanitize traits (only keep high-confidence signals)
    const validTraits: Record<string, TraitSignal> = {};
    for (const trait of VALID_TRAITS) {
      const signal = parsed.traits?.[trait];
      if (
        signal &&
        (signal.direction === 'high' || signal.direction === 'low') &&
        typeof signal.confidence === 'number' &&
        signal.confidence >= 0.5 && // Only keep confident signals
        signal.confidence <= 1.0 &&
        typeof signal.evidence === 'string' &&
        signal.evidence.length > 0
      ) {
        validTraits[trait] = {
          direction: signal.direction,
          confidence: signal.confidence,
          evidence: signal.evidence.substring(0, 500),
        };
      }
    }

    // Sanitize values and coping patterns
    const valuesExpressed = (parsed.values_expressed || [])
      .filter((v): v is string => typeof v === 'string' && v.length > 0)
      .slice(0, 5);

    const copingPatterns = (parsed.coping_patterns || [])
      .filter((p): p is string => typeof p === 'string' && p.length > 0)
      .slice(0, 3);

    // Build database record
    const analysisRecord: Record<string, unknown> = {
      entry_id,
      user_id: user.id,
      word_count: wordCount,
      topics: validTopics,
      values_expressed: valuesExpressed,
      coping_patterns: copingPatterns,
      analysis_version: ANALYSIS_VERSION,
      prompt_version: PROMPT_VERSION,
      analyzed_at: new Date().toISOString(),
    };

    // Add trait signals
    for (const trait of VALID_TRAITS) {
      const signal = validTraits[trait];
      if (signal) {
        analysisRecord[`${trait}_direction`] = signal.direction;
        analysisRecord[`${trait}_confidence`] = signal.confidence;
        analysisRecord[`${trait}_evidence`] = signal.evidence;
      }
    }

    // Upsert personality analysis
    const { error: upsertError } = await supabase
      .from('entry_personality_analysis')
      .upsert(analysisRecord, { onConflict: 'entry_id' });

    if (upsertError) {
      console.error('Error saving personality analysis:', upsertError);
      return errorResponse('Failed to save analysis', 500);
    }

    // Update topic coverage
    for (const topic of validTopics) {
      await supabase
        .from('topic_coverage')
        .upsert({
          user_id: user.id,
          topic,
          entry_count: 1, // Will be incremented by trigger or recalculated
          last_entry_at: new Date().toISOString(),
        }, {
          onConflict: 'user_id,topic',
        })
        .then(async () => {
          // Increment entry count
          await supabase.rpc('increment_topic_coverage', {
            p_user_id: user.id,
            p_topic: topic,
          }).catch(() => {
            // RPC might not exist yet, that's ok
          });
        });
    }

    console.log(`Analyzed entry ${entry_id}: ${validTopics.length} topics, ${Object.keys(validTraits).length} trait signals`);

    return jsonResponse({
      success: true,
      analysis: {
        topics: validTopics,
        traits: validTraits,
        values_expressed: valuesExpressed,
        coping_patterns: copingPatterns,
      },
      word_count: wordCount,
    });
  } catch (error) {
    console.error('Personality analysis error:', error);
    return errorResponse(
      error instanceof Error ? error.message : String(error),
      500
    );
  }
});
