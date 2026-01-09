# AI-Generated Diary Entry Titles - Implementation Plan

## Executive Summary
Add AI-generated titles to diary entries using OpenAI's API via Supabase Edge Functions. Titles will be generated from transcription text and stored in the database when users save entries.

---

## Current State Analysis

### Database Schema (`diary_entries` table)
```typescript
{
  id: string
  user_id: string | null
  transcription: string | null
  category: string | null
  audio_path: string | null
  duration_ms: number | null
  created_at: string | null
}
```
**Missing**: `title` column for AI-generated summaries

### Current Save Flow (`app/record.tsx`)
```
1. User records audio
2. uploadAndTranscribe() → Edge function `/functions/v1/transcribe-audio`
3. Returns transcription text
4. User edits text (optional)
5. saveEntry() → Direct INSERT to diary_entries table
```

### Edge Function Status
- **Location**: Not found in repository (likely managed via Supabase Dashboard)
- **Current functionality**: Accepts audio file, returns transcription only
- **Access**: Via `${SUPABASE_URL}/functions/v1/transcribe-audio`

### AI Integration
- **Current**: None detected
- **Available keys**: Supabase URL + Anon Key (no OpenAI key in .env)

---

## Implementation Plan

### Phase 1: Database Schema Migration

**Add title column to diary_entries table:**

```sql
-- Migration: add_title_to_diary_entries.sql
ALTER TABLE diary_entries
ADD COLUMN title TEXT;

-- Optional: Add index for faster title searches
CREATE INDEX idx_diary_entries_title ON diary_entries(title);
```

**Update TypeScript types:**
```typescript
// types/database.ts
diary_entries: {
  Row: {
    // ... existing fields
    title: string | null  // ADD THIS
  }
  Insert: {
    // ... existing fields
    title?: string | null  // ADD THIS
  }
  Update: {
    // ... existing fields
    title?: string | null  // ADD THIS
  }
}
```

**Migration Strategy:**
- Non-breaking change (nullable column)
- Existing entries will have `title: null`
- Future feature: Batch generate titles for existing entries

---

### Phase 2: Create New Edge Function for Title Generation

**Why separate function?**
- Single responsibility principle
- Transcription and title generation are distinct operations
- Easier to test and maintain
- Can be called independently if needed

**New Edge Function: `generate-entry-title`**

**Location:** `supabase/functions/generate-entry-title/index.ts`

```typescript
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { transcription } = await req.json()

    if (!transcription) {
      throw new Error('Transcription text is required')
    }

    // Get OpenAI API key from environment
    const openaiApiKey = Deno.env.get('OPENAI_API_KEY')
    if (!openaiApiKey) {
      throw new Error('OpenAI API key not configured')
    }

    // Call OpenAI API for title generation
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openaiApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo', // Fast and cost-effective
        messages: [
          {
            role: 'system',
            content: 'You are a helpful assistant that creates concise, meaningful titles for diary entries. Keep titles under 8 words and capture the main theme or emotion.'
          },
          {
            role: 'user',
            content: `Create a title for this diary entry:\n\n${transcription}`
          }
        ],
        max_tokens: 20,
        temperature: 0.7,
      }),
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.error?.message || 'OpenAI API error')
    }

    const title = data.choices[0]?.message?.content?.trim() || 'Untitled Entry'

    return new Response(
      JSON.stringify({ success: true, title }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('Error generating title:', error)
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    )
  }
})
```

**Deployment Commands:**
```bash
# Set OpenAI API key as secret
supabase secrets set OPENAI_API_KEY=sk-...

# Deploy the function
supabase functions deploy generate-entry-title

# Test locally
supabase functions serve generate-entry-title --env-file ./supabase/.env.local
```

---

### Phase 3: Frontend Integration

**Modify `app/record.tsx` - saveEntry() function:**

```typescript
const saveEntry = async () => {
  const textToSave = editableText.trim();
  if (!textToSave) {
    Alert.alert('Nothing to save', 'Please record or type something first.');
    return;
  }

  const { data: { session } } = await supabase.auth.getSession();
  if (!session) {
    Alert.alert('Error', 'Not authenticated');
    return;
  }

  setIsSaving(true);
  try {
    // STEP 1: Generate AI title
    const titleResponse = await fetch(
      `${SUPABASE_URL}/functions/v1/generate-entry-title`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ transcription: textToSave }),
      }
    );

    const titleData = await titleResponse.json();
    const aiTitle = titleData.success ? titleData.title : 'Untitled Entry';

    // STEP 2: Save entry with title
    const { error } = await supabase.from('diary_entries').insert({
      user_id: session.user.id,
      transcription: textToSave,
      category: selectedCategory,
      title: aiTitle, // ADD THIS
    });

    if (error) throw error;

    // Show success animation
    setIsSaving(false);
    setShowSuccess(true);
  } catch (error: any) {
    console.log('❌ Save error:', error);
    Alert.alert('Error', error.message || 'Failed to save entry');
    setIsSaving(false);
  }
};
```

**User Experience:**
- No UI changes needed initially
- Title generation happens in background during save
- If title generation fails, fallback to "Untitled Entry"
- Save still succeeds even if title generation fails

---

## Alternative Approach: Combined Edge Function

**Option B: Extend existing `transcribe-audio` function**

