# Guided Prompts System

> **Purpose:** Help users who don't know what to talk about by offering AI-generated conversation topics that guide them through a structured, multi-question session.

---

## Overview

Instead of staring at a blank recording screen, users see curated prompt options. Each prompt is a **guided conversation** — the Orb asks a series of small questions with pauses for the user to respond.

---

## User Flow

```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│  Home Screen                                                │
│       ↓                                                     │
│  Tap Record Button                                          │
│       ↓                                                     │
│  Prompt Selection Screen                                    │
│    • See 3-4 AI-generated prompt options                    │
│    • Or tap "Free Flow" to skip                             │
│       ↓                                                     │
│  User selects a prompt (e.g., "Your Childhood")             │
│       ↓                                                     │
│  Guided Recording Session                                   │
│    • Orb asks Question 1 → User responds (1-2 min)          │
│    • Orb asks Question 2 → User responds (1-2 min)          │
│    • Orb asks Question 3 → User responds (1-2 min)          │
│    • Session complete                                       │
│       ↓                                                     │
│  Takeaway Validation (same as regular entries)              │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

---

## UI Screens

### Screen 1: Prompt Selection

Shown when user taps the record button:

```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│  What's on your mind?                                       │
│                                                             │
│  ────────────────────────────────────────────────────────  │
│                                                             │
│  💭 SUGGESTED TOPICS                                        │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ 💒 Your Childhood                                    │   │
│  │                                                      │   │
│  │ Reflect on where you came from and                   │   │
│  │ how it shaped you.                                   │   │
│  │                                                 3 min │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ 💼 Work & Career                                     │   │
│  │                                                      │   │
│  │ Explore your relationship with work                  │   │
│  │ and where you want to go.                            │   │
│  │                                                 4 min │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ ❤️ Relationships                                     │   │
│  │                                                      │   │
│  │ Think about the important people                     │   │
│  │ in your life right now.                              │   │
│  │                                                 3 min │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ ✨ Something I'm Grateful For                        │   │
│  │                                                      │   │
│  │ Focus on the positive and what's                     │   │
│  │ going well.                                          │   │
│  │                                                 2 min │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  ────────────────────────────────────────────────────────  │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │                                                      │   │
│  │           🎙️ Free Flow                               │   │
│  │                                                      │   │
│  │       Just talk about whatever's on                  │   │
│  │       your mind. No guidance.                        │   │
│  │                                                      │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### Screen 2: Guided Recording Session

After selecting a prompt, the Orb guides them through questions:

```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│  Your Childhood                                    1 of 3   │
│                                                             │
│  ────────────────────────────────────────────────────────  │
│                                                             │
│                                                             │
│                         ◉                                   │
│                      (  Orb  )                              │
│                         ◉                                   │
│                                                             │
│                                                             │
│  ────────────────────────────────────────────────────────  │
│                                                             │
│  "Where did you grow up, and what was                       │
│   it like there?"                                           │
│                                                             │
│  ────────────────────────────────────────────────────────  │
│                                                             │
│                      ◯ 1:24                                 │
│                   Recording...                              │
│                                                             │
│  ────────────────────────────────────────────────────────  │
│                                                             │
│         [ Pause ]          [ Next Question → ]              │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### Screen 3: Orb Asks Follow-up

After user finishes responding, Orb asks the next question:

```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│  Your Childhood                                    2 of 3   │
│                                                             │
│  ────────────────────────────────────────────────────────  │
│                                                             │
│                                                             │
│                         ◉                                   │
│                      (  Orb  )                              │
│                         ◉                                   │
│                       Speaking                              │
│                                                             │
│  ────────────────────────────────────────────────────────  │
│                                                             │
│  "That's interesting. What's one memory                     │
│   from that time that still sticks                          │
│   with you today?"                                          │
│                                                             │
│  ────────────────────────────────────────────────────────  │
│                                                             │
│                   Listening in 3s...                        │
│                                                             │
│  ────────────────────────────────────────────────────────  │
│                                                             │
│              [ Skip Question ]                              │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### Screen 4: Session Complete

