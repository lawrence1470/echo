import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface ProcessResult {
  success: boolean
  title: string
  sentiment: {
    score: number
    label: 'positive' | 'negative' | 'neutral' | 'mixed'
    emotions: Array<{ emotion: string; confidence: number }>
  }
  error?: string
}

const FALLBACK_RESULT: ProcessResult = {
  success: true,
  title: 'Untitled Entry',
  sentiment: {
    score: 0,
    label: 'neutral',
    emotions: [],
  },
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // Verify user is authenticated
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      return new Response(
        JSON.stringify({ ...FALLBACK_RESULT, error: 'Missing authorization' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Verify the JWT token
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!

    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } }
    })

    const { data: { user }, error: userError } = await supabase.auth.getUser()

    if (userError || !user) {
      return new Response(
        JSON.stringify({ ...FALLBACK_RESULT, error: 'Unauthorized' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Parse request body
    const { transcription } = await req.json()

    if (!transcription || transcription.trim().length === 0) {
      return new Response(
        JSON.stringify(FALLBACK_RESULT),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Get OpenAI API key
    const openaiApiKey = Deno.env.get('OPENAI_API_KEY')

    if (!openaiApiKey) {
      console.error('OpenAI API key not configured')
      return new Response(
        JSON.stringify(FALLBACK_RESULT),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Single GPT-4o-mini call for both title and sentiment
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openaiApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: `You analyze personal diary entries. Provide both a title and sentiment analysis.

Response format (JSON only):
{
  "title": "<concise title under 8 words, warm and personal>",
  "sentiment": {
    "score": <number from -1.0 (very negative) to 1.0 (very positive)>,
    "label": "<positive|negative|neutral|mixed>",
    "emotions": [{"emotion": "<name>", "confidence": <0.0-1.0>}]
  }
}

Guidelines:
- Title: Capture main theme/emotion, no quotes, warm tone
- Sentiment score: Overall emotional valence
- Label: Use "mixed" for significant positive AND negative emotions
- Emotions: 1-3 most prominent (joy, sadness, anxiety, excitement, frustration, gratitude, hope, anger, calm, stress)
- Be sensitive to diary context - challenges can have positive outlook`
          },
          {
            role: 'user',
            content: `Analyze this diary entry:\n\n${transcription.substring(0, 2000)}`
          }
        ],
        max_tokens: 250,
        temperature: 0.4,
        response_format: { type: 'json_object' },
      }),
    })

    if (!response.ok) {
      const errorData = await response.json()
      console.error('OpenAI API error:', errorData)
      return new Response(
        JSON.stringify(FALLBACK_RESULT),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const data = await response.json()
    const content = data.choices[0]?.message?.content

    if (!content) {
      console.error('No content in OpenAI response')
      return new Response(
        JSON.stringify(FALLBACK_RESULT),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const parsed = JSON.parse(content)

    // Clean up title
    let title = parsed.title?.trim() || 'Untitled Entry'
    title = title.replace(/^["']|["']$/g, '')

    // Validate sentiment
    const score = Math.max(-1, Math.min(1, Number(parsed.sentiment?.score) || 0))
    const label = ['positive', 'negative', 'neutral', 'mixed'].includes(parsed.sentiment?.label)
      ? parsed.sentiment.label
      : score > 0.2 ? 'positive' : score < -0.2 ? 'negative' : 'neutral'

    const emotions = Array.isArray(parsed.sentiment?.emotions)
      ? parsed.sentiment.emotions.slice(0, 5).map((e: any) => ({
          emotion: String(e.emotion || 'unknown'),
          confidence: Math.max(0, Math.min(1, Number(e.confidence) || 0.5)),
        }))
      : []

    const result: ProcessResult = {
      success: true,
      title,
      sentiment: { score, label, emotions },
    }

    console.log('Processed entry:', { title, sentiment: result.sentiment })

    return new Response(
      JSON.stringify(result),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('Process entry error:', error)
    return new Response(
      JSON.stringify({ ...FALLBACK_RESULT, error: String(error) }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
