-- Update user_goals check constraint to use new time-based goal keys
-- Old keys: 'light', 'mindful', 'balanced', 'committed', 'daily'
-- New keys: 'quick', 'focused', 'deep'

-- Drop the old constraint
ALTER TABLE user_goals DROP CONSTRAINT IF EXISTS user_goals_goal_key_check;

-- Add new constraint with updated goal keys
ALTER TABLE user_goals ADD CONSTRAINT user_goals_goal_key_check
  CHECK (goal_key IN ('quick', 'focused', 'deep'));

-- Migrate any existing data to new keys (if needed)
UPDATE user_goals SET goal_key = 'quick' WHERE goal_key IN ('light', 'daily');
UPDATE user_goals SET goal_key = 'focused' WHERE goal_key IN ('mindful', 'balanced');
UPDATE user_goals SET goal_key = 'deep' WHERE goal_key = 'committed';