```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│  Your Childhood                                    ✓ Done   │
│                                                             │
│  ────────────────────────────────────────────────────────  │
│                                                             │
│                                                             │
│                         ◉                                   │
│                      (  Orb  )                              │
│                         ◉                                   │
│                                                             │
│                                                             │
│  ────────────────────────────────────────────────────────  │
│                                                             │
│  "Thanks for sharing that with me.                          │
│   I learned a lot about where you                           │
│   come from."                                               │
│                                                             │
│  ────────────────────────────────────────────────────────  │
│                                                             │
│              [ Review & Save Entry ]                        │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

---

## Prompt Categories

### Learning Phase Prompts (Days 1-14)

Focused on understanding the user:

| Category | Icon | Description | Duration |
|----------|------|-------------|----------|
| Your Childhood | 💒 | Where you came from | 3 min |
| Family | 👨‍👩‍👧 | Important family relationships | 3 min |
| Work & Career | 💼 | Your job and ambitions | 4 min |
| Relationships | ❤️ | Friends, partners, connections | 3 min |
| Health & Body | 💪 | Physical and mental health | 3 min |
| Dreams & Goals | 🌟 | What you want to achieve | 3 min |
| Fears & Worries | 😰 | What keeps you up at night | 3 min |
| Gratitude | ✨ | What you're thankful for | 2 min |
| A Typical Day | 📅 | Your daily routine | 3 min |
| What Makes You Happy | 😊 | Joy and fulfillment | 2 min |

### Accountability Phase Prompts (Day 14+)

Focused on growth and action:

| Category | Icon | Description | Duration |
|----------|------|-------------|----------|
| Weekly Check-in | 📊 | How your week went | 4 min |
| Goal Progress | 🎯 | Update on your goals | 3 min |
| Challenge Reflection | 💪 | Something hard you faced | 3 min |
| Relationship Update | ❤️ | How things are with [person] | 3 min |
| Commitment Review | ✅ | Did you do what you said? | 3 min |
| What I'm Avoiding | 🙈 | Be honest about avoidance | 3 min |
| Win Celebration | 🏆 | Something you're proud of | 2 min |
| Energy Check | 🔋 | What's draining/energizing you | 3 min |

---

## Prompt Structure

Each prompt has a sequence of questions:

```typescript
interface GuidedPrompt {
  id: string;
  category: string;
  icon: string;
  title: string;
  description: string;
  duration_minutes: number;
  phase: "learning" | "accountability" | "both";
  questions: PromptQuestion[];
}

