-- Guided Prompts System Migration
-- Adds guided_prompts for structured conversation topics and completed_prompts for tracking

-- ============================================
-- Table: guided_prompts
-- Stores prompt templates with question sequences
-- ============================================
CREATE TABLE IF NOT EXISTS guided_prompts (
  id TEXT PRIMARY KEY,
  category TEXT NOT NULL,
  icon TEXT,
  title TEXT NOT NULL,
  description TEXT,
  duration_minutes INTEGER NOT NULL DEFAULT 3,
  phase TEXT NOT NULL DEFAULT 'both'
    CHECK (phase IN ('learning', 'accountability', 'both')),
  questions JSONB NOT NULL DEFAULT '[]'::jsonb,
  sort_order INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- No RLS needed - prompts are public/read-only for all authenticated users
-- Enable RLS but with permissive policy
ALTER TABLE guided_prompts ENABLE ROW LEVEL SECURITY;

-- All authenticated users can read prompts
CREATE POLICY "Authenticated users can read prompts" ON guided_prompts
  FOR SELECT USING (auth.uid() IS NOT NULL);

-- Create index for common queries
CREATE INDEX idx_guided_prompts_phase ON guided_prompts(phase, is_active);
CREATE INDEX idx_guided_prompts_sort ON guided_prompts(sort_order);

-- ============================================
-- Table: completed_prompts
-- Tracks which prompts users have completed
-- ============================================
CREATE TABLE IF NOT EXISTS completed_prompts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  prompt_id TEXT NOT NULL REFERENCES guided_prompts(id) ON DELETE CASCADE,
  entry_id UUID REFERENCES diary_entries(id) ON DELETE SET NULL,
  completed_at TIMESTAMPTZ DEFAULT now(),

  -- Can redo prompt on different days
  UNIQUE(user_id, prompt_id, (completed_at::date))
);

-- Enable RLS
ALTER TABLE completed_prompts ENABLE ROW LEVEL SECURITY;

-- Users can only view their own completed prompts
CREATE POLICY "Users can view own completed prompts" ON completed_prompts
  FOR SELECT USING (auth.uid() = user_id);

-- Users can only insert their own completed prompts
CREATE POLICY "Users can insert own completed prompts" ON completed_prompts
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Create indexes for performance
CREATE INDEX idx_completed_prompts_user ON completed_prompts(user_id);
CREATE INDEX idx_completed_prompts_user_prompt ON completed_prompts(user_id, prompt_id);

-- ============================================
-- Add prompt_id and is_guided to diary_entries
-- ============================================
ALTER TABLE diary_entries
ADD COLUMN IF NOT EXISTS prompt_id TEXT REFERENCES guided_prompts(id),
ADD COLUMN IF NOT EXISTS is_guided BOOLEAN DEFAULT false;

-- Index for guided entries queries
CREATE INDEX IF NOT EXISTS idx_diary_entries_guided ON diary_entries(user_id, is_guided);

