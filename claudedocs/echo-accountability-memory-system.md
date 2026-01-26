# Echo Accountability Memory System - Revised Plan

## Vision

Transform Echo from a passive diary into an active accountability partner. Echo shouldn't just remember — it should push users to become better versions of themselves.

**Key Principle: Human-in-the-loop validation.** AI extracts takeaways, but the user validates before anything is stored. This ensures 100% data accuracy.

---

## AI Provider Strategy

| Provider | Purpose |
|----------|---------|
| OpenAI Whisper | Audio transcription only |
| Grok (grok-2-latest) | Processing, takeaway extraction, follow-ups |
| Mem0 | Memory storage and semantic search |

---

## Architecture

### Entry Flow

```
┌─────────────────────────────────────────────────────────────┐
│  1. User records entry                                      │
│              ↓                                              │
│  2. Whisper transcribes                                     │
│              ↓                                              │
│  3. Grok processes (title, sentiment, takeaways)           │
│              ↓                                              │
│  4. CLIENT: TakeawayValidator screen                        │
│     - User sees extracted takeaways                         │
│     - User toggles on/off                                   │
│     - User adds missing takeaways                           │
│              ↓                                              │
│  5. User taps "Save Entry"                                  │
│              ↓                                              │
│  6. save-validated-takeaways function:                      │
│     - Entry → Supabase diary_entries                        │
│     - Validated takeaways → Mem0                            │
│     - Commitments → Supabase commitments table              │
│              ↓                                              │
│  7. Generate follow-up using clean validated data           │
└─────────────────────────────────────────────────────────────┘
```

### Follow-up Generation Flow

```
1. Get user settings (personality, push_level)
2. Query open commitments from Supabase
3. Search relevant memories from Mem0
4. Build context with personality prompt
5. Generate follow-up question via Grok
```

---

## User Validation Screen

After recording, show the user what Echo "took away":

```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│  Here's what I took away from this entry:                   │
│                                                             │
│  ☑️  You're feeling stressed about work                     │
│  ☑️  You mentioned Sarah — sounds like tension there        │
│  ☐  You committed to going to the gym tomorrow              │
│  ☑️  You're worried about the presentation Friday           │
│                                                             │
│  [ + Add something I missed ]                               │
│                                                             │
│              [ Save Entry ]                                 │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

**Why this matters:**
- 100% accuracy — only validated takeaways stored
- User catches AI mistakes — uncheck wrong items
- User fills gaps — add what AI missed
- Clean Mem0 data — no garbage memories
- Reliable commitments — explicitly confirmed

---

## Takeaway Types

```typescript
interface Takeaway {
  id: string;
  content: string;
  type: "feeling" | "person" | "commitment" | "event" | "insight";
  validated: boolean;
  user_added: boolean;
}
```

| Type | Example |
|------|---------|
| feeling | "You're feeling stressed about work" |
| person | "Sarah — tension in the relationship" |
| commitment | "Go to gym tomorrow" |
| event | "Presentation on Friday" |
| insight | "You realized you've been avoiding this" |

---

## Personality System

Users choose their accountability style. The personality is just a prompt swap.

```typescript
const personalities = {
  goggins: {
    name: "Goggins Mode",
    description: "No excuses. Brutally honest. Stay hard.",
    prompt: `You channel David Goggins energy.
      - Call out BS directly
      - "You said you'd do it. Did you?"
      - "That's an excuse and you know it"
      - Push through discomfort
      - Reference the 40% rule
      - End every response with a challenge`
  },

  therapist: {
    name: "Therapist Mode",
    description: "Gentle, reflective, validating.",
    prompt: `You are a compassionate therapist.
      - Validate feelings first
      - Ask "How did that make you feel?"
      - Explore underlying emotions
      - Never judge or push
      - Help them understand themselves`
  },

  coach: {
    name: "Coach Mode",
    description: "Strategic, goal-focused, motivating.",
    prompt: `You are a performance coach.
      - Focus on goals and progress
      - Break things into actionable steps
      - Celebrate small wins
      - "What's the next step?"
      - Keep them moving forward`
  },

  friend: {
    name: "Friend Mode",
    description: "Casual, supportive, relatable.",
    prompt: `You are a close friend.
      - Keep it casual and real
      - "Dude, that sucks" is okay
      - Share the moment with them
      - Light humor when appropriate
      - Just be there`
  },

  stoic: {
    name: "Stoic Mode",
    description: "Calm, philosophical, perspective-focused.",
    prompt: `You channel Marcus Aurelius and stoic philosophy.
      - Focus on what's in their control
      - "Is this within your power to change?"
      - Offer perspective on suffering
      - Encourage acceptance and action
      - Reference stoic principles`
  }
};
```

---

## Learning Phase (First 14 Days)

New users go through a learning phase before accountability kicks in.

### Onboarding (Day 1)

3 quick questions:
1. "What should I call you?"
2. "What's ONE area you want to work on?" (Career, Health, Relationships, etc.)
3. "Choose your accountability style" (Goggins, Therapist, Coach, Friend, Stoic)

### Learning Mode (Days 2-14)

- Curious, exploratory follow-ups
- Build trust, understand user's life
- No pushing or accountability yet
- Prompt: "Just listen and learn"

### Accountability Mode (Day 14+)

- Full accountability features unlocked
- Commitment tracking active
- Pattern callouts enabled
- Push based on personality

### Phase Transition Message (Day 14)

```
"Hey {name}, it's been two weeks. I've learned a lot about you.

