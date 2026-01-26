import { getEnvConfig } from './auth.ts'

/**
 * OpenAI Chat Completion request
 */
export interface ChatCompletionRequest {
  model: string;
  messages: Array<{
    role: 'system' | 'user' | 'assistant';
    content: string;
  }>;
  max_tokens?: number;
  temperature?: number;
  response_format?: { type: 'json_object' | 'text' };
}

/**
 * OpenAI Chat Completion response
 */
export interface ChatCompletionResponse {
  id: string;
  choices: Array<{
    index: number;
    message: {
      role: string;
      content: string;
    };
    finish_reason: string;
  }>;
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

/**
 * Call OpenAI Chat Completions API
 */
export async function callOpenAI(
  request: ChatCompletionRequest
): Promise<{ success: true; data: ChatCompletionResponse } | { success: false; error: string }> {
  const { openaiApiKey } = getEnvConfig();

  if (!openaiApiKey) {
    return { success: false, error: 'OpenAI API key not configured' };
  }

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openaiApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(request),
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error('OpenAI API error:', errorData);
      return { success: false, error: 'OpenAI API call failed' };
    }

    const data = await response.json() as ChatCompletionResponse;
    return { success: true, data };
  } catch (error) {
    console.error('OpenAI request error:', error);
    return { success: false, error: 'Failed to call OpenAI API' };
  }
}

/**
 * Call xAI Grok Chat Completions API
 */
export async function callGrok(
  request: ChatCompletionRequest
): Promise<{ success: true; data: ChatCompletionResponse } | { success: false; error: string }> {
  const { xaiApiKey } = getEnvConfig();

  if (!xaiApiKey) {
    return { success: false, error: 'xAI API key not configured' };
  }

  try {
    const response = await fetch('https://api.x.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${xaiApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(request),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('xAI API error:', response.status, response.statusText, errorText);
      return { success: false, error: `xAI API call failed: ${response.status} - ${errorText}` };
    }

    const data = await response.json() as ChatCompletionResponse;
    return { success: true, data };
  } catch (error) {
    console.error('xAI request error:', error);
    return { success: false, error: 'Failed to call xAI API' };
  }
}

/**
 * Call OpenAI Whisper API for audio transcription
 */
export async function transcribeAudio(
  audioFile: File
): Promise<{ success: true; text: string } | { success: false; error: string }> {
  const { openaiApiKey } = getEnvConfig();

  if (!openaiApiKey) {
    return { success: false, error: 'OpenAI API key not configured' };
  }

  try {
    const formData = new FormData();
    formData.append('file', audioFile, audioFile.name || 'recording.m4a');
    formData.append('model', 'whisper-1');
    formData.append('language', 'en');
    formData.append('response_format', 'json');

    const response = await fetch('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openaiApiKey}`,
      },
      body: formData,
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('OpenAI Whisper error:', errorText);
      return { success: false, error: 'Transcription failed' };
    }

    const result = await response.json();
    return { success: true, text: result.text || '' };
  } catch (error) {
    console.error('Whisper request error:', error);
    return { success: false, error: 'Failed to transcribe audio' };
  }
}
