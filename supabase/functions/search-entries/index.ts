import { serve } from 'https://deno.land/std@0.208.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { handleCors, jsonResponse, errorResponse } from '../_shared/cors.ts'
import { authenticateUser, getEnvConfig } from '../_shared/auth.ts'

// Emotion keyword mapping for query understanding
const EMOTION_KEYWORDS: Record<string, string[]> = {
  sad: ['sad', 'depressed', 'down', 'unhappy', 'heartbroken', 'crying', 'grief', 'loss', 'heartbreak', 'breakup'],
  happy: ['happy', 'joyful', 'excited', 'great', 'wonderful', 'amazing', 'elated', 'joy', 'celebrate'],
  anxious: ['anxious', 'worried', 'nervous', 'stressed', 'overwhelmed', 'panic', 'anxiety', 'stress'],
  angry: ['angry', 'frustrated', 'mad', 'annoyed', 'furious', 'irritated', 'rage', 'upset'],
  fearful: ['scared', 'afraid', 'terrified', 'fearful', 'frightened', 'fear'],
  hopeful: ['hopeful', 'optimistic', 'positive', 'encouraged', 'hope'],
  grateful: ['grateful', 'thankful', 'appreciative', 'blessed', 'gratitude'],
  lonely: ['lonely', 'isolated', 'alone', 'disconnected', 'loneliness'],
  confused: ['confused', 'uncertain', 'lost', 'unsure', 'confusion'],
  proud: ['proud', 'accomplished', 'achieved', 'succeeded', 'pride'],
}

interface SearchRequest {
  query: string
  limit?: number
}

interface SearchResult {
  id: string
  title: string
  transcription: string
  sentiment_label: string | null
  sentiment_emotions: unknown
  created_at: string
  combined_score: number
  emotion_match?: boolean
}

// Extract emotions from natural language query
function extractEmotions(query: string): string[] {
  const queryLower = query.toLowerCase()
  const detected: string[] = []

  for (const [emotion, keywords] of Object.entries(EMOTION_KEYWORDS)) {
    if (keywords.some(kw => queryLower.includes(kw))) {
      detected.push(emotion)
    }
  }

  return detected
}

serve(async (req) => {
  // Handle CORS preflight
  const corsResponse = handleCors(req)
  if (corsResponse) return corsResponse

  try {
    // Authenticate user
    const authResult = await authenticateUser(req)
    if (authResult instanceof Response) return authResult
    const { user, supabase: authSupabase } = authResult

    const { openaiApiKey, supabaseUrl, supabaseServiceKey } = getEnvConfig()

    if (!openaiApiKey) {
      return errorResponse('OpenAI API key not configured', 500)
    }

    const { query, limit = 10 }: SearchRequest = await req.json()

    if (!query || query.trim().length === 0) {
      return errorResponse('Query is required', 400)
    }

    // Extract emotions from the query
    const detectedEmotions = extractEmotions(query)

    // Generate query embedding
    const embeddingResponse = await fetch('https://api.openai.com/v1/embeddings', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openaiApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'text-embedding-3-small',
        input: query,
        dimensions: 512,
      }),
    })

    if (!embeddingResponse.ok) {
      const errorText = await embeddingResponse.text()
      console.error('OpenAI Embedding API error:', embeddingResponse.status, errorText)
      return errorResponse('Failed to generate query embedding', 500)
    }

    const embeddingData = await embeddingResponse.json()
    const queryEmbedding = embeddingData.data[0]?.embedding

    if (!queryEmbedding) {
      return errorResponse('Failed to generate embedding', 500)
    }

    // Use service role client for RPC call
    const supabase = createClient(supabaseUrl!, supabaseServiceKey!)

    // Execute hybrid search
    const { data: results, error: searchError } = await supabase.rpc('hybrid_search_entries', {
      query_text: query,
      query_embedding: queryEmbedding,
      user_id_input: user.id,
      match_count: limit,
      full_text_weight: 1.0,
      semantic_weight: 1.5, // Favor semantic for natural language diary queries
      rrf_k: 50,
    })

    if (searchError) {
      console.error('Hybrid search error:', searchError)

      // Fallback to semantic-only search if hybrid fails (e.g., no FTS matches)
      const { data: semanticResults, error: semanticError } = await supabase.rpc('semantic_search_entries', {
        query_embedding: queryEmbedding,
        user_id_input: user.id,
        match_count: limit,
        match_threshold: 0.3,
      })

      if (semanticError) {
        console.error('Semantic search error:', semanticError)
        return errorResponse('Search failed', 500)
      }

      // Map semantic results to match hybrid format
      const mappedResults = (semanticResults || []).map((r: { similarity: number } & Omit<SearchResult, 'combined_score'>) => ({
        ...r,
        combined_score: r.similarity,
      }))

      return jsonResponse({
        results: mappedResults,
        detectedEmotions,
        searchType: 'semantic',
      })
    }

    // Apply emotion boost if emotions were detected in query
    let finalResults: SearchResult[] = results || []

    if (detectedEmotions.length > 0) {
      finalResults = finalResults.map((entry) => {
        const entryEmotions = Array.isArray(entry.sentiment_emotions)
          ? entry.sentiment_emotions
          : []

        // Check if entry has matching emotions
        const hasEmotionMatch = detectedEmotions.some(queryEmotion =>
          entryEmotions.some((e: { emotion?: string }) =>
            e.emotion?.toLowerCase().includes(queryEmotion.toLowerCase())
          )
        )

        return {
          ...entry,
          combined_score: hasEmotionMatch
            ? entry.combined_score * 1.5 // 50% boost for emotion matches
            : entry.combined_score,
          emotion_match: hasEmotionMatch,
        }
      }).sort((a, b) => b.combined_score - a.combined_score)
    }

    console.log(`Search completed: query="${query}", results=${finalResults.length}, emotions=${detectedEmotions.join(',')}`)

    return jsonResponse({
      results: finalResults,
      detectedEmotions,
      searchType: 'hybrid',
    })
  } catch (error) {
    console.error('Search entries error:', error)
    return errorResponse(
      error instanceof Error ? error.message : 'Search failed',
      500
    )
  }
})