-- ============================================
-- Seed Learning Phase Prompts
-- ============================================
INSERT INTO guided_prompts (id, category, icon, title, description, duration_minutes, phase, questions, sort_order, is_active) VALUES
(
  'childhood',
  'background',
  'home',
  'Your Childhood',
  'Reflect on where you came from and how it shaped you.',
  3,
  'learning',
  '[
    {
      "order": 1,
      "question": "Where did you grow up, and what was it like there?",
      "follow_up_prompt": "Ask about a specific memory or feeling from that place",
      "min_response_seconds": 30,
      "max_response_seconds": 90
    },
    {
      "order": 2,
      "question": "What''s one memory from childhood that still sticks with you today?",
      "follow_up_prompt": "Ask why that memory is significant or how it affected them",
      "min_response_seconds": 30,
      "max_response_seconds": 90
    },
    {
      "order": 3,
      "question": "How do you think your childhood shaped who you are now?",
      "follow_up_prompt": "Thank them for sharing and summarize what you learned",
      "min_response_seconds": 30,
      "max_response_seconds": 90
    }
  ]'::jsonb,
  1,
  true
),
(
  'work-career',
  'life',
  'briefcase',
  'Work & Career',
  'Explore your relationship with work and where you want to go.',
  4,
  'both',
  '[
    {
      "order": 1,
      "question": "What do you do for work, and how did you end up there?",
      "follow_up_prompt": "Ask about what they enjoy or struggle with in this role",
      "min_response_seconds": 30,
      "max_response_seconds": 90
    },
    {
      "order": 2,
      "question": "What''s the best and worst part of your job right now?",
      "follow_up_prompt": "Dig deeper into the worst part - what makes it hard?",
      "min_response_seconds": 30,
      "max_response_seconds": 90
    },
    {
      "order": 3,
      "question": "If you could change one thing about your work situation, what would it be?",
      "follow_up_prompt": "Ask what''s stopping them from making that change",
      "min_response_seconds": 30,
      "max_response_seconds": 90
    },
    {
      "order": 4,
      "question": "Where do you see yourself in your career a year from now?",
      "follow_up_prompt": "Wrap up with encouragement related to their goal",
      "min_response_seconds": 30,
      "max_response_seconds": 90
    }
  ]'::jsonb,
  2,
  true
),
(
  'relationships',
  'life',
  'heart',
  'Relationships',
  'Think about the important people in your life right now.',
  3,
  'both',
  '[
    {
      "order": 1,
      "question": "Who are the most important people in your life right now?",
      "follow_up_prompt": "Ask what makes one of these relationships special",
      "min_response_seconds": 30,
      "max_response_seconds": 90
    },
    {
      "order": 2,
      "question": "Is there a relationship that''s been on your mind lately?",
      "follow_up_prompt": "Ask what they wish was different about it",
      "min_response_seconds": 30,
      "max_response_seconds": 90
    },
    {
      "order": 3,
      "question": "What kind of friend or partner do you want to be?",
      "follow_up_prompt": "Ask what one small step they could take toward that",
      "min_response_seconds": 30,
      "max_response_seconds": 90
    }
  ]'::jsonb,
  3,
  true
),
(
  'gratitude',
  'mindfulness',
  'sparkles',
  'Something I''m Grateful For',
  'Focus on the positive and what''s going well.',
  2,
  'both',
  '[
    {
      "order": 1,
      "question": "What''s something good that happened recently, even if it was small?",
      "follow_up_prompt": "Ask what made it meaningful to them",
      "min_response_seconds": 30,
      "max_response_seconds": 60
    },
    {
      "order": 2,
      "question": "Who is someone you''re grateful to have in your life?",
      "follow_up_prompt": "Ask when was the last time they told that person",
      "min_response_seconds": 30,
      "max_response_seconds": 60
    }
  ]'::jsonb,
  4,
  true
),
(
  'fears-worries',
  'reflection',
  'cloud',
  'Fears & Worries',
  'What keeps you up at night.',
  3,
  'learning',
  '[
    {
      "order": 1,
      "question": "What''s something you''ve been worried about lately?",
      "follow_up_prompt": "Ask what the worst case scenario would look like",
      "min_response_seconds": 30,
      "max_response_seconds": 90
    },
    {
      "order": 2,
      "question": "When you feel anxious, what helps you cope?",
      "follow_up_prompt": "Ask if that''s something they could do more of",
      "min_response_seconds": 30,
      "max_response_seconds": 90
    },
    {
      "order": 3,
      "question": "What would you tell a friend who had the same worry?",
      "follow_up_prompt": "Point out they deserve that same compassion",
      "min_response_seconds": 30,
      "max_response_seconds": 90
    }
  ]'::jsonb,
  5,
  true
),
(
  'dreams-goals',
  'growth',
  'star',
  'Dreams & Goals',
  'What you want to achieve.',
  3,
  'learning',
  '[
    {
      "order": 1,
      "question": "What''s something you really want to accomplish in the next year?",
      "follow_up_prompt": "Ask why that goal matters to them",
      "min_response_seconds": 30,
      "max_response_seconds": 90
    },
    {
      "order": 2,
      "question": "What''s been holding you back from making progress on it?",
      "follow_up_prompt": "Ask what the smallest possible next step would be",
      "min_response_seconds": 30,
      "max_response_seconds": 90
    },
    {
      "order": 3,
      "question": "If you achieved this goal, how would your life be different?",
      "follow_up_prompt": "Encourage them to hold onto that vision",
      "min_response_seconds": 30,
      "max_response_seconds": 90
    }
  ]'::jsonb,
  6,
  true
),
(
  'weekly-checkin',
  'accountability',
  'calendar',
  'Weekly Check-in',
  'How your week went.',
  4,
  'accountability',
  '[
    {
      "order": 1,
      "question": "Looking back at this week, what stands out the most?",
      "follow_up_prompt": "Ask what they learned from that experience",
      "min_response_seconds": 30,
      "max_response_seconds": 90
    },
    {
      "order": 2,
      "question": "Did you make progress on what you said you would?",
      "follow_up_prompt": "If yes, celebrate. If no, ask what got in the way without judgment",
      "min_response_seconds": 30,
      "max_response_seconds": 90
    },
    {
      "order": 3,
      "question": "What''s one thing you''re proud of from this week?",
      "follow_up_prompt": "Acknowledge the effort that took",
      "min_response_seconds": 30,
      "max_response_seconds": 90
    },
    {
      "order": 4,
      "question": "What do you want to focus on next week?",
      "follow_up_prompt": "Ask what commitment they want to make",
      "min_response_seconds": 30,
      "max_response_seconds": 90
    }
  ]'::jsonb,
  7,
  true
),
(
  'goal-progress',
  'accountability',
  'target',
  'Goal Progress',
  'Update on your goals.',
  3,
  'accountability',
  '[
    {
      "order": 1,
      "question": "What goal have you been working toward lately?",
      "follow_up_prompt": "Ask what specific progress they''ve made",
      "min_response_seconds": 30,
      "max_response_seconds": 90
    },
    {
      "order": 2,
      "question": "What obstacles have you hit, and how did you handle them?",
      "follow_up_prompt": "Ask what they would do differently next time",
      "min_response_seconds": 30,
      "max_response_seconds": 90
    },
    {
      "order": 3,
      "question": "What''s the next milestone you''re aiming for?",
      "follow_up_prompt": "Ask them to commit to a specific action",
      "min_response_seconds": 30,
      "max_response_seconds": 90
    }
  ]'::jsonb,
  8,
  true
),
(
  'what-im-avoiding',
  'accountability',
  'eye-off',
  'What I''m Avoiding',
  'Be honest about avoidance.',
  3,
  'accountability',
  '[
    {
      "order": 1,
      "question": "What''s something you know you should do but keep putting off?",
      "follow_up_prompt": "Ask what makes it feel so hard to start",
      "min_response_seconds": 30,
      "max_response_seconds": 90
    },
    {
      "order": 2,
      "question": "What''s the cost of continuing to avoid it?",
      "follow_up_prompt": "Let them sit with that - don''t soften it",
      "min_response_seconds": 30,
      "max_response_seconds": 90
    },
    {
      "order": 3,
      "question": "What would it take for you to just do it?",
      "follow_up_prompt": "Challenge them to commit to one action today",
      "min_response_seconds": 30,
      "max_response_seconds": 90
    }
  ]'::jsonb,
  9,
  true
),
(
  'win-celebration',
  'accountability',
  'trophy',
  'Win Celebration',
  'Something you''re proud of.',
  2,
  'accountability',
  '[
    {
      "order": 1,
      "question": "What''s a win you''ve had recently that you haven''t celebrated enough?",
      "follow_up_prompt": "Ask what effort went into making that happen",
      "min_response_seconds": 30,
      "max_response_seconds": 90
    },
    {
      "order": 2,
      "question": "What does this win tell you about what you''re capable of?",
      "follow_up_prompt": "Encourage them to remember this feeling when things get hard",
      "min_response_seconds": 30,
      "max_response_seconds": 90
    }
  ]'::jsonb,
  10,
  true
)
ON CONFLICT (id) DO UPDATE SET
  category = EXCLUDED.category,
  icon = EXCLUDED.icon,
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  duration_minutes = EXCLUDED.duration_minutes,
  phase = EXCLUDED.phase,
  questions = EXCLUDED.questions,
  sort_order = EXCLUDED.sort_order,
  is_active = EXCLUDED.is_active;
