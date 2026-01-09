-- Migration: Add sentiment analysis columns to diary_entries
-- Description: Stores sentiment analysis results from AssemblyAI

-- Add sentiment columns
ALTER TABLE diary_entries
ADD COLUMN IF NOT EXISTS sentiment_score DECIMAL(3,2),
ADD COLUMN IF NOT EXISTS sentiment_label TEXT,
ADD COLUMN IF NOT EXISTS sentiment_emotions JSONB,
ADD COLUMN IF NOT EXISTS sentiment_analysis_method TEXT,
ADD COLUMN IF NOT EXISTS sentiment_analyzed_at TIMESTAMPTZ;

-- Add constraint for valid sentiment labels
ALTER TABLE diary_entries
ADD CONSTRAINT check_sentiment_label
CHECK (sentiment_label IS NULL OR sentiment_label IN ('positive', 'negative', 'neutral', 'mixed'));

-- Add constraint for sentiment score range
ALTER TABLE diary_entries
ADD CONSTRAINT check_sentiment_score
CHECK (sentiment_score IS NULL OR (sentiment_score >= -1.00 AND sentiment_score <= 1.00));

-- Index for filtering by sentiment
CREATE INDEX IF NOT EXISTS idx_diary_entries_sentiment_label ON diary_entries(sentiment_label);
CREATE INDEX IF NOT EXISTS idx_diary_entries_sentiment_score ON diary_entries(sentiment_score);

-- Comments for documentation
COMMENT ON COLUMN diary_entries.sentiment_score IS 'Overall sentiment score from -1 (very negative) to 1 (very positive)';
COMMENT ON COLUMN diary_entries.sentiment_label IS 'Primary sentiment category: positive, negative, neutral, or mixed';
COMMENT ON COLUMN diary_entries.sentiment_emotions IS 'Array of detected emotions with confidence scores, e.g., [{"emotion": "joy", "confidence": 0.85}]';
COMMENT ON COLUMN diary_entries.sentiment_analysis_method IS 'Method used for analysis: assemblyai, openai, or fallback';
COMMENT ON COLUMN diary_entries.sentiment_analyzed_at IS 'Timestamp when sentiment analysis was performed';
