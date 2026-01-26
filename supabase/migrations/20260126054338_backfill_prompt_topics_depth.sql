-- Backfill prompts with topics and depth tiers

-- Learning Phase
-- Tier 1: Easy entry points
UPDATE guided_prompts
SET topics = ARRAY['daily_life', 'emotions'], depth_tier = 1, entries_required = 0, streak_required = 0
WHERE id = 'daily-reflection';

UPDATE guided_prompts
SET topics = ARRAY['emotions', 'health'], depth_tier = 1, entries_required = 0, streak_required = 0
WHERE id = 'stress-check';

UPDATE guided_prompts
SET topics = ARRAY['personal_growth', 'emotions'], depth_tier = 1, entries_required = 0, streak_required = 0
WHERE id = 'win-tracker';

-- Tier 2: Requires some journaling consistency
UPDATE guided_prompts
SET topics = ARRAY['health', 'daily_life'], depth_tier = 2, entries_required = 5, streak_required = 3
WHERE id = 'energy-audit';

UPDATE guided_prompts
SET topics = ARRAY['relationships', 'social', 'family'], depth_tier = 2, entries_required = 5, streak_required = 3
WHERE id = 'relationship-pulse';

-- Accountability Phase
-- Tier 1: Easy entry points
UPDATE guided_prompts
SET topics = ARRAY['daily_life', 'personal_growth'], depth_tier = 1, entries_required = 0, streak_required = 0
WHERE id = 'week-ahead';

UPDATE guided_prompts
SET topics = ARRAY['personal_growth', 'health'], depth_tier = 1, entries_required = 0, streak_required = 0
WHERE id = 'habit-check';

-- Tier 2: Deeper reflection
UPDATE guided_prompts
SET topics = ARRAY['personal_growth', 'work'], depth_tier = 2, entries_required = 5, streak_required = 3
WHERE id = 'goal-progress';

-- Tier 3: Profound introspection
UPDATE guided_prompts
SET topics = ARRAY['emotions', 'personal_growth'], depth_tier = 3, entries_required = 15, streak_required = 7
WHERE id = 'fear-facing';

UPDATE guided_prompts
SET topics = ARRAY['personal_growth', 'emotions'], depth_tier = 3, entries_required = 15, streak_required = 7
WHERE id = 'values-alignment';
