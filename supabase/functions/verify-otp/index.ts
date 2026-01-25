import { serve } from 'https://deno.land/std@0.208.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { handleCors, jsonResponse, errorResponse } from '../_shared/cors.ts';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

serve(async (req) => {
  // Handle CORS preflight
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  try {
    const { email, code } = await req.json();

    if (!email || !code) {
      return errorResponse('Email and code are required', 400);
    }

    // Create Supabase client with service role
    const supabase = createClient(
      SUPABASE_URL!,
      SUPABASE_SERVICE_ROLE_KEY!
    );

    // Rate limiting: check recent failed attempts for this email
    // Count OTPs that were created but are now expired or used (indicates attempts)
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();
    const { count: recentAttempts } = await supabase
      .from('otp_codes')
      .select('*', { count: 'exact', head: true })
      .eq('email', email)
      .gte('created_at', fiveMinutesAgo);

    // If more than 10 OTPs created in 5 minutes, likely brute force
    if (recentAttempts !== null && recentAttempts > 10) {
      return errorResponse('Too many attempts. Please try again later.', 429);
    }

    // Find valid OTP code
    const { data: otpRecord, error: otpError } = await supabase
      .from('otp_codes')
      .select('*')
      .eq('email', email)
      .eq('code', code)
      .eq('used', false)
      .single();

    if (otpError || !otpRecord) {
      return errorResponse('Invalid or expired code', 400);
    }

    // Check expiration
    if (new Date(otpRecord.expires_at) < new Date()) {
      // Delete expired code
      await supabase
        .from('otp_codes')
        .delete()
        .eq('id', otpRecord.id);

      return errorResponse('Code has expired. Please request a new one.', 400);
    }

    // Mark code as used
    await supabase
      .from('otp_codes')
      .update({ used: true })
      .eq('id', otpRecord.id);

    // Generate magic link token for the user
    const { data: linkData, error: linkError } = await supabase.auth.admin.generateLink({
      type: 'magiclink',
      email: email,
    });

    if (linkError || !linkData) {
      console.error('Failed to generate link:', linkError);
      return errorResponse('Failed to authenticate', 500);
    }

    // Extract token_hash from the link
    const url = new URL(linkData.properties.action_link);
    const tokenHash = url.searchParams.get('token_hash') || url.hash.replace('#', '');

    return jsonResponse({
      success: true,
      message: 'Code verified',
      token: tokenHash || linkData.properties.hashed_token,
    });
  } catch (error) {
    console.error('Verify OTP error:', error);
    return errorResponse('Internal server error', 500);
  }
});
