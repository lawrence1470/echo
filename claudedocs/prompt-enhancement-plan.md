# Prompt Enhancement Implementation Plan

## Executive Summary

This plan details the implementation of two features to enhance Echo's guided prompts system:

1. **Topic Gap Analysis** - Surface prompts from categories users haven't explored recently
2. **Progressive Depth System** - Unlock deeper prompts as users build journaling consistency

Both features build on existing infrastructure: `guided_prompts`, `completed_prompts`, `topic_coverage`, and the `get-prompt-options` edge function.

---

## Current State Analysis

**Existing Infrastructure:**
- `guided_prompts` table with 10 prompts across learning/accountability phases
- `completed_prompts` table tracking user completions
- `topic_coverage` table tracks entry counts per topic (work, relationships, health, etc.)
- `entry_personality_analysis` extracts topics during personality analysis
- `get-prompt-options` edge function uses Grok to select 4 relevant prompts
- Streak calculation exists in `app/record.tsx` (calculated on-the-fly, not persisted)

**Valid Topics (from analyze-personality):**
`work`, `relationships`, `health`, `creativity`, `social`, `personal_growth`, `daily_life`, `emotions`, `family`, `finances`

---

## Feature 1: Topic Gap Analysis

### Goal
Surface prompts from categories the user hasn't explored recently, with messaging like "You haven't reflected on [topic] in a while..."

### Database Changes

```sql
-- Migration: add_prompt_topics.sql

-- Add topics array to guided_prompts
ALTER TABLE guided_prompts
ADD COLUMN IF NOT EXISTS topics TEXT[] DEFAULT '{}';

-- Update existing prompts with topic tags
UPDATE guided_prompts SET topics = ARRAY['family', 'emotions', 'personal_growth'] WHERE id = 'childhood';
UPDATE guided_prompts SET topics = ARRAY['work'] WHERE id = 'work-career';
UPDATE guided_prompts SET topics = ARRAY['relationships', 'social', 'family'] WHERE id = 'relationships';
UPDATE guided_prompts SET topics = ARRAY['emotions'] WHERE id = 'gratitude';
UPDATE guided_prompts SET topics = ARRAY['emotions', 'health'] WHERE id = 'fears-worries';
UPDATE guided_prompts SET topics = ARRAY['personal_growth'] WHERE id = 'dreams-goals';
UPDATE guided_prompts SET topics = ARRAY['personal_growth', 'daily_life'] WHERE id = 'weekly-checkin';
UPDATE guided_prompts SET topics = ARRAY['personal_growth'] WHERE id = 'goal-progress';
UPDATE guided_prompts SET topics = ARRAY['personal_growth', 'emotions'] WHERE id = 'what-im-avoiding';
UPDATE guided_prompts SET topics = ARRAY['personal_growth', 'emotions'] WHERE id = 'win-celebration';

-- Create GIN index for array queries
CREATE INDEX idx_guided_prompts_topics ON guided_prompts USING GIN(topics);
```

### Edge Function Changes

Modify `supabase/functions/get-prompt-options/index.ts`:

