-- Add topics array and depth tier columns to guided_prompts
ALTER TABLE guided_prompts
ADD COLUMN IF NOT EXISTS topics TEXT[] DEFAULT '{}',
ADD COLUMN IF NOT EXISTS depth_tier INTEGER DEFAULT 1,
ADD COLUMN IF NOT EXISTS entries_required INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS streak_required INTEGER DEFAULT 0;

-- Add check constraint for depth_tier
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'guided_prompts_depth_tier_check'
  ) THEN
    ALTER TABLE guided_prompts
    ADD CONSTRAINT guided_prompts_depth_tier_check CHECK (depth_tier BETWEEN 1 AND 3);
  END IF;
END $$;

-- Create GIN index for array queries on topics
CREATE INDEX IF NOT EXISTS idx_guided_prompts_topics ON guided_prompts USING GIN(topics);

-- Create index for depth tier queries
CREATE INDEX IF NOT EXISTS idx_guided_prompts_depth ON guided_prompts(depth_tier);
