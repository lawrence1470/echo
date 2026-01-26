# Weekly Review & Notification System (Phase 2)

> **Note:** This is a follow-up feature to implement AFTER the main accountability system is complete.

## Overview

A cron job that runs weekly to:
1. Generate a personalized weekly review for each user
2. Send a push notification prompting them to view it

---

## User Experience

### Push Notification (Sunday 9am local time)

```
┌─────────────────────────────────────────┐
│ 📊 Echo                                 │
│                                         │
│ Your weekly review is ready.            │
│ See how your week went →                │
└─────────────────────────────────────────┘
```

### Weekly Review Screen

```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│  Week of Jan 12 - Jan 18                                    │
│                                                             │
│  ────────────────────────────────────────────────────────  │
│                                                             │
│  📈 YOUR WEEK AT A GLANCE                                   │
│                                                             │
│  Entries: 5                                                 │
│  Mood trend: Improving ↗                                    │
│  Commitments kept: 3/5 (60%)                               │
│                                                             │
│  ────────────────────────────────────────────────────────  │
│                                                             │
│  🏆 WINS                                                    │
│                                                             │
│  • Finally had the conversation with Sarah                  │
│  • Went to the gym twice                                    │
│  • Finished the presentation                                │
│                                                             │
│  ────────────────────────────────────────────────────────  │
│                                                             │
│  ⚠️ PATTERNS NOTICED                                        │
│                                                             │
│  • You mentioned feeling tired 3 times                      │
│  • Work stress came up in every entry                       │
│                                                             │
│  ────────────────────────────────────────────────────────  │
│                                                             │
│  📋 UNFINISHED BUSINESS                                     │
│                                                             │
│  • Call mom (mentioned Monday, still open)                  │
│  • Start the side project                                   │
│                                                             │
│  ────────────────────────────────────────────────────────  │
│                                                             │
│  💬 ECHO'S REFLECTION                                       │
│                                                             │
│  "You made real progress with Sarah this week. That took   │
│  courage. But I noticed you're still avoiding the side     │
│  project — you've mentioned it 3 weeks in a row now.       │
│  What's really holding you back?"                          │
│                                                             │
│  ────────────────────────────────────────────────────────  │
│                                                             │
│  🎯 CHALLENGE FOR NEXT WEEK                                 │
│                                                             │
│  "Spend just 30 minutes on the side project. Not to        │
│  finish it — just to start. Report back."                  │
│                                                             │
│              [ Got it, let's go ]                           │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

---

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│  CRON (Sunday 9am UTC)                                      │
│              ↓                                              │
│  generate-weekly-reviews function                           │
│              ↓                                              │
│  For each user with weekly_review_enabled:                  │
│    1. Fetch week's entries from Supabase                    │
│    2. Fetch week's memories from Mem0                       │
│    3. Calculate stats (entries, commitments, mood)          │
│    4. Generate AI reflection via Grok                       │
│    5. Save review to weekly_reviews table                   │
│    6. Send push notification via Expo                       │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

---

## Database Schema

### Table: weekly_reviews

```sql
CREATE TABLE weekly_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id),
  week_start DATE NOT NULL,
  week_end DATE NOT NULL,

  -- Stats
  entry_count INTEGER,
  mood_trend TEXT, -- 'improving', 'stable', 'declining'
  commitments_made INTEGER,
  commitments_kept INTEGER,

  -- Content (AI generated)
  wins JSONB, -- ["Had conversation with Sarah", "Went to gym"]
  patterns JSONB, -- ["Mentioned tired 3x", "Work stress in every entry"]
  unfinished JSONB, -- ["Call mom", "Side project"]
  reflection TEXT, -- AI-generated paragraph
  challenge TEXT, -- AI-generated challenge for next week

  -- Meta
  notification_sent_at TIMESTAMPTZ,
  viewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),

  UNIQUE(user_id, week_start)
);

