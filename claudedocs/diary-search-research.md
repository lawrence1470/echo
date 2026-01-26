# Voice Diary Semantic Search: Research & Recommendations

## Executive Summary

For Echo's voice diary search feature, I recommend a **Hybrid Search with Emotion Metadata Filtering** approach. This combines PostgreSQL full-text search with pgvector semantic search using Reciprocal Ranked Fusion (RRF), enhanced with pre-computed emotion filters from your existing `sentiment_emotions` field.

**Recommended Stack:**
- **Embedding Model**: OpenAI `text-embedding-3-small` (1536 dims, reduced to 512)
- **Search Strategy**: Hybrid (full-text + semantic) with RRF fusion
- **Emotion Handling**: Pre-filter by `sentiment_emotions` JSON + semantic matching
- **Index**: HNSW for sub-10ms vector queries

---

## Approach Comparison Matrix

| Approach | Implementation | Search Quality | Cost/Month* | Latency | Best For |
|----------|---------------|----------------|-------------|---------|----------|
| **Full-Text (ts_vector)** | Low | Medium | ~$0 | 5-20ms | Exact keyword matches |
| **Semantic (pgvector)** | Medium | High | ~$5-15 | 5-15ms | Meaning-based queries |
| **Hybrid Search** | Medium-High | Very High | ~$5-15 | 15-40ms | Natural language queries |
| **LLM Reranking** | High | Excellent | ~$50-200 | 200-2000ms | Premium/complex queries |

*Estimated for 1000 entries, 100 searches/day

---

## Detailed Analysis

### 1. PostgreSQL Full-Text Search (ts_vector/ts_query)

**How It Works:**
- Converts text to normalized tokens (tsvector)
- Matches against parsed queries (tsquery)
- Uses GIN index for fast lookups

**Implementation for Echo:**
```sql
-- Add full-text search column
ALTER TABLE diary_entries
ADD COLUMN fts tsvector
GENERATED ALWAYS AS (
  setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
  setweight(to_tsvector('english', coalesce(transcription, '')), 'B')
) STORED;

-- Create GIN index
CREATE INDEX idx_diary_entries_fts ON diary_entries USING gin(fts);

-- Search function
CREATE OR REPLACE FUNCTION search_entries_fulltext(
  search_query text,
  user_id_input uuid
)
RETURNS SETOF diary_entries
LANGUAGE sql STABLE
AS $$
  SELECT *
  FROM diary_entries
  WHERE user_id = user_id_input
    AND fts @@ websearch_to_tsquery('english', search_query)
  ORDER BY ts_rank_cd(fts, websearch_to_tsquery('english', search_query)) DESC
  LIMIT 20;
$$;
```

**Pros:**
- Zero additional cost (built into PostgreSQL)
- Very fast (5-20ms with GIN index)
- No external API dependencies
- Great for exact phrase/keyword matching

