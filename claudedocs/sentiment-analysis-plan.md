# Sentiment Analysis Implementation Plan for Voice Diary App

## Executive Summary

Add sentiment analysis to the iDareYou voice diary app using GPT-4o Audio API to analyze sentiment directly from audio recordings. The sentiment data will capture emotional nuances from voice tone, pace, and inflection that text-only analysis would miss.

---

## Current State Analysis

### Existing Architecture
```
Recording Flow:
Record Screen → Stop Recording → uploadAndTranscribe()
                                      ↓
                              Edge Function: transcribe-audio (dashboard)
                                      ↓
                              Supabase Storage + OpenAI Whisper
                                      ↓
                              Returns transcription
                                      ↓
                              User edits → saveEntry()
                                      ↓
                              Edge Function: generate-entry-title
                                      ↓
                              Database: diary_entries
```

### Current Database Schema (`diary_entries`)
```typescript
{
  id: string
  user_id: string | null
  audio_path: string | null      // Path to audio in Supabase Storage
  transcription: string | null
  duration_ms: number | null
  category: string | null
  title: string | null
  created_at: string | null
}
```

---

## GPT-4o Audio API Analysis

### Why Audio-Based Sentiment > Text-Based

Traditional text-based sentiment analysis loses crucial phonetic features:
- **Tone**: "I'm fine" can be sincere or sarcastic depending on voice
- **Emphasis**: Which words are stressed changes meaning
- **Emotion**: Excitement vs. anxiety have similar text but different vocal patterns
- **Authenticity**: Voice reveals genuine emotion that edited text may mask

### GPT-4o Audio Capabilities

GPT-4o Audio can analyze:
- Vocal pitch variations correlated with emotional states
- Speech rate changes indicating excitement, anxiety, or calmness
- Volume modulation patterns revealing emphasis and intensity
- Pause patterns and hesitations suggesting uncertainty
- Prosodic features capturing overall emotional trajectory

### API Details

**Model**: `gpt-4o-audio-preview` or `gpt-4o-mini-audio-preview`

**Supported Formats**: WAV, MP3 (need to convert M4A from recordings)

---

## Implementation Plan

### Phase 1: Database Schema Changes

```sql
-- Migration: add_sentiment_to_diary_entries.sql
ALTER TABLE diary_entries
ADD COLUMN sentiment_score DECIMAL(3,2),        -- Range: -1.00 to 1.00
ADD COLUMN sentiment_label TEXT,                 -- 'positive', 'negative', 'neutral', 'mixed'
ADD COLUMN sentiment_emotions JSONB,             -- Array of detected emotions with confidence
ADD COLUMN sentiment_analysis_method TEXT,       -- 'audio' or 'text' for tracking
ADD COLUMN sentiment_analyzed_at TIMESTAMPTZ;    -- When analysis was performed

-- Index for filtering by sentiment
CREATE INDEX idx_diary_entries_sentiment ON diary_entries(sentiment_label);
CREATE INDEX idx_diary_entries_sentiment_score ON diary_entries(sentiment_score);
```

### Phase 2: New Edge Function - `analyze-sentiment`

Location: `supabase/functions/analyze-sentiment/index.ts`

**Key Features:**
- Accepts audio file OR transcription text
- Tries audio-based analysis first (GPT-4o Audio)
- Falls back to text analysis (GPT-4o-mini) if audio unavailable
- Returns structured sentiment data
- Graceful error handling (returns neutral on failure)

**Sentiment Data Structure:**
```typescript
interface SentimentData {
  score: number;          // -1.0 to 1.0
  label: 'positive' | 'negative' | 'neutral' | 'mixed';
  emotions: Array<{
    emotion: string;      // 'joy', 'sadness', 'anxiety', 'excitement', etc.
    confidence: number;   // 0.0 to 1.0
  }>;
  method: 'audio' | 'text';
  voiceAttributes?: {     // Only with audio analysis
    pace: 'slow' | 'normal' | 'fast';
    energy: 'low' | 'medium' | 'high';
    stability: 'steady' | 'variable';
  };
}
```

### Phase 3: Audio Format Handling

**Challenge**: App records M4A, GPT-4o Audio supports WAV/MP3

**Options:**

| Option | Approach | Complexity |
|--------|----------|------------|
| A (Recommended) | Start with text-only analysis | Low |
| B | Change recording to WAV format | Medium |
| C | Server-side FFmpeg conversion | High |

**Recommendation**: Start with Option A, add Option B later for full audio sentiment.

### Phase 4: Frontend Integration