CREATE INDEX idx_weekly_reviews_user ON weekly_reviews(user_id, week_start DESC);
```

### Add to user_profiles

```sql
ALTER TABLE user_profiles
ADD COLUMN weekly_review_enabled BOOLEAN DEFAULT true,
ADD COLUMN weekly_review_day INTEGER DEFAULT 0, -- 0 = Sunday
ADD COLUMN weekly_review_time TIME DEFAULT '09:00:00',
ADD COLUMN timezone TEXT DEFAULT 'UTC',
ADD COLUMN expo_push_token TEXT;
```

---

## Edge Functions

### generate-weekly-reviews/index.ts

```typescript
// supabase/functions/generate-weekly-reviews/index.ts

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { searchMemories } from "../_shared/mem0.ts";

serve(async (req) => {
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  );

  // Get users who have weekly reviews enabled
  const { data: users } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('weekly_review_enabled', true)
    .eq('current_phase', 'accountability');

  const weekStart = getWeekStart();
  const weekEnd = getWeekEnd();

  for (const user of users || []) {
    try {
      // 1. Get week's entries
      const { data: entries } = await supabase
        .from('diary_entries')
        .select('*')
        .eq('user_id', user.user_id)
        .gte('created_at', weekStart.toISOString())
        .lte('created_at', weekEnd.toISOString());

      // 2. Get week's commitments
      const { data: commitments } = await supabase
        .from('commitments')
        .select('*')
        .eq('user_id', user.user_id)
        .gte('created_at', weekStart.toISOString());

      // 3. Get memories for context
      const memories = await searchMemories(
        "wins accomplishments struggles patterns this week",
        user.user_id,
        10
      );

      // 4. Calculate stats
      const stats = calculateStats(entries, commitments);

      // 5. Generate AI review
      const review = await generateReview(user, entries, commitments, memories, stats);

      // 6. Save review
      await supabase.from('weekly_reviews').upsert({
        user_id: user.user_id,
        week_start: weekStart.toISOString().split('T')[0],
        week_end: weekEnd.toISOString().split('T')[0],
        ...stats,
        ...review
      });

      // 7. Send push notification
      if (user.expo_push_token) {
        await sendPushNotification(user.expo_push_token, {
          title: "Your weekly review is ready",
          body: "See how your week went →"
        });
      }

    } catch (error) {
      console.error(`Failed for user ${user.user_id}:`, error);
    }
  }

  return new Response(JSON.stringify({ success: true }));
});

function calculateStats(entries: any[], commitments: any[]) {
  const moodScores = entries
    .filter(e => e.sentiment?.score)
    .map(e => e.sentiment.score);

  const avgMood = moodScores.reduce((a, b) => a + b, 0) / moodScores.length;
  const firstHalf = moodScores.slice(0, Math.floor(moodScores.length / 2));
  const secondHalf = moodScores.slice(Math.floor(moodScores.length / 2));

  const firstAvg = firstHalf.reduce((a, b) => a + b, 0) / firstHalf.length || 0;
  const secondAvg = secondHalf.reduce((a, b) => a + b, 0) / secondHalf.length || 0;

  let moodTrend = 'stable';
  if (secondAvg - firstAvg > 0.1) moodTrend = 'improving';
  if (firstAvg - secondAvg > 0.1) moodTrend = 'declining';

  return {
    entry_count: entries.length,
    mood_trend: moodTrend,
    commitments_made: commitments.length,
    commitments_kept: commitments.filter(c => c.status === 'completed').length
  };
}

async function generateReview(user, entries, commitments, memories, stats) {
  const prompt = `Generate a weekly review for ${user.name}.

PERSONALITY: ${user.personality}
PUSH LEVEL: ${user.push_level}

THIS WEEK'S ENTRIES:
${entries.map(e => `- ${e.title}: ${e.transcription?.substring(0, 200)}`).join('\n')}

COMMITMENTS:
${commitments.map(c => `- ${c.content} (${c.status})`).join('\n')}

MEMORIES/CONTEXT:
${memories.map(m => `- ${m.memory}`).join('\n')}

STATS:
- Entries: ${stats.entry_count}
- Mood trend: ${stats.mood_trend}
- Commitments kept: ${stats.commitments_kept}/${stats.commitments_made}

Return JSON:
{
  "wins": ["win 1", "win 2"],
  "patterns": ["pattern 1", "pattern 2"],
  "unfinished": ["unfinished 1", "unfinished 2"],
  "reflection": "2-3 sentence personalized reflection in ${user.personality} style",
  "challenge": "One specific challenge for next week"
}

Be specific. Reference actual things from their entries. Match their chosen personality tone.`;

  const response = await callGrok(prompt);
  return JSON.parse(response);
}

