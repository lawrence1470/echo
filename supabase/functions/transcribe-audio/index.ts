import { serve } from 'https://deno.land/std@0.208.0/http/server.ts'
import { handleCors, jsonResponse, errorResponse } from '../_shared/cors.ts'
import { authenticateUser } from '../_shared/auth.ts'
import { transcribeAudio } from '../_shared/openai.ts'

serve(async (req) => {
  // Handle CORS preflight
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  try {
    // Authenticate user
    const authResult = await authenticateUser(req);
    if (authResult instanceof Response) return authResult;

    const { user } = authResult;
    console.log(`Transcribe request from user: ${user.id}`);

    // Parse multipart form data
    const formData = await req.formData();
    const audioFile = formData.get('audio') as File | null;

    if (!audioFile) {
      return errorResponse('No audio file provided', 400);
    }

    console.log(`Processing audio file: ${audioFile.name}, size: ${audioFile.size} bytes, type: ${audioFile.type}`);

    // Transcribe with OpenAI Whisper
    const result = await transcribeAudio(audioFile);

    if (!result.success) {
      return errorResponse(result.error, 500);
    }

    console.log(`Transcription result: ${result.text.substring(0, 100)}...`);

    return jsonResponse({
      success: true,
      transcription: result.text,
    });
  } catch (error) {
    console.error('Transcription error:', error);
    return errorResponse(
      error instanceof Error ? error.message : 'Internal server error',
      500
    );
  }
});