Update `app/record.tsx` `saveEntry()` function:

```typescript
const saveEntry = async () => {
  // ... validation ...

  // Run title and sentiment analysis in PARALLEL
  const [title, sentimentData] = await Promise.all([
    generateTitle(textToSave, session.access_token),
    analyzeSentiment(textToSave, session.access_token)  // NEW
  ]);

  // Save with sentiment data
  await supabase.from('diary_entries').insert({
    // ... existing fields ...
    sentiment_score: sentimentData.sentiment?.score,
    sentiment_label: sentimentData.sentiment?.label,
    sentiment_emotions: sentimentData.sentiment?.emotions,
    sentiment_analysis_method: sentimentData.method,
    sentiment_analyzed_at: new Date().toISOString(),
  });
};
```

---

## Data Flow Diagram

```
┌─────────────────────────────────────────────────────────┐
│  User taps Save                                          │
└─────────────────────────────────────────────────────────┘
                          │
          ┌───────────────┴───────────────┐
          ▼                               ▼
┌──────────────────────┐    ┌──────────────────────────────┐
│ generate-entry-title │    │ analyze-sentiment (NEW)       │
│ (existing)           │    │                               │
│ GPT-3.5-turbo        │    │ Text mode: GPT-4o-mini        │
│ Returns: title       │    │ Audio mode: GPT-4o-audio      │
└──────────────────────┘    │ Returns: score, label,        │
          │                 │          emotions, method     │
          │                 └──────────────────────────────┘
          └───────────────┬───────────────┘
                          ▼
┌─────────────────────────────────────────────────────────┐
│  INSERT into diary_entries                               │
│  ├── transcription, title                                │
│  ├── sentiment_score, sentiment_label                    │
│  ├── sentiment_emotions (JSONB)                          │
│  └── sentiment_analysis_method                           │
└─────────────────────────────────────────────────────────┘
```

---

## Cost Analysis

### Per-Entry Costs

| Method | Model | Cost per Entry |
|--------|-------|----------------|
| Audio (2 min) | gpt-4o-audio-preview | ~$0.12 |
| Text (200 words) | gpt-4o-mini | ~$0.0005 |

### Monthly Projections (1,000 entries)

| Approach | Monthly Cost |
|----------|-------------|
| Audio only | $120 |
| Text only | $0.50 |
| Hybrid (30% audio) | $36 |

### Alternative: AssemblyAI
- Sentiment analysis: $0.02/hour
- 1,000 entries @ 2 min each: ~$0.67/month
- Includes transcription replacement

---

## Recommended Approach: Hybrid

1. **MVP (Week 1)**: Text-only sentiment for all entries
2. **Phase 2 (Week 2)**: Add audio format support
3. **Phase 3 (Week 3)**: UI for displaying sentiment
4. **Future**: Audio analysis for premium/flagged entries

---

## Files to Modify/Create

| File | Action | Description |
|------|--------|-------------|
| `supabase/migrations/YYYYMMDD_add_sentiment.sql` | CREATE | Add sentiment columns |
| `supabase/functions/analyze-sentiment/index.ts` | CREATE | New edge function |
| `types/database.ts` | MODIFY | Add sentiment types |
| `app/record.tsx` | MODIFY | Call sentiment analysis on save |

---

## Risk Mitigation

| Risk | Mitigation |
|------|------------|
| High API costs | Start text-only, add audio for premium |
| Audio format issues | Start with text fallback |
| Analysis failures | Graceful fallback to neutral, non-blocking save |
| Slow analysis | Run parallel with title generation |

---

## Success Metrics

- Sentiment analysis success rate: >95%
- Average analysis time: <3 seconds
- Save completion time: <5 seconds total
- Cost per entry: <$0.01 (text) or <$0.15 (audio)

---

## Implementation Checklist

- [ ] Run database migration (add sentiment columns)
- [ ] Create `analyze-sentiment` edge function
- [ ] Deploy edge function to Supabase
- [ ] Update `types/database.ts` with sentiment fields
- [ ] Modify `app/record.tsx` to call sentiment analysis
- [ ] Test end-to-end flow
- [ ] (Optional) Add WAV recording support for audio sentiment
- [ ] (Optional) Add sentiment display in UI

---

## Questions Before Implementation

1. **Budget**: What's the acceptable monthly API cost?
2. **MVP Scope**: Start with text-only or include audio from day 1?
3. **UI**: Show sentiment on entry cards? Mood trends view?
4. **Privacy**: Store raw emotions or just score/label?