async function sendPushNotification(token: string, message: { title: string; body: string }) {
  await fetch('https://exp.host/--/api/v2/push/send', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      to: token,
      title: message.title,
      body: message.body,
      data: { screen: 'weekly-review' }
    })
  });
}
```

---

## Cron Setup (pg_cron)

```sql
-- Migration: supabase/migrations/20260120_weekly_review_cron.sql

-- Enable extensions
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

-- Schedule weekly review generation: Every Sunday at 9am UTC
SELECT cron.schedule(
  'generate-weekly-reviews',
  '0 9 * * 0',
  $$
  SELECT net.http_post(
    url := 'https://your-project.supabase.co/functions/v1/generate-weekly-reviews',
    headers := '{"Authorization": "Bearer YOUR_SERVICE_ROLE_KEY", "Content-Type": "application/json"}'::jsonb,
    body := '{}'::jsonb
  );
  $$
);
```

---

## Client Components

### app/weekly-review.tsx

```typescript
// Screen to display the weekly review
// Navigate here when user taps notification or "Weekly Review" button

export default function WeeklyReviewScreen() {
  const [review, setReview] = useState<WeeklyReview | null>(null);

  useEffect(() => {
    fetchLatestReview();
    markAsViewed();
  }, []);

  // ... render the review UI from mockup above
}
```

### Push Notification Registration

```typescript
// In app initialization
import * as Notifications from 'expo-notifications';

async function registerForPushNotifications() {
  const { status } = await Notifications.requestPermissionsAsync();
  if (status !== 'granted') return;

  const token = await Notifications.getExpoPushTokenAsync();

  // Save to user_profiles
  await supabase
    .from('user_profiles')
    .update({ expo_push_token: token.data })
    .eq('user_id', userId);
}
```

---

## Files to Create

| Action | File | Purpose |
|--------|------|---------|
| CREATE | `supabase/migrations/20260120_weekly_reviews.sql` | weekly_reviews table + user_profiles columns |
| CREATE | `supabase/migrations/20260120_weekly_review_cron.sql` | pg_cron setup |
| CREATE | `supabase/functions/generate-weekly-reviews/index.ts` | Main cron function |
| CREATE | `app/weekly-review.tsx` | Review display screen |
| CREATE | `components/WeeklyReviewCard.tsx` | Review UI component |
| MODIFY | `app/_layout.tsx` | Handle push notification deep linking |
| MODIFY | `lib/notifications.ts` | Push notification registration |

---

## Prerequisites

1. Main accountability system complete
2. Expo push notifications configured
3. pg_cron and pg_net extensions enabled
4. Service role key stored securely

---

## Settings

Users can configure in settings:

```
┌─────────────────────────────────────────────────────────────┐
│  Weekly Review Settings                                     │
│                                                             │
│  ☑️  Enable weekly reviews                                  │
│                                                             │
│  Day:  [ Sunday ▼ ]                                         │
│  Time: [ 9:00 AM ▼ ]                                        │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

---

## Edge Cases

| Scenario | Handling |
|----------|----------|
| User has no entries this week | Skip review, no notification |
| User in learning phase | Skip review (not ready for accountability) |
| Push token expired | Log error, still save review (viewable in app) |
| User disabled reviews | Skip entirely |
| Review already exists for week | Update existing (upsert) |

---

## Success Metrics

| Metric | Target |
|--------|--------|
| Review open rate (from notification) | >40% |
| Time spent on review screen | >30 seconds |
| Challenge acceptance rate | >60% |
| Week-over-week retention | +10% |

---

## Future Enhancements

1. **Shareable reviews** — Export as image for social media
2. **Monthly/yearly reviews** — Longer-term patterns
3. **Streak tracking** — Consecutive weeks with reviews viewed
4. **Review history** — Browse past weeks
5. **Custom review day** — Not everyone wants Sunday