**Cons:**
- Cannot understand semantic meaning ("sad" won't match "heartbroken")
- Struggles with natural language queries
- No understanding of emotional context
- Poor for queries like "when I was feeling down about work"

**Verdict:** Good baseline, but insufficient alone for natural language diary search.

---

### 2. Semantic Search with pgvector

**How It Works:**
- Generate vector embeddings for each entry
- Store in pgvector column
- Query by embedding similarity (cosine distance)

**Implementation for Echo:**
```sql
-- Enable pgvector
CREATE EXTENSION IF NOT EXISTS vector;

-- Add embedding column (512 dims for efficiency)
ALTER TABLE diary_entries
ADD COLUMN embedding vector(512);

-- Create HNSW index
CREATE INDEX idx_diary_entries_embedding
ON diary_entries
USING hnsw (embedding vector_cosine_ops)
WITH (m = 16, ef_construction = 64);

-- Semantic search function
CREATE OR REPLACE FUNCTION match_entries_semantic(
  query_embedding vector(512),
  user_id_input uuid,
  match_threshold float DEFAULT 0.7,
  match_count int DEFAULT 10
)
RETURNS TABLE (
  id uuid,
  title text,
  transcription text,
  sentiment_label text,
  created_at timestamptz,
  similarity float
)
LANGUAGE sql STABLE
AS $$
  SELECT
    id, title, transcription, sentiment_label, created_at,
    1 - (embedding <=> query_embedding) as similarity
  FROM diary_entries
  WHERE user_id = user_id_input
    AND embedding <=> query_embedding < 1 - match_threshold
  ORDER BY embedding <=> query_embedding ASC
  LIMIT match_count;
$$;
```

**Edge Function for Embedding Generation:**
```typescript
// supabase/functions/generate-embedding/index.ts
import { createClient } from 'npm:@supabase/supabase-js@2'
import OpenAI from 'npm:openai'

const openai = new OpenAI({ apiKey: Deno.env.get('OPENAI_API_KEY') })

Deno.serve(async (req) => {
  const { text, entryId } = await req.json()

  const response = await openai.embeddings.create({
    model: 'text-embedding-3-small',
    input: text,
    dimensions: 512, // Reduced for efficiency
  })

  const [{ embedding }] = response.data

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  )

  if (entryId) {
    await supabase
      .from('diary_entries')
      .update({ embedding })
      .eq('id', entryId)
  }

  return new Response(JSON.stringify({ embedding }), {
    headers: { 'Content-Type': 'application/json' }
  })
})
```

**Pros:**
- Understands semantic meaning ("sad" matches "heartbroken", "feeling down")
- Excellent for natural language queries
- Sub-10ms query latency with HNSW index
- Works well with emotional content

**Cons:**
- Requires embedding generation on entry creation (~100ms latency)
- Embedding API costs (~$0.00002/1K tokens)
- Misses exact keyword matches sometimes
- Requires index tuning for optimal recall

**Verdict:** Essential for natural language diary search. Should be combined with full-text.

---

### 3. Hybrid Search (Recommended)

**How It Works:**
- Run both full-text and semantic search in parallel
- Combine results using Reciprocal Ranked Fusion (RRF)
- Weight results based on query characteristics

**Implementation for Echo:**
```sql
-- Hybrid search with RRF fusion
CREATE OR REPLACE FUNCTION hybrid_search_entries(
  query_text text,
  query_embedding vector(512),
  user_id_input uuid,
  match_count int DEFAULT 10,
  full_text_weight float DEFAULT 1.0,
  semantic_weight float DEFAULT 1.0,
  rrf_k int DEFAULT 50
)
RETURNS TABLE (
  id uuid,
  title text,
  transcription text,
  sentiment_label text,
  sentiment_emotions jsonb,
  created_at timestamptz,
  combined_score float
)
LANGUAGE sql STABLE
AS $$
  WITH full_text AS (
    SELECT
      id,
      ROW_NUMBER() OVER (
        ORDER BY ts_rank_cd(fts, websearch_to_tsquery('english', query_text)) DESC
      ) as rank_ix
    FROM diary_entries
    WHERE user_id = user_id_input
      AND fts @@ websearch_to_tsquery('english', query_text)
    LIMIT match_count * 2
  ),
  semantic AS (
    SELECT
      id,
      ROW_NUMBER() OVER (ORDER BY embedding <=> query_embedding) as rank_ix
    FROM diary_entries
    WHERE user_id = user_id_input
    ORDER BY embedding <=> query_embedding
    LIMIT match_count * 2
  )
  SELECT
    d.id,
    d.title,
    d.transcription,
    d.sentiment_label,
    d.sentiment_emotions,
    d.created_at,
    (
      COALESCE(full_text_weight / (rrf_k + ft.rank_ix), 0.0) +
      COALESCE(semantic_weight / (rrf_k + s.rank_ix), 0.0)
    ) as combined_score
  FROM full_text ft
  FULL OUTER JOIN semantic s ON ft.id = s.id
  JOIN diary_entries d ON COALESCE(ft.id, s.id) = d.id
  ORDER BY combined_score DESC
  LIMIT match_count;
$$;
```

**Edge Function for Hybrid Search:**
```typescript
// supabase/functions/search-entries/index.ts
import { createClient } from 'npm:@supabase/supabase-js@2'
import OpenAI from 'npm:openai'

const openai = new OpenAI({ apiKey: Deno.env.get('OPENAI_API_KEY') })

interface SearchRequest {
  query: string
  userId: string
  limit?: number
  emotionFilter?: string[] // e.g., ['sad', 'anxious']
}

Deno.serve(async (req) => {
  const { query, userId, limit = 10, emotionFilter }: SearchRequest = await req.json()

  // Generate query embedding
  const embeddingResponse = await openai.embeddings.create({
    model: 'text-embedding-3-small',
    input: query,
    dimensions: 512,
  })
  const [{ embedding }] = embeddingResponse.data

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  )

  // Execute hybrid search
  let results = await supabase.rpc('hybrid_search_entries', {
    query_text: query,
    query_embedding: embedding,
    user_id_input: userId,
    match_count: limit,
    full_text_weight: 1.0,
    semantic_weight: 1.5, // Slightly favor semantic for diary content
  })

  // Apply emotion filter if provided
  if (emotionFilter && emotionFilter.length > 0) {
    results.data = results.data?.filter(entry => {
      const emotions = entry.sentiment_emotions || []
      return emotionFilter.some(e =>
        emotions.some((emotion: any) =>
          emotion.emotion?.toLowerCase().includes(e.toLowerCase())
        )
      )
    })
  }

  return new Response(JSON.stringify(results.data), {
    headers: { 'Content-Type': 'application/json' }
  })
})
```

**Pros:**
- Best of both worlds: keyword precision + semantic understanding
- Handles diverse query types effectively
- RRF fusion is well-proven for combining rankings
- Natural language queries work excellently

**Cons:**
- Slightly higher latency (15-40ms vs 5-15ms)
- More complex implementation
- Two searches per query

**Verdict:** Best balance of quality and cost for Echo's use case.

---

### 4. LLM-Powered Search (Reranking)

**How It Works:**
1. Initial retrieval via hybrid search (get top 20-50 candidates)
2. Send candidates + query to LLM for reranking
3. LLM scores/orders results by relevance

**Implementation Approach:**
```typescript
// Two-stage: Hybrid retrieval + LLM reranking
async function searchWithReranking(
  query: string,
  userId: string,
  limit: number = 5
) {
  // Stage 1: Hybrid retrieval (get more candidates)
  const candidates = await hybridSearch(query, userId, 20)

  // Stage 2: LLM reranking
  const reranked = await rerankWithLLM(query, candidates, limit)

  return reranked
}

async function rerankWithLLM(
  query: string,
  candidates: DiaryEntry[],
  topK: number
): Promise<DiaryEntry[]> {
  const candidatesSummary = candidates.map((c, i) =>
    `[${i}] ${c.title}: ${c.transcription.slice(0, 200)}...`
  ).join('\n')

  const response = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [{
      role: 'system',
      content: `You are a search relevance judge for a personal diary app.
Given a user's search query and diary entry candidates, rank them by relevance.
Consider emotional context, temporal references, and semantic meaning.
Return only the indices of the top ${topK} most relevant entries, comma-separated.`
    }, {
      role: 'user',
      content: `Query: "${query}"\n\nCandidates:\n${candidatesSummary}`
    }],
    temperature: 0,
    max_tokens: 50,
  })

  const indices = response.choices[0].message.content
    ?.split(',')
    .map(s => parseInt(s.trim()))
    .filter(i => !isNaN(i) && i < candidates.length) || []

  return indices.map(i => candidates[i])
}
```

**Pros:**
- Highest quality results for complex queries
- Understands nuanced emotional context
- Can handle complex temporal references ("last month when...")
- Reduces hallucinations by 35% (Databricks research)

**Cons:**
- Significantly higher latency (200-2000ms added)
- Much higher cost (~$0.15-0.60/1M input tokens for GPT-4o-mini)
- Overkill for simple queries
- API dependency for every search

**Verdict:** Reserve for premium tier or complex queries only. Not recommended as default.

---

## Embedding Model Comparison

| Model | Dimensions | Cost/1M Tokens | MTEB Score | Best For |
|-------|------------|----------------|------------|----------|
| **text-embedding-3-small** | 512-1536 | $0.02 | 62.3% | Production (recommended) |
| text-embedding-3-large | 256-3072 | $0.13 | 64.6% | Highest accuracy needs |
| text-embedding-ada-002 | 1536 | $0.10 | 61.0% | Legacy systems |
| gte-small (Supabase built-in) | 384 | Free | ~60% | Zero-cost prototype |

**Recommendation: `text-embedding-3-small` at 512 dimensions**

Reasons:
1. **5x cheaper** than ada-002 with better performance
2. **Better emotional understanding**: Research shows it positions emotional words like "pressure", "worries", "fears" more accurately
3. **MIRACL score jumped 31.4% → 44%** (multi-language retrieval)
4. **512 dimensions** provides excellent quality with 3x storage savings vs 1536
5. Reduced dimensions via `dimensions` parameter maintains ~95% accuracy

---

## Emotion-Based Query Handling

### Strategy 1: Leverage Existing `sentiment_emotions` Field

Your schema already has `sentiment_emotions` (JSON array). Use it as a pre-filter:

```typescript
// Extract emotion intent from query
function extractEmotionIntent(query: string): string[] {
  const emotionKeywords = {
    sad: ['sad', 'depressed', 'down', 'unhappy', 'heartbroken', 'crying'],
    happy: ['happy', 'joyful', 'excited', 'great', 'wonderful', 'amazing'],
    anxious: ['anxious', 'worried', 'nervous', 'stressed', 'overwhelmed'],
    angry: ['angry', 'frustrated', 'mad', 'annoyed', 'furious'],
    // Add more mappings
  }

  const detected: string[] = []
  const queryLower = query.toLowerCase()

  for (const [emotion, keywords] of Object.entries(emotionKeywords)) {
    if (keywords.some(kw => queryLower.includes(kw))) {
      detected.push(emotion)
    }
  }

  return detected
}
```

### Strategy 2: Semantic + Emotion Boost

Modify the hybrid search to boost entries matching detected emotions:

```sql
-- Add emotion boost to hybrid search
CREATE OR REPLACE FUNCTION hybrid_search_with_emotion(
  query_text text,
  query_embedding vector(512),
  user_id_input uuid,
  emotion_filters text[] DEFAULT NULL,
  match_count int DEFAULT 10
)
RETURNS TABLE (
  id uuid,
  title text,
  transcription text,
  sentiment_label text,
  sentiment_emotions jsonb,
  created_at timestamptz,
  combined_score float
)
LANGUAGE plpgsql STABLE
AS $$
BEGIN
  RETURN QUERY
  WITH base_search AS (
    -- ... hybrid search logic ...
  )
  SELECT
    bs.*,
    CASE
      WHEN emotion_filters IS NOT NULL AND
           bs.sentiment_emotions ?| emotion_filters
      THEN bs.combined_score * 1.5  -- 50% boost for emotion match
      ELSE bs.combined_score
    END as final_score
  FROM base_search bs
  ORDER BY final_score DESC
  LIMIT match_count;
END;
$$;
```

### Strategy 3: Query Understanding Layer

Add a lightweight query parser in the Edge Function:

```typescript
interface ParsedQuery {
  searchText: string      // Core search text
  emotions: string[]      // Detected emotions
  timeframe?: {           // Temporal filters
    start?: Date
    end?: Date
    relative?: string     // "last week", "yesterday"
  }
}

function parseSearchQuery(query: string): ParsedQuery {
  const emotions = extractEmotionIntent(query)
  const timeframe = extractTimeframe(query)

  // Remove emotion/time words from search text
  let searchText = query
  // ... cleaning logic ...

  return { searchText, emotions, timeframe }
}
```

---

## Pagination & Result Ranking

### Offset-Based Pagination (Simple)

```typescript
// Edge function
const { data } = await supabase.rpc('hybrid_search_entries', {
  query_text: query,
  query_embedding: embedding,
  user_id_input: userId,
  match_count: limit,
  offset_count: page * limit,  // Add to function
})
```

### Cursor-Based Pagination (Better for Real-Time)

```sql
-- Add cursor support
CREATE OR REPLACE FUNCTION hybrid_search_cursor(
  -- ... params ...
  cursor_score float DEFAULT NULL,
  cursor_id uuid DEFAULT NULL
)
-- Filter: WHERE combined_score < cursor_score
--         OR (combined_score = cursor_score AND id > cursor_id)
```

### Result Ranking Signals

Combine multiple signals for final ranking:

1. **Semantic similarity** (0.4 weight)
2. **Full-text relevance** (0.3 weight)
3. **Recency boost** (0.15 weight) - decay over time
4. **Emotion match** (0.15 weight) - if emotion detected in query

```sql
-- Combined ranking
final_score =
  (semantic_score * 0.4) +
  (fulltext_score * 0.3) +
  (1.0 / (1 + EXTRACT(days FROM NOW() - created_at) / 30) * 0.15) +
  (CASE WHEN emotion_match THEN 0.15 ELSE 0 END)
```

---

## Production Implementation Plan

### Phase 1: Foundation (Week 1)
1. Add `fts` column with GIN index
2. Add `embedding` column (vector(512)) with HNSW index
3. Create `generate-embedding` Edge Function
4. Backfill embeddings for existing entries

### Phase 2: Search Implementation (Week 2)
1. Implement `hybrid_search_entries` PostgreSQL function
2. Create `search-entries` Edge Function
3. Add emotion extraction logic
4. Build React Native search UI

### Phase 3: Optimization (Week 3)
1. Tune HNSW parameters based on entry count
2. Add caching for frequent queries
3. Implement query analytics
4. A/B test ranking weights

### Phase 4: Enhancement (Future)
1. Consider LLM reranking for premium tier
2. Add "more like this" feature
3. Implement search suggestions
4. Build search history/favorites

---

## Cost Estimation (1000 entries, 100 searches/day)

| Component | Monthly Cost |
|-----------|-------------|
| Embedding generation (new entries) | ~$0.50 |
| Search query embeddings | ~$1.50 |
| Supabase (existing plan) | $0 additional |
| **Total** | **~$2/month** |

With LLM reranking added:
| Component | Monthly Cost |
|-----------|-------------|
| Above costs | $2 |
| GPT-4o-mini reranking | ~$15-45 |
| **Total** | **~$17-47/month** |

---

## Final Recommendation

**For Echo's voice diary search, implement Hybrid Search (Option 3) with these specifics:**

1. **Embedding Model**: `text-embedding-3-small` at 512 dimensions
2. **Index**: HNSW with `m=16, ef_construction=64`
3. **Fusion**: RRF with `k=50`, semantic weight 1.5, full-text weight 1.0
4. **Emotion Handling**: Pre-filter + semantic matching using existing `sentiment_emotions`
5. **Skip LLM Reranking**: Not needed for typical diary search volumes

This approach delivers:
- **Sub-50ms latency** for most queries
- **High semantic understanding** for natural language
- **Emotion-aware results** leveraging existing sentiment data
- **Low cost** (~$2-5/month at scale)
- **No additional infrastructure** beyond existing Supabase

---

## Sources

- [Supabase Full-Text Search Documentation](https://supabase.com/docs/guides/database/full-text-search)
- [Supabase pgvector Documentation](https://supabase.com/docs/guides/ai/vector-columns)
- [Supabase Hybrid Search Guide](https://supabase.com/docs/guides/ai/hybrid-search)
- [OpenAI Embedding Models](https://openai.com/index/new-embedding-models-and-api-updates/)
- [Pinecone Rerankers Guide](https://www.pinecone.io/learn/series/rag/rerankers/)
- [ZeroEntropy Reranking Guide 2025](https://www.zeroentropy.dev/articles/ultimate-guide-to-choosing-the-best-reranking-model-in-2025)
- [AWS pgvector 0.8.0 Performance](https://aws.amazon.com/blogs/database/supercharging-vector-search-performance-and-relevance-with-pgvector-0-8-0-on-amazon-aurora-postgresql/)
- [pgvector HNSW Benchmarks](https://jkatz05.com/post/postgres/pgvector-performance-150x-speedup/)
- [OpenAI text-embedding-3-small Analysis](https://www.pingcap.com/article/analyzing-performance-gains-in-openais-text-embedding-3-small/)