interface PromptQuestion {
  order: number;
  question: string;
  follow_up_prompt: string; // For AI to generate contextual follow-up
  min_response_seconds: number;
  max_response_seconds: number;
}
```

### Example: "Your Childhood" Prompt

```typescript
const childhoodPrompt: GuidedPrompt = {
  id: "childhood",
  category: "background",
  icon: "💒",
  title: "Your Childhood",
  description: "Reflect on where you came from and how it shaped you.",
  duration_minutes: 3,
  phase: "learning",
  questions: [
    {
      order: 1,
      question: "Where did you grow up, and what was it like there?",
      follow_up_prompt: "Ask about a specific memory or feeling from that place",
      min_response_seconds: 30,
      max_response_seconds: 90
    },
    {
      order: 2,
      question: "What's one memory from childhood that still sticks with you today?",
      follow_up_prompt: "Ask why that memory is significant or how it affected them",
      min_response_seconds: 30,
      max_response_seconds: 90
    },
    {
      order: 3,
      question: "How do you think your childhood shaped who you are now?",
      follow_up_prompt: "Thank them for sharing and summarize what you learned",
      min_response_seconds: 30,
      max_response_seconds: 90
    }
  ]
};
```

### Example: "Work & Career" Prompt

```typescript
const workPrompt: GuidedPrompt = {
  id: "work-career",
  category: "life",
  icon: "💼",
  title: "Work & Career",
  description: "Explore your relationship with work and where you want to go.",
  duration_minutes: 4,
  phase: "both",
  questions: [
    {
      order: 1,
      question: "What do you do for work, and how did you end up there?",
      follow_up_prompt: "Ask about what they enjoy or struggle with in this role",
      min_response_seconds: 30,
      max_response_seconds: 90
    },
    {
      order: 2,
      question: "What's the best and worst part of your job right now?",
      follow_up_prompt: "Dig deeper into the worst part - what makes it hard?",
      min_response_seconds: 30,
      max_response_seconds: 90
    },
    {
      order: 3,
      question: "If you could change one thing about your work situation, what would it be?",
      follow_up_prompt: "Ask what's stopping them from making that change",
      min_response_seconds: 30,
      max_response_seconds: 90
    },
    {
      order: 4,
      question: "Where do you see yourself in your career a year from now?",
      follow_up_prompt: "Wrap up with encouragement related to their goal",
      min_response_seconds: 30,
      max_response_seconds: 90
    }
  ]
};
```

---

## AI-Generated Prompt Options

Each time user opens the prompt selection screen, show 3-4 relevant options:

```typescript
async function getPromptOptions(userId: string): Promise<GuidedPrompt[]> {
  const profile = await getProfile(userId);
  const completedPrompts = await getCompletedPrompts(userId);
  const memories = await searchMemories("recent topics concerns", userId);

  // Get prompts appropriate for user's phase
  const availablePrompts = ALL_PROMPTS.filter(p =>
    (p.phase === profile.current_phase || p.phase === "both") &&
    !completedPrompts.includes(p.id) // Don't repeat recently done prompts
  );

  // AI selects most relevant based on context
  const prompt = `Select 3-4 prompts most relevant for this user.

USER PHASE: ${profile.current_phase}
FOCUS AREA: ${profile.focus_area}
RECENT MEMORIES: ${memories.map(m => m.memory).join(', ')}
COMPLETED PROMPTS: ${completedPrompts.join(', ')}

AVAILABLE PROMPTS:
${availablePrompts.map(p => `- ${p.id}: ${p.title} - ${p.description}`).join('\n')}

Return JSON array of prompt IDs in order of relevance:
["prompt_id_1", "prompt_id_2", "prompt_id_3"]`;

  const selected = await callGrok(prompt);
  return selected.map(id => availablePrompts.find(p => p.id === id));
}
```

---

## Guided Session Flow

### Technical Flow

```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│  1. User selects prompt                                     │
│              ↓                                              │
│  2. Load prompt questions                                   │
│              ↓                                              │
│  3. TTS: Orb speaks Question 1                              │
│              ↓                                              │
│  4. Start recording (30-90 seconds)                         │
│              ↓                                              │
│  5. User responds                                           │
│              ↓                                              │
│  6. User taps "Next" or timer ends                          │
│              ↓                                              │
│  7. Quick transcription of response                         │
│              ↓                                              │
│  8. AI generates contextual follow-up (optional)            │
│              ↓                                              │
│  9. TTS: Orb speaks Question 2 (or follow-up)               │
│              ↓                                              │
│  10. Repeat until all questions done                        │
│              ↓                                              │
│  11. Combine all responses into single entry                │
│              ↓                                              │
│  12. Process & show Takeaway Validation                     │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### State Management

```typescript
interface GuidedSessionState {
  promptId: string;
  currentQuestionIndex: number;
  responses: {
    questionIndex: number;
    audioUri: string;
    transcription?: string;
    duration: number;
  }[];
  isRecording: boolean;
  isOrbSpeaking: boolean;
  sessionStartedAt: Date;
}
```

---

## Database Schema

### Table: guided_prompts (seed data)

```sql
CREATE TABLE guided_prompts (
  id TEXT PRIMARY KEY,
  category TEXT NOT NULL,
  icon TEXT,
  title TEXT NOT NULL,
  description TEXT,
  duration_minutes INTEGER,
  phase TEXT NOT NULL CHECK (phase IN ('learning', 'accountability', 'both')),
  questions JSONB NOT NULL, -- Array of PromptQuestion
  sort_order INTEGER,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Seed some default prompts
INSERT INTO guided_prompts (id, category, icon, title, description, duration_minutes, phase, questions, sort_order) VALUES
('childhood', 'background', '💒', 'Your Childhood', 'Reflect on where you came from and how it shaped you.', 3, 'learning', '[...]'::jsonb, 1),
('work-career', 'life', '💼', 'Work & Career', 'Explore your relationship with work and where you want to go.', 4, 'both', '[...]'::jsonb, 2),
-- ... more prompts
```

