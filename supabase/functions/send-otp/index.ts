import { serve } from 'https://deno.land/std@0.208.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders, handleCors, jsonResponse, errorResponse } from '../_shared/cors.ts';

const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

// Generate a cryptographically secure 6-digit OTP code
function generateOTP(): string {
  const array = new Uint32Array(1);
  crypto.getRandomValues(array);
  return String(100000 + (array[0] % 900000));
}

serve(async (req) => {
  // Handle CORS preflight
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  try {
    const { email } = await req.json();

    if (!email) {
      return errorResponse('Email is required', 400);
    }

    if (!RESEND_API_KEY) {
      return errorResponse('Email service not configured', 500);
    }

    // Create Supabase client with service role
    const supabase = createClient(
      SUPABASE_URL!,
      SUPABASE_SERVICE_ROLE_KEY!
    );

    // Rate limiting: max 5 OTP requests per email per hour
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const { count, error: countError } = await supabase
      .from('otp_codes')
      .select('*', { count: 'exact', head: true })
      .eq('email', email)
      .gte('created_at', oneHourAgo);

    if (countError) {
      console.error('Rate limit check failed:', countError);
    } else if (count !== null && count >= 5) {
      return errorResponse('Too many requests. Please try again later.', 429);
    }

    // Generate OTP and expiration (10 minutes)
    const code = generateOTP();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

    // Delete any existing unused codes for this email
    await supabase
      .from('otp_codes')
      .delete()
      .eq('email', email)
      .eq('used', false);

    // Store new OTP code
    const { error: insertError } = await supabase
      .from('otp_codes')
      .insert({
        email,
        code,
        expires_at: expiresAt,
        used: false,
      });

    if (insertError) {
      console.error('Failed to store OTP:', insertError);
      return errorResponse('Failed to generate code', 500);
    }

    // Send email via Resend
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: 'Echo <noreply@rentnotify.com>',
        to: [email],
        subject: 'Your Echo verification code',
        html: `
          <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 400px; margin: 0 auto; padding: 40px 20px;">
            <h1 style="color: #000; font-size: 24px; margin-bottom: 24px;">Your verification code</h1>
            <div style="background: #f5f5f5; border-radius: 8px; padding: 24px; text-align: center; margin-bottom: 24px;">
              <span style="font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #000;">${code}</span>
            </div>
            <p style="color: #666; font-size: 14px; line-height: 1.5;">
              Enter this code in the Echo app to sign in. This code expires in 10 minutes.
            </p>
            <p style="color: #999; font-size: 12px; margin-top: 32px;">
              If you didn't request this code, you can safely ignore this email.
            </p>
          </div>
        `,
      }),
    });

    const resendData = await res.json();

    if (!res.ok) {
      console.error('Resend error:', resendData);
      return errorResponse(resendData.message || 'Failed to send email', 500);
    }

    return jsonResponse({ success: true, message: 'Code sent' });
  } catch (error) {
    console.error('Send OTP error:', error);
    return errorResponse('Internal server error', 500);
  }
});
