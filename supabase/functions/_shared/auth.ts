import { createClient, SupabaseClient, User } from 'https://esm.sh/@supabase/supabase-js@2'
import { errorResponse } from './cors.ts'

/**
 * Environment configuration with validation
 */
export function getEnvConfig() {
  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const openaiApiKey = Deno.env.get('OPENAI_API_KEY');
  const xaiApiKey = Deno.env.get('XAI_API_KEY');

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error('Missing required Supabase environment variables');
  }

  return {
    supabaseUrl,
    supabaseAnonKey,
    supabaseServiceKey,
    openaiApiKey,
    xaiApiKey,
  };
}

/**
 * Authenticate user from request and return user + Supabase client
 */
export async function authenticateUser(req: Request): Promise<{
  user: User;
  supabase: SupabaseClient;
  authHeader: string;
} | Response> {
  const authHeader = req.headers.get('Authorization');
  
  if (!authHeader) {
    return errorResponse('Missing authorization header', 401);
  }

  try {
    const { supabaseUrl, supabaseAnonKey } = getEnvConfig();

    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: { user }, error: userError } = await supabase.auth.getUser();

    if (userError || !user) {
      return errorResponse('Unauthorized', 401);
    }

    return { user, supabase, authHeader };
  } catch (error) {
    console.error('Authentication error:', error);
    return errorResponse('Authentication failed', 401);
  }
}

/**
 * Create a service role Supabase client for database operations
 * (bypasses RLS)
 */
export function createServiceClient(): SupabaseClient {
  const { supabaseUrl, supabaseServiceKey } = getEnvConfig();
  
  if (!supabaseServiceKey) {
    throw new Error('Missing SUPABASE_SERVICE_ROLE_KEY');
  }

  return createClient(supabaseUrl, supabaseServiceKey);
}