### Table: completed_prompts

```sql
CREATE TABLE completed_prompts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id),
  prompt_id TEXT NOT NULL REFERENCES guided_prompts(id),
  entry_id UUID REFERENCES diary_entries(id),
  completed_at TIMESTAMPTZ DEFAULT now(),

  UNIQUE(user_id, prompt_id, completed_at::date) -- Can redo prompt on different days
);

CREATE INDEX idx_completed_prompts_user ON completed_prompts(user_id);
```

### Add to diary_entries

```sql
ALTER TABLE diary_entries
ADD COLUMN prompt_id TEXT REFERENCES guided_prompts(id),
ADD COLUMN is_guided BOOLEAN DEFAULT false;
```

---

## Components

### PromptSelectionScreen.tsx

```typescript
// app/prompt-selection.tsx

export default function PromptSelectionScreen() {
  const [prompts, setPrompts] = useState<GuidedPrompt[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadPromptOptions();
  }, []);

  const loadPromptOptions = async () => {
    const options = await getPromptOptions(userId);
    setPrompts(options);
    setLoading(false);
  };

  const selectPrompt = (prompt: GuidedPrompt) => {
    router.push({
      pathname: '/guided-record',
      params: { promptId: prompt.id }
    });
  };

  const startFreeFlow = () => {
    router.push('/record');
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>What's on your mind?</Text>

      <Text style={styles.sectionTitle}>💭 SUGGESTED TOPICS</Text>

      {prompts.map(prompt => (
        <PromptCard
          key={prompt.id}
          prompt={prompt}
          onPress={() => selectPrompt(prompt)}
        />
      ))}

      <Pressable style={styles.freeFlowButton} onPress={startFreeFlow}>
        <Text style={styles.freeFlowIcon}>🎙️</Text>
        <Text style={styles.freeFlowTitle}>Free Flow</Text>
        <Text style={styles.freeFlowDesc}>
          Just talk about whatever's on your mind. No guidance.
        </Text>
      </Pressable>
    </View>
  );
}
```

### PromptCard.tsx

```typescript
// components/PromptCard.tsx

interface PromptCardProps {
  prompt: GuidedPrompt;
  onPress: () => void;
}

export function PromptCard({ prompt, onPress }: PromptCardProps) {
  return (
    <Pressable style={styles.card} onPress={onPress}>
      <Text style={styles.icon}>{prompt.icon}</Text>
      <View style={styles.content}>
        <Text style={styles.title}>{prompt.title}</Text>
        <Text style={styles.description}>{prompt.description}</Text>
      </View>
      <Text style={styles.duration}>{prompt.duration_minutes} min</Text>
    </Pressable>
  );
}
```

### GuidedRecordScreen.tsx