**Pros:**
- Single edge function call
- Slightly faster (one network request instead of two)

**Cons:**
- Violates single responsibility principle
- Harder to maintain
- Couples transcription and title generation

**Recommendation:** Use separate function (Phase 2 approach) for better architecture

---

## Cost Analysis

### OpenAI API Costs (GPT-3.5-turbo)
- Input: ~$0.0015 per 1K tokens
- Output: ~$0.002 per 1K tokens
- Average diary entry: 200 words ≈ 300 tokens
- Cost per title generation: **~$0.001** (less than 1 cent)
- 1000 entries per month: **~$1.00**

### Supabase Edge Function Costs
- Free tier: 500K invocations/month
- Beyond free tier: $2 per 1M invocations
- **Negligible cost for typical usage**

---

## Testing Strategy

### Unit Tests
```bash
# Test title generation edge function
curl -X POST \
  http://localhost:54321/functions/v1/generate-entry-title \
  -H "Content-Type: application/json" \
  -d '{"transcription": "Had a great day at work today. My project finally got approved!"}'

# Expected response:
# {"success": true, "title": "Project Approval Success"}
```

### Integration Tests
1. Record audio → Verify transcription
2. Edit transcription → Save entry
3. Verify database has both `transcription` AND `title`
4. Test error handling (empty transcription, API failure)

### Edge Cases
- Very long transcriptions (>2000 words)
- Very short transcriptions (<10 words)
- OpenAI API timeout/failure
- Missing API key

---

## Rollout Strategy

### Phase 1: Infrastructure (Week 1)
- [ ] Run database migration (add `title` column)
- [ ] Update TypeScript types
- [ ] Set up OpenAI API key in Supabase secrets
- [ ] Create and deploy `generate-entry-title` edge function

### Phase 2: Frontend Integration (Week 1)
- [ ] Modify `saveEntry()` to call title generation
- [ ] Add error handling and fallbacks
- [ ] Test on development environment

### Phase 3: Testing & Deployment (Week 2)
- [ ] Test with various diary entry lengths
- [ ] Monitor OpenAI API costs
- [ ] Deploy to production
- [ ] Monitor error rates

### Phase 4: Future Enhancements (Optional)
- [ ] Display title in diary list view
- [ ] Allow manual title editing
- [ ] Batch generate titles for existing entries
- [ ] Add title search functionality

---

## Risk Mitigation

### Technical Risks
| Risk | Mitigation |
|------|-----------|
| OpenAI API failure | Fallback to "Untitled Entry", entry still saves |
| API cost overrun | Monitor usage, implement rate limiting |
| Slow title generation | Async operation, doesn't block save UI |
| Database migration failure | Nullable column = non-breaking change |

### Rollback Plan
1. Edge function can be disabled without breaking saves
2. Frontend code falls back gracefully if title is null
3. Database column can be dropped if needed (data loss only for titles)

---

## Environment Setup Checklist

### Required Environment Variables
```bash
# .env (already exists)
EXPO_PUBLIC_SUPABASE_URL=https://...
EXPO_PUBLIC_SUPABASE_ANON_KEY=...

# Supabase Secrets (via CLI)
OPENAI_API_KEY=sk-...
```

### Supabase CLI Commands
```bash
# Initialize Supabase project (if not already done)
supabase init

# Create new edge function
supabase functions new generate-entry-title

# Set secrets
supabase secrets set OPENAI_API_KEY=sk-...

# Deploy function
supabase functions deploy generate-entry-title

# View logs
supabase functions logs generate-entry-title
```

---

## Success Metrics

### Functional Metrics
- Title generation success rate: >95%
- Average generation time: <2 seconds
- Fallback usage rate: <5%

### User Experience Metrics
- Save completion time: <3 seconds total
- User satisfaction with AI titles: >80% (future survey)

### Cost Metrics
- Monthly OpenAI API cost: <$5 for 1000 active users
- Edge function invocations: Within free tier

---

## Next Steps for Implementation

1. **Review this plan** - Confirm approach before proceeding
2. **Obtain OpenAI API key** - Sign up at platform.openai.com
3. **Database migration** - Run ALTER TABLE command
4. **Create edge function** - Implement title generation
5. **Frontend integration** - Modify saveEntry()
6. **Testing** - Validate end-to-end flow
7. **Deploy** - Push to production

---

## References

- [Supabase Edge Functions Documentation](https://supabase.com/docs/guides/functions)
- [OpenAI Integration Guide](https://supabase.com/docs/guides/ai/examples/openai)
- [OpenAI Chat Completions API](https://platform.openai.com/docs/guides/chat)
- [Supabase AI Inference](https://supabase.com/blog/ai-inference-now-available-in-supabase-edge-functions)

---

## Questions for Review

1. **Confirm AI Service:** OpenAI GPT-3.5-turbo acceptable? (Could use GPT-4 for better quality but 10x cost)
2. **Title Length:** 8 words max appropriate? Or prefer shorter/longer?
3. **User Control:** Should users be able to edit AI-generated titles before save?
4. **Existing Entries:** Priority to backfill titles for existing entries?
5. **Budget:** $5/month OpenAI API cost acceptable for MVP?

---

**Plan Status:** Ready for Review
**Estimated Implementation Time:** 1-2 weeks (including testing)
**Complexity:** Moderate
**Breaking Changes:** None