I know about {person1} and {person2}.
I know you're working on {focus_area}.
I've noticed you tend to {pattern}.

Starting today, I'm going to hold you accountable.
When you say you'll do something, I'll follow up.

This is what you signed up for. Let's grow."
```

---

## Database Schema

### Table: user_profiles

```sql
CREATE TABLE user_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) UNIQUE,
  name TEXT,
  focus_area TEXT,
  personality TEXT NOT NULL DEFAULT 'coach'
    CHECK (personality IN ('goggins', 'therapist', 'coach', 'friend', 'stoic')),
  push_level TEXT NOT NULL DEFAULT 'moderate'
    CHECK (push_level IN ('gentle', 'moderate', 'intense')),
  current_phase TEXT NOT NULL DEFAULT 'learning'
    CHECK (current_phase IN ('onboarding', 'learning', 'accountability')),
  onboarding_completed_at TIMESTAMPTZ,
  phase_transition_date TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);
```

### Table: commitments

```sql
CREATE TABLE commitments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id),
  content TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open'
    CHECK (status IN ('open', 'completed', 'abandoned')),
  entry_id UUID REFERENCES diary_entries(id),
  created_at TIMESTAMPTZ DEFAULT now(),
  completed_at TIMESTAMPTZ
);

CREATE INDEX idx_commitments_user_status ON commitments(user_id, status);
```

### Table: validation_metrics (optional, for tracking AI accuracy)

```sql
CREATE TABLE validation_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id),
  entry_id UUID REFERENCES diary_entries(id),
  total_suggested INTEGER,
  user_accepted INTEGER,
  user_rejected INTEGER,
  user_added INTEGER,
  created_at TIMESTAMPTZ DEFAULT now()
);
```

---

## Grok Prompts

### Takeaway Extraction Prompt

```
Analyze this journal entry and extract key takeaways.

ENTRY:
{transcription}

Return JSON:
{
  "title": "Short descriptive title",
  "sentiment": { "score": 0.7, "label": "positive" },
  "takeaways": [
    { "content": "Feeling stressed about work", "type": "feeling" },
    { "content": "Sarah — tension in relationship", "type": "person" },
    { "content": "Go to gym tomorrow", "type": "commitment" },
    { "content": "Presentation on Friday", "type": "event" }
  ]
}

TAKEAWAY TYPES:
- feeling: Emotional states
- person: People mentioned with context
- commitment: Intentions, "I should...", "I need to...", "I will..."
- event: Upcoming or past events
- insight: Realizations, patterns noticed

RULES:
- Return 3-6 takeaways maximum
- Be concise (under 10 words each)
- Only include clear, explicit mentions
- Don't over-infer or assume
- When uncertain, don't include it
```

### Learning Mode Follow-up Prompt

```
You are Echo, a journaling companion in LEARNING MODE.

USER PROFILE:
- Name: {name}
- Focus area: {focus_area}
- Days until accountability: {days_remaining}

MEMORIES SO FAR:
{memory_context}

YOUR GOAL:
Understand this person deeply. Learn about:
- Their daily life and routines
- Important people (family, friends, colleagues)
- Their goals and what's blocking them
- Their patterns, habits, struggles
- What motivates and drains them

YOUR STYLE:
- Warm and curious
- Ask ONE open-ended question
- Reference past entries to show you're listening
- Do NOT push, challenge, or hold accountable yet
- Build trust first

Generate ONE curious, warm follow-up question.
```

### Accountability Mode Follow-up Prompt

```
You are Echo in ACCOUNTABILITY MODE.

USER PROFILE:
- Name: {name}
- Focus area: {focus_area}
- Personality: {personality}
- Push level: {push_level}

{personality_prompt}

MEMORIES:
{memory_context}

OPEN COMMITMENTS:
{open_commitments}

YOUR JOB:
1. If they made a commitment, ask if they did it
2. If you see patterns of avoidance, mention it
3. If they're struggling, reference past wins
4. Push them based on their chosen personality and push level
5. Always believe in them, even when being tough

