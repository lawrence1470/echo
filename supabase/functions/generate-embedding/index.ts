import { serve } from 'https://deno.land/std@0.208.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { handleCors, jsonResponse, errorResponse } from '../_shared/cors.ts'
import { getEnvConfig } from '../_shared/auth.ts'

interface GenerateEmbeddingRequest {
  text: string
  entryId?: string
}

interface EmbeddingResponse {
  object: string
  data: Array<{
    object: string
    index: number
    embedding: number[]
  }>
  model: string
  usage: {
    prompt_tokens: number
    total_tokens: number
  }
}

serve(async (req) => {
  // Handle CORS preflight
  const corsResponse = handleCors(req)
  if (corsResponse) return corsResponse

  try {
    const { openaiApiKey, supabaseUrl, supabaseServiceRoleKey } = getEnvConfig()

    if (!openaiApiKey) {
      return errorResponse('OpenAI API key not configured', 500)
    }

    const { text, entryId }: GenerateEmbeddingRequest = await req.json()

    if (!text || text.trim().length === 0) {
      return errorResponse('Text is required', 400)
    }

    // Generate embedding with OpenAI text-embedding-3-small
    // Using 512 dimensions for efficiency (good balance of quality/speed)
    const response = await fetch('https://api.openai.com/v1/embeddings', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openaiApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'text-embedding-3-small',
        input: text.substring(0, 8000), // Limit to ~8K chars for safety
        dimensions: 512,
      }),
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.error('OpenAI Embedding API error:', response.status, errorText)
      return errorResponse('Failed to generate embedding', 500)
    }

    const embeddingData: EmbeddingResponse = await response.json()
    const embedding = embeddingData.data[0]?.embedding

    if (!embedding || embedding.length !== 512) {
      console.error('Invalid embedding response:', embeddingData)
      return errorResponse('Invalid embedding response', 500)
    }

    // If entryId provided, update the entry with the embedding
    if (entryId && supabaseUrl && supabaseServiceRoleKey) {
      const supabase = createClient(supabaseUrl, supabaseServiceRoleKey)

      const { error: updateError } = await supabase
        .from('diary_entries')
        .update({ embedding })
        .eq('id', entryId)

      if (updateError) {
        console.error('Error updating entry with embedding:', updateError)
        // Don't fail the whole request, just log it
      } else {
        console.log(`Updated embedding for entry ${entryId}`)
      }
    }

    return jsonResponse({
      success: true,
      embedding,
      usage: embeddingData.usage,
    })
  } catch (error) {
    console.error('Generate embedding error:', error)
    return errorResponse(
      error instanceof Error ? error.message : 'Failed to generate embedding',
      500
    )
  }
})