```typescript
// Get user's topic coverage for gap analysis
const { data: topicCoverage } = await supabase
  .from('topic_coverage')
  .select('topic, entry_count, last_entry_at')
  .eq('user_id', user.id);

// Calculate topic gaps (topics not covered in 14+ days or never covered)
const fourteenDaysAgo = new Date();
fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 14);

const allTopics = ['work', 'relationships', 'health', 'creativity', 'social',
                   'personal_growth', 'daily_life', 'emotions', 'family', 'finances'];

const coverageMap = new Map(topicCoverage?.map(t => [t.topic, t]) || []);

const topicGaps: string[] = allTopics.filter(topic => {
  const coverage = coverageMap.get(topic);
  if (!coverage) return true; // Never covered
  if (!coverage.last_entry_at) return true;
  return new Date(coverage.last_entry_at) < fourteenDaysAgo;
});

// Modify AI prompt to include topic gaps
const selectionPrompt = `...
TOPIC GAPS (haven't reflected on these recently):
${topicGaps.length > 0 ? topicGaps.join(', ') : 'None - user has broad coverage'}
...`;
```

### UI Changes

- Add `gapMessage` prop to `PromptCard` component
- Display gap badge: "You haven't reflected on [topic] in a while"
- Subtle visual treatment (not alarming, encouraging)

---

## Feature 2: Progressive Depth System

### Goal
Unlock deeper, more challenging prompts as users build journaling consistency.

### Depth Tiers

| Tier | Name | Unlock Requirement | Prompt Examples |
|------|------|-------------------|-----------------|
| 1 | Surface | Always available | Gratitude, Childhood memories, Work |
| 2 | Deeper | 5 entries OR 3-day streak | Relationships, Dreams, Weekly check-in |
| 3 | Profound | 15 entries OR 7-day streak | Fears, What I'm avoiding, Celebrations |

### Database Changes

```sql
-- Migration: add_prompt_depth_tiers.sql

-- Add depth tier columns to guided_prompts
ALTER TABLE guided_prompts
ADD COLUMN IF NOT EXISTS depth_tier INTEGER DEFAULT 1 CHECK (depth_tier BETWEEN 1 AND 3),
ADD COLUMN IF NOT EXISTS entries_required INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS streak_required INTEGER DEFAULT 0;

-- Update existing prompts with depth tiers
-- Tier 1: Introductory (always available)
UPDATE guided_prompts SET depth_tier = 1, entries_required = 0, streak_required = 0
WHERE id IN ('gratitude', 'childhood', 'work-career');

-- Tier 2: Deeper (5 entries or 3-day streak)
UPDATE guided_prompts SET depth_tier = 2, entries_required = 5, streak_required = 3
WHERE id IN ('relationships', 'dreams-goals', 'weekly-checkin', 'goal-progress');

-- Tier 3: Profound (15 entries or 7-day streak)
UPDATE guided_prompts SET depth_tier = 3, entries_required = 15, streak_required = 7
WHERE id IN ('fears-worries', 'what-im-avoiding', 'win-celebration');

-- Add engagement metrics to user_profiles
ALTER TABLE user_profiles
ADD COLUMN IF NOT EXISTS total_entries INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS current_streak INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS longest_streak INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS last_entry_date DATE;

-- Create index for depth tier queries
CREATE INDEX idx_guided_prompts_depth ON guided_prompts(depth_tier);
```

### Streak Tracking Trigger

```sql
-- Function to update user engagement metrics on new entry
CREATE OR REPLACE FUNCTION update_user_engagement()
RETURNS TRIGGER AS $$
DECLARE
  v_last_entry_date DATE;
  v_current_streak INTEGER;
  v_total_entries INTEGER;
BEGIN
  SELECT last_entry_date, current_streak, total_entries
  INTO v_last_entry_date, v_current_streak, v_total_entries
  FROM user_profiles WHERE user_id = NEW.user_id;

  IF NOT FOUND THEN
    INSERT INTO user_profiles (user_id, total_entries, current_streak, last_entry_date)
    VALUES (NEW.user_id, 1, 1, CURRENT_DATE);
    RETURN NEW;
  END IF;

  IF v_last_entry_date = CURRENT_DATE THEN
    v_current_streak := COALESCE(v_current_streak, 1);
  ELSIF v_last_entry_date = CURRENT_DATE - INTERVAL '1 day' THEN
    v_current_streak := COALESCE(v_current_streak, 0) + 1;
  ELSE
    v_current_streak := 1;
  END IF;

  UPDATE user_profiles SET
    total_entries = COALESCE(v_total_entries, 0) + 1,
    current_streak = v_current_streak,
    longest_streak = GREATEST(COALESCE(longest_streak, 0), v_current_streak),
    last_entry_date = CURRENT_DATE,
    updated_at = NOW()
  WHERE user_id = NEW.user_id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_engagement_on_entry
  AFTER INSERT ON diary_entries
  FOR EACH ROW EXECUTE FUNCTION update_user_engagement();
```

### Edge Function Changes

```typescript
// Calculate user's unlocked depth tier
function calculateUnlockedTier(entries: number, streak: number): number {
  if (entries >= 15 || streak >= 7) return 3;
  if (entries >= 5 || streak >= 3) return 2;
  return 1;
}

const userTier = calculateUnlockedTier(totalEntries, currentStreak);

// Filter prompts by unlocked tier
const { data: allPrompts } = await supabase
  .from('guided_prompts')
  .select('*')
  .lte('depth_tier', userTier)
  .or(`phase.eq.${userPhase},phase.eq.both`);

// Include "almost unlocked" prompts for UI teaser
const { data: lockedPrompts } = await supabase
  .from('guided_prompts')
  .select('id, title, depth_tier, entries_required, streak_required')
  .eq('depth_tier', userTier + 1)
  .limit(2);
```

### UI Changes

**Progression Indicator:**
```
Depth Tier 2 | 3 more entries to unlock deeper prompts
```

**Unlock Celebration:**
When user reaches a new tier, show brief celebration animation.

---

## Phased Rollout

### Phase 1: Database Foundation
- [ ] Create migration for `topics` column on `guided_prompts`
- [ ] Create migration for `depth_tier`, `entries_required`, `streak_required`
- [ ] Create migration for engagement metrics on `user_profiles`
- [ ] Add trigger function for streak tracking
- [ ] Backfill prompt topics and depth tiers
- [ ] Regenerate TypeScript types

### Phase 2: Backend Logic
- [ ] Add topic gap analysis to `get-prompt-options`
- [ ] Add depth tier filtering to `get-prompt-options`
- [ ] Include engagement metrics in response
- [ ] Test edge function

### Phase 3: UI Integration
- [ ] Add gap message to `PromptCard`
- [ ] Add progression indicator to selection screen
- [ ] Add unlock hint messaging
- [ ] Test full flow

### Phase 4: Polish
- [ ] Unlock celebration animation
- [ ] End-to-end testing
- [ ] Monitor Sentry

---

## Type Updates

```typescript
// lib/prompts.ts
export interface GuidedPrompt {
  id: string;
  icon: string;
  title: string;
  description: string;
  phase: 'learning' | 'accountability' | 'both';
  questions: PromptQuestion[];
  topics?: string[];           // NEW
  depth_tier?: number;         // NEW
  entries_required?: number;   // NEW
  streak_required?: number;    // NEW
  created_at?: string;
  updated_at?: string;
}

export interface ProgressionInfo {
  userTier: number;
  totalEntries: number;
  currentStreak: number;
  upcomingUnlocks: Array<{
    id: string;
    title: string;
    entries_required: number;
    streak_required: number;
  }>;
}
```

---

## Key Files

| File | Changes |
|------|---------|
| `supabase/functions/get-prompt-options/index.ts` | Topic gaps, depth filtering |
| `app/prompt-selection.tsx` | Gap badges, progression UI |
| `lib/prompts.ts` | Extended types |
| `components/PromptCard.tsx` | Gap message prop |
| `types/database.ts` | Regenerate after migrations |

---

## Success Metrics

| Metric | Target |
|--------|--------|
| Prompt diversity (unique prompts/user/week) | +40% |
| Topic coverage breadth | 5+ topics within 30 days |
| User engagement (entries/week) | +20% |
| Depth tier 2 unlock rate | >50% of users |
| Depth tier 3 unlock rate | >25% of users |