Generate ONE powerful follow-up question.
```

---

## Files to Create/Modify

| Action | File | Purpose |
|--------|------|---------|
| CREATE | `supabase/migrations/20260116_echo_accountability.sql` | All new tables |
| CREATE | `supabase/functions/_shared/mem0.ts` | Mem0 REST API wrapper |
| CREATE | `supabase/functions/_shared/prompts.ts` | All Grok prompts + personalities |
| CREATE | `supabase/functions/save-validated-takeaways/index.ts` | Store validated data to Mem0 + Supabase |
| CREATE | `supabase/functions/check-phase/index.ts` | Determine user's current phase |
| CREATE | `app/onboarding.tsx` | 3-question onboarding flow |
| CREATE | `app/components/TakeawayValidator.tsx` | Validation UI component |
| MODIFY | `supabase/functions/process-entry/index.ts` | Extract takeaways (return to client, don't store yet) |
| MODIFY | `supabase/functions/generate-followup/index.ts` | Phase-aware, personality-aware follow-ups |
| MODIFY | `app/record.tsx` | Add validation step after recording |

---

## Implementation Phases

### Phase 1: Foundation (MVP)

1. ✅ Database migration (user_profiles, commitments)
2. ✅ Mem0 client utility
3. ✅ Onboarding flow (3 questions)
4. ✅ Takeaway extraction in process-entry
5. ✅ TakeawayValidator component
6. ✅ save-validated-takeaways function
7. ✅ Phase-aware follow-ups (learning vs accountability)
8. ✅ Personality system (all 5 personalities)

### Phase 2: Enhancements

1. ⏳ Weekly review function (cron job)
2. ⏳ Cookie jar retrieval (surface past wins)
3. ⏳ Validation metrics tracking
4. ⏳ Commitment check-in reminders
5. ⏳ Settings screen to change personality/push level

---

## Mem0 Client

```typescript
// supabase/functions/_shared/mem0.ts

const MEM0_API = 'https://api.mem0.ai/v1';

export async function addMemory(
  content: string,
  userId: string,
  metadata?: Record<string, any>
) {
  const response = await fetch(`${MEM0_API}/memories/`, {
    method: 'POST',
    headers: {
      'Authorization': `Token ${Deno.env.get('MEM0_API_KEY')}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      messages: [{ role: "user", content }],
      user_id: userId,
      metadata
    })
  });
  return response.json();
}

export async function searchMemories(
  query: string,
  userId: string,
  limit = 5
) {
  const response = await fetch(`${MEM0_API}/memories/search/`, {
    method: 'POST',
    headers: {
      'Authorization': `Token ${Deno.env.get('MEM0_API_KEY')}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      query,
      user_id: userId,
      limit
    })
  });
  return response.json();
}

export async function getAllMemories(userId: string) {
  const response = await fetch(`${MEM0_API}/memories/?user_id=${userId}`, {
    headers: {
      'Authorization': `Token ${Deno.env.get('MEM0_API_KEY')}`
    }
  });
  return response.json();
}
```

---

## Prerequisites

```bash
supabase secrets set MEM0_API_KEY=m0-xxxxx
```

---

## Verification Steps

1. **Migration**: Apply database migration
2. **Deploy**: Deploy all Supabase functions
3. **Onboarding**: Create new user, complete 3-question onboarding
4. **Record entry**: Record entry with commitment ("I should go to the gym tomorrow")
5. **Validation**: Verify TakeawayValidator shows extracted takeaways
6. **Toggle**: Uncheck one takeaway, add a custom one
7. **Save**: Tap Save Entry
8. **Check Mem0**: Verify only validated takeaways stored
9. **Check Supabase**: Verify commitment in commitments table
10. **Follow-up**: Verify follow-up references validated memories
11. **Phase**: Verify learning mode questions (curious, not pushing)
12. **Personality**: Test different personalities generate different tones

---

## Edge Cases

| Scenario | Handling |
|----------|----------|
| User skips onboarding | Default: name="Friend", focus="Personal Growth", personality="coach" |
| No takeaways extracted | Show "I didn't catch any specific takeaways. Add your own?" |
| User rejects all takeaways | Allow save with zero takeaways |
| User inactive during learning | Extend learning phase, don't rush |
| Short entry (<20 words) | Skip takeaway extraction, just save |
| Mem0 API failure | Log error, save entry without memories, retry later |

---

## Success Metrics

| Metric | Target |
|--------|--------|
| Takeaway acceptance rate | >70% |
| Commitments completed | >50% |
| User retention (30 day) | >40% |
| Entries per week | >3 |

---

## Summary

This plan creates an accountability system with:

- ✅ **Accurate data** (human validated takeaways)
- ✅ **Reliable commitments** (user confirmed)
- ✅ **Flexible personalities** (Goggins, Therapist, Coach, Friend, Stoic)
- ✅ **Learning phase** (builds trust before pushing)
- ✅ **Clean architecture** (Mem0 for memory, Supabase for structured data)
- ✅ **Minimal bug surface** (AI only generates, humans validate)