```typescript
// app/guided-record.tsx

export default function GuidedRecordScreen() {
  const { promptId } = useLocalSearchParams();
  const [prompt, setPrompt] = useState<GuidedPrompt | null>(null);
  const [state, setState] = useState<GuidedSessionState>({
    promptId,
    currentQuestionIndex: 0,
    responses: [],
    isRecording: false,
    isOrbSpeaking: false,
    sessionStartedAt: new Date()
  });

  const currentQuestion = prompt?.questions[state.currentQuestionIndex];
  const isLastQuestion = state.currentQuestionIndex === (prompt?.questions.length || 0) - 1;

  useEffect(() => {
    loadPrompt();
  }, [promptId]);

  useEffect(() => {
    if (prompt && !state.isRecording) {
      speakQuestion();
    }
  }, [state.currentQuestionIndex, prompt]);

  const speakQuestion = async () => {
    setState(s => ({ ...s, isOrbSpeaking: true }));
    await TextToSpeech.speak(currentQuestion.question);
    setState(s => ({ ...s, isOrbSpeaking: false }));
    startRecording();
  };

  const startRecording = async () => {
    setState(s => ({ ...s, isRecording: true }));
    await AudioRecorder.start();
  };

  const nextQuestion = async () => {
    // Stop recording
    const audioUri = await AudioRecorder.stop();

    // Save response
    setState(s => ({
      ...s,
      isRecording: false,
      responses: [...s.responses, {
        questionIndex: s.currentQuestionIndex,
        audioUri,
        duration: /* calculate */
      }]
    }));

    if (isLastQuestion) {
      finishSession();
    } else {
      setState(s => ({ ...s, currentQuestionIndex: s.currentQuestionIndex + 1 }));
    }
  };

  const finishSession = async () => {
    // Combine all audio responses
    // Transcribe
    // Process as single entry
    // Navigate to takeaway validation
    router.push({
      pathname: '/takeaway-validation',
      params: { /* entry data */ }
    });
  };

  return (
    <View style={styles.container}>
      <Header
        title={prompt?.title}
        progress={`${state.currentQuestionIndex + 1} of ${prompt?.questions.length}`}
      />

      <OrbVisualizer speaking={state.isOrbSpeaking} />

      <Text style={styles.question}>
        "{currentQuestion?.question}"
      </Text>

      {state.isRecording && (
        <RecordingIndicator duration={/* timer */} />
      )}

      <View style={styles.controls}>
        {state.isRecording ? (
          <>
            <Button title="Pause" onPress={pauseRecording} />
            <Button title={isLastQuestion ? "Finish" : "Next Question →"} onPress={nextQuestion} />
          </>
        ) : (
          <Text>Listening in 3s...</Text>
        )}
      </View>
    </View>
  );
}
```

---

## Files to Create

| Action | File | Purpose |
|--------|------|---------|
| CREATE | `supabase/migrations/20260120_guided_prompts.sql` | Tables + seed data |
| CREATE | `supabase/functions/get-prompt-options/index.ts` | AI-selected relevant prompts |
| CREATE | `app/prompt-selection.tsx` | Prompt selection screen |
| CREATE | `app/guided-record.tsx` | Guided recording session |
| CREATE | `components/PromptCard.tsx` | Prompt option card |
| CREATE | `components/GuidedSessionHeader.tsx` | Progress header |
| CREATE | `lib/prompts.ts` | Prompt definitions + helpers |
| CREATE | `hooks/useGuidedSession.ts` | Session state management |
| MODIFY | `app/record.tsx` | Redirect to prompt-selection first |
| MODIFY | `components/RecordButton.tsx` | Navigate to prompt-selection |

---

## Implementation Phases

### Phase 1: Basic Guided Prompts

1. ✅ Prompt selection screen with hardcoded prompts
2. ✅ Guided recording flow (question → record → next)
3. ✅ Combine responses into single entry
4. ✅ Free flow fallback option

### Phase 2: AI Enhancement

1. ⏳ AI-selected prompt options based on user context
2. ⏳ Dynamic follow-up questions based on responses
3. ⏳ Track completed prompts, don't repeat

### Phase 3: Personalization

1. ⏳ Custom user-created prompts
2. ⏳ Prompt suggestions based on mood/patterns
3. ⏳ Prompt streaks and gamification

---

## Edge Cases

| Scenario | Handling |
|----------|----------|
| User skips all questions | Save what they recorded, mark as incomplete |
| User stays silent | After 10s silence, prompt "Take your time, or tap Next" |
| User talks too long | Soft chime at max time, allow overflow |
| TTS fails | Show question as text, continue |
| User exits mid-session | Save progress, offer to resume |
| No prompts available | Show "Free Flow" as primary option |

---

## Success Metrics

| Metric | Target |
|--------|--------|
| Guided session completion rate | >70% |
| Avg response length (guided vs free) | +30% longer |
| Prompt selection rate | >40% choose guided |
| Learning phase engagement | +25% entries |

---

## Future Enhancements

1. **Voice-based prompt selection** — "What do you want to talk about?"
2. **Mood-based suggestions** — Detect mood, suggest appropriate prompts
3. **Conversation mode** — More dynamic back-and-forth
4. **Themed prompt packs** — "Anxiety toolkit", "Relationship deep dive"
5. **Community prompts** — User-submitted prompt ideas
