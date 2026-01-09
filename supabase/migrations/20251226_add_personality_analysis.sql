-- Migration: Add personality analysis tables for Journal Portrait feature
-- Created: 2025-12-26

-- ============================================================================
-- Table 1: entry_personality_analysis
-- Stores per-entry personality signals extracted during processing
-- ============================================================================

CREATE TABLE IF NOT EXISTS entry_personality_analysis (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entry_id UUID REFERENCES diary_entries(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,

  -- Entry metadata for quality filtering
  word_count INTEGER DEFAULT 0,

  -- Topics detected in this entry (life areas)
  topics TEXT[] DEFAULT '{}',

  -- Trait signals (nullable = no clear signal detected)
  -- Direction: 'high' or 'low' expression of trait
  -- Confidence: 0.0-1.0 model confidence in the signal
  -- Evidence: Quote or summary supporting the signal

  openness_direction TEXT CHECK (openness_direction IN ('high', 'low')),
  openness_confidence DECIMAL(3,2) CHECK (openness_confidence BETWEEN 0 AND 1),
  openness_evidence TEXT,

  conscientiousness_direction TEXT CHECK (conscientiousness_direction IN ('high', 'low')),
  conscientiousness_confidence DECIMAL(3,2) CHECK (conscientiousness_confidence BETWEEN 0 AND 1),
  conscientiousness_evidence TEXT,

  extraversion_direction TEXT CHECK (extraversion_direction IN ('high', 'low')),
  extraversion_confidence DECIMAL(3,2) CHECK (extraversion_confidence BETWEEN 0 AND 1),
  extraversion_evidence TEXT,

  agreeableness_direction TEXT CHECK (agreeableness_direction IN ('high', 'low')),
  agreeableness_confidence DECIMAL(3,2) CHECK (agreeableness_confidence BETWEEN 0 AND 1),
  agreeableness_evidence TEXT,

  neuroticism_direction TEXT CHECK (neuroticism_direction IN ('high', 'low')),
  neuroticism_confidence DECIMAL(3,2) CHECK (neuroticism_confidence BETWEEN 0 AND 1),
  neuroticism_evidence TEXT,

  -- Values and patterns observed
  values_expressed TEXT[] DEFAULT '{}',
  coping_patterns TEXT[] DEFAULT '{}',

  -- Metadata
  analyzed_at TIMESTAMPTZ DEFAULT NOW(),
  analysis_version TEXT DEFAULT '1.0',
  prompt_version TEXT DEFAULT '1.0',

  UNIQUE(entry_id)
);

-- Indexes for aggregation queries
CREATE INDEX IF NOT EXISTS idx_entry_personality_user ON entry_personality_analysis(user_id);
CREATE INDEX IF NOT EXISTS idx_entry_personality_analyzed ON entry_personality_analysis(analyzed_at);
CREATE INDEX IF NOT EXISTS idx_entry_personality_topics ON entry_personality_analysis USING GIN(topics);

-- ============================================================================
-- Table 2: personality_portraits
-- Aggregated personality portrait per user, updated periodically
-- Uses per-trait signal counts (not entry counts) per expert recommendation
-- ============================================================================

CREATE TABLE IF NOT EXISTS personality_portraits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE NOT NULL,

  -- Overall portrait metadata
  total_entries_analyzed INTEGER DEFAULT 0,
  topics_covered TEXT[] DEFAULT '{}',

  -- Per-trait aggregated data
  -- Score: -1 to 1 (low to high expression), NULL if insufficient data
  -- Confidence: 0-5 dots based on SIGNAL count (not entry count)
  -- Signal count: Number of entries with signals for this trait
  -- Variance: How consistent signals are (high variance = contradictory)
  -- Description: Human-readable pattern description

  openness_score DECIMAL(3,2) CHECK (openness_score BETWEEN -1 AND 1),
  openness_confidence INTEGER DEFAULT 0 CHECK (openness_confidence BETWEEN 0 AND 5),
  openness_signal_count INTEGER DEFAULT 0,
  openness_variance DECIMAL(3,2) DEFAULT 0,
  openness_description TEXT,

  conscientiousness_score DECIMAL(3,2) CHECK (conscientiousness_score BETWEEN -1 AND 1),
  conscientiousness_confidence INTEGER DEFAULT 0 CHECK (conscientiousness_confidence BETWEEN 0 AND 5),
  conscientiousness_signal_count INTEGER DEFAULT 0,
  conscientiousness_variance DECIMAL(3,2) DEFAULT 0,
  conscientiousness_description TEXT,

  extraversion_score DECIMAL(3,2) CHECK (extraversion_score BETWEEN -1 AND 1),
  extraversion_confidence INTEGER DEFAULT 0 CHECK (extraversion_confidence BETWEEN 0 AND 5),
  extraversion_signal_count INTEGER DEFAULT 0,
  extraversion_variance DECIMAL(3,2) DEFAULT 0,
  extraversion_description TEXT,

  agreeableness_score DECIMAL(3,2) CHECK (agreeableness_score BETWEEN -1 AND 1),
  agreeableness_confidence INTEGER DEFAULT 0 CHECK (agreeableness_confidence BETWEEN 0 AND 5),
  agreeableness_signal_count INTEGER DEFAULT 0,
  agreeableness_variance DECIMAL(3,2) DEFAULT 0,
  agreeableness_description TEXT,

  neuroticism_score DECIMAL(3,2) CHECK (neuroticism_score BETWEEN -1 AND 1),
  neuroticism_confidence INTEGER DEFAULT 0 CHECK (neuroticism_confidence BETWEEN 0 AND 5),
  neuroticism_signal_count INTEGER DEFAULT 0,
  neuroticism_variance DECIMAL(3,2) DEFAULT 0,
  neuroticism_description TEXT,

  -- Top values observed (ranked list)
  top_values TEXT[] DEFAULT '{}',

  -- Common coping patterns
  coping_patterns TEXT[] DEFAULT '{}',

  -- Coverage gaps - what topics we haven't seen
  coverage_gaps JSONB DEFAULT '[]',

  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  last_entry_analyzed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_personality_portraits_user ON personality_portraits(user_id);

-- ============================================================================
-- Table 3: topic_coverage
-- Track which life areas the user journals about
-- ============================================================================

CREATE TABLE IF NOT EXISTS topic_coverage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  topic TEXT NOT NULL,
  entry_count INTEGER DEFAULT 0,
  last_entry_at TIMESTAMPTZ,

  UNIQUE(user_id, topic)
);

CREATE INDEX IF NOT EXISTS idx_topic_coverage_user ON topic_coverage(user_id);

-- ============================================================================
-- RLS Policies
-- ============================================================================

ALTER TABLE entry_personality_analysis ENABLE ROW LEVEL SECURITY;
ALTER TABLE personality_portraits ENABLE ROW LEVEL SECURITY;
ALTER TABLE topic_coverage ENABLE ROW LEVEL SECURITY;

-- Users can only see their own personality data
CREATE POLICY "Users can view own personality analysis"
  ON entry_personality_analysis FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can view own portrait"
  ON personality_portraits FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can view own topic coverage"
  ON topic_coverage FOR SELECT
  USING (auth.uid() = user_id);

-- Service role can insert/update (edge functions)
CREATE POLICY "Service can manage personality analysis"
  ON entry_personality_analysis FOR ALL
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Service can manage portraits"
  ON personality_portraits FOR ALL
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Service can manage topic coverage"
  ON topic_coverage FOR ALL
  USING (true)
  WITH CHECK (true);
