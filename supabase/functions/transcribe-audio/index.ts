import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const ASSEMBLYAI_API_KEY = Deno.env.get('ASSEMBLYAI_API_KEY')
const ASSEMBLYAI_BASE_URL = 'https://api.assemblyai.com/v2'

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
        JSON.stringify({ success: false, error: 'Missing authorization header' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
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
        JSON.stringify({ success: false, error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Check if AssemblyAI API key is configured
    if (!ASSEMBLYAI_API_KEY) {
      console.error('AssemblyAI API key not configured')
      return new Response(
        JSON.stringify({ success: false, error: 'Transcription service not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Parse multipart form data
    const formData = await req.formData()
    const audioFile = formData.get('audio') as File
    const transcribeOnly = formData.get('transcribe_only') === 'true'

    if (!audioFile) {
      return new Response(
        JSON.stringify({ success: false, error: 'No audio file provided' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    console.log(`Processing audio file: ${audioFile.name}, size: ${audioFile.size} bytes`)

    // Step 1: Upload audio to AssemblyAI
    const audioBuffer = await audioFile.arrayBuffer()

    const uploadResponse = await fetch(`${ASSEMBLYAI_BASE_URL}/upload`, {
      method: 'POST',
      headers: {
        'Authorization': ASSEMBLYAI_API_KEY,
        'Content-Type': 'application/octet-stream',
      },
      body: audioBuffer,
    })

    if (!uploadResponse.ok) {
      const errorText = await uploadResponse.text()
      console.error('AssemblyAI upload error:', errorText)
      return new Response(
        JSON.stringify({ success: false, error: 'Failed to upload audio' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const { upload_url } = await uploadResponse.json()
    console.log('Audio uploaded to AssemblyAI')

    // Step 2: Request transcription
    const transcriptResponse = await fetch(`${ASSEMBLYAI_BASE_URL}/transcript`, {
      method: 'POST',
      headers: {
        'Authorization': ASSEMBLYAI_API_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        audio_url: upload_url,
        language_code: 'en', // Can be made configurable
      }),
    })

    if (!transcriptResponse.ok) {
      const errorText = await transcriptResponse.text()
      console.error('AssemblyAI transcript request error:', errorText)
      return new Response(
        JSON.stringify({ success: false, error: 'Failed to start transcription' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const { id: transcriptId } = await transcriptResponse.json()
    console.log(`Transcription job created: ${transcriptId}`)

    // Step 3: Poll for completion
    let transcript: any
    const maxAttempts = 60 // Max 30 seconds (60 * 500ms)
    let attempts = 0

    while (attempts < maxAttempts) {
      const pollResponse = await fetch(`${ASSEMBLYAI_BASE_URL}/transcript/${transcriptId}`, {
        headers: { 'Authorization': ASSEMBLYAI_API_KEY },
      })

      if (!pollResponse.ok) {
        console.error('AssemblyAI poll error')
        break
      }

      transcript = await pollResponse.json()

      if (transcript.status === 'completed') {
        console.log('Transcription completed')
        break
      }

      if (transcript.status === 'error') {
        console.error('AssemblyAI transcription error:', transcript.error)
        return new Response(
          JSON.stringify({ success: false, error: transcript.error || 'Transcription failed' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Wait 500ms before polling again
      await new Promise(resolve => setTimeout(resolve, 500))
      attempts++
    }

    if (!transcript || transcript.status !== 'completed') {
      return new Response(
        JSON.stringify({ success: false, error: 'Transcription timed out' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const transcriptionText = transcript.text || ''
    console.log(`Transcription result: ${transcriptionText.substring(0, 100)}...`)

    // Return transcription (transcribe_only mode - don't save to DB)
    return new Response(
      JSON.stringify({
        success: true,
        transcription: transcriptionText,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('Transcription error:', error)
    return new Response(
      JSON.stringify({ success: false, error: error.message || 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
