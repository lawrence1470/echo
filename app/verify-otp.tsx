import { useState, useRef, useCallback } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  TouchableWithoutFeedback,
  Keyboard,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { OtpInput } from 'react-native-otp-entry';
import type { OtpInputRef } from 'react-native-otp-entry';
import { Brand, Typography, Spacing, BorderRadius, Colors } from '@/constants/theme';
import { supabase } from '@/lib/supabase';
import type { VerifyOtpResponse, SendOtpResponse } from '@/types/database';
import { AnimatedButton, AnimatedButtonRef } from '@/components/AnimatedButton';
import { Sentry } from '@/lib/sentry';

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL;

export default function VerifyOtpScreen() {
  const { email } = useLocalSearchParams<{ email: string }>();
  const router = useRouter();
  const otpRef = useRef<OtpInputRef>(null);
  const buttonRef = useRef<AnimatedButtonRef>(null);
  const [code, setCode] = useState('');
  const codeRef = useRef('');
  const [resending, setResending] = useState(false);

  // Keep ref in sync with state
  codeRef.current = code;

  // Core verify logic
  const verifyCode = useCallback(async (otpCode: string) => {
    // Verify OTP via our custom function
    const res = await fetch(`${SUPABASE_URL}/functions/v1/verify-otp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, code: otpCode }),
    });

    const data = await res.json() as VerifyOtpResponse & { error?: string };

    if (!res.ok) {
      const err = new Error(data.error || 'Invalid code');
      Sentry.captureException(err, {
        tags: { screen: 'verify_otp', action: 'verify_code_api' },
        level: 'warning',
      });
      Alert.alert('Error', data.error || 'Invalid code');
      otpRef.current?.clear();
      setCode('');
      throw err;
    }

    // Use the token to sign in
    if (!data.token) {
      const err = new Error('No token received');
      Sentry.captureException(err, {
        tags: { screen: 'verify_otp', action: 'missing_token' },
      });
      Alert.alert('Error', 'No token received');
      throw err;
    }

    const { error } = await supabase.auth.verifyOtp({
      token_hash: data.token,
      type: 'magiclink',
    });

    if (error) {
      Sentry.captureException(error, {
        tags: { screen: 'verify_otp', action: 'supabase_verify' },
      });
      Alert.alert('Error', error.message);
      otpRef.current?.clear();
      setCode('');
      throw error;
    }
    // If successful, AuthContext will detect the session and redirect
  }, [email]);

  // For AnimatedButton (uses ref)
  const handleButtonVerify = useCallback(async () => {
    const currentCode = codeRef.current;

    if (!currentCode || currentCode.length !== 6) {
      Alert.alert('Error', 'Please enter the 6-digit code');
      throw new Error('Invalid code length');
    }

    await verifyCode(currentCode);
  }, [verifyCode]);

  // For OTP onFilled callback - trigger the button animation
  const handleOtpFilled = useCallback(async () => {
    // Small delay to let the last digit render
    setTimeout(() => {
      buttonRef.current?.trigger();
    }, 50);
  }, []);

  const handleResend = async () => {
    if (!email) return;

    setResending(true);

    try {
      const res = await fetch(`${SUPABASE_URL}/functions/v1/send-otp`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email }),
      });

      const data = await res.json() as SendOtpResponse & { error?: string };

      if (!res.ok) {
        Sentry.captureException(new Error(data.error || 'Failed to send code'), {
          tags: { screen: 'verify_otp', action: 'resend_otp' },
          level: 'warning',
        });
        Alert.alert('Error', data.error || 'Failed to send code');
      } else {
        Alert.alert('Code sent', 'Check your email for a new code');
        otpRef.current?.clear();
        setCode('');
      }
    } catch (error) {
      Sentry.captureException(error, {
        tags: { screen: 'verify_otp', action: 'resend_otp' },
      });
      Alert.alert('Error', 'Something went wrong');
    }

    setResending(false);
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardAvoid}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <View style={styles.inner}>
            <View style={styles.header}>
              <Pressable onPress={() => router.back()} style={styles.backButton}>
                <Feather name="arrow-left" size={24} color={Brand.text} />
              </Pressable>
            </View>

            <View style={styles.content}>
              <Text style={styles.title}>Enter code</Text>
              <Text style={styles.subtitle}>
                We sent a 6-digit code to{'\n'}
                <Text style={styles.email}>{email}</Text>
              </Text>

              <View style={styles.otpContainer}>
                <OtpInput
                  ref={otpRef}
                  numberOfDigits={6}
                  focusColor={Colors.gray[800]}
                  onTextChange={setCode}
                  onFilled={handleOtpFilled}
                  theme={{
                    containerStyle: styles.otpInputContainer,
                    pinCodeContainerStyle: styles.pinCodeBox,
                    pinCodeTextStyle: styles.pinCodeText,
                    focusedPinCodeContainerStyle: styles.focusedPinCodeBox,
                    filledPinCodeContainerStyle: styles.filledPinCodeBox,
                  }}
                />
              </View>

              <AnimatedButton
                ref={buttonRef}
                idleText="Verify"
                loadingText="Verifying"
                successText="Verified"
                onPress={handleButtonVerify}
                disabled={code.length !== 6}
              />

              <Pressable
                style={styles.resendButton}
                onPress={handleResend}
                disabled={resending}
              >
                <Text style={styles.resendText}>
                  {resending ? 'Sending...' : "Didn't get the code? Resend"}
                </Text>
              </Pressable>
            </View>
          </View>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Brand.background,
  },
  keyboardAvoid: {
    flex: 1,
  },
  inner: {
    flex: 1,
  },
  header: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  backButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing['2xl'],
  },
  title: {
    fontFamily: Typography.header.bold,
    fontSize: Typography.size['4xl'],
    color: Brand.text,
  },
  subtitle: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.base,
    color: Brand.textSecondary,
    marginTop: Spacing.sm,
    lineHeight: 24,
  },
  email: {
    fontFamily: Typography.family.semibold,
    color: Brand.text,
  },
  otpContainer: {
    marginTop: Spacing.xl,
    marginBottom: Spacing.lg,
  },
  otpInputContainer: {
    gap: 8,
  },
  pinCodeBox: {
    width: 48,
    height: 56,
    borderWidth: 1,
    borderColor: Colors.gray[200],
    borderRadius: BorderRadius.md,
    backgroundColor: Brand.card,
  },
  pinCodeText: {
    fontFamily: Typography.family.semibold,
    fontSize: Typography.size['2xl'],
    color: Brand.text,
  },
  focusedPinCodeBox: {
    borderWidth: 2,
    borderColor: Colors.gray[800],
  },
  filledPinCodeBox: {
    borderColor: Colors.gray[400],
    backgroundColor: Brand.background,
  },
  resendButton: {
    marginTop: Spacing.xl,
    alignItems: 'center',
  },
  resendText: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.base,
    color: Brand.textSecondary,
  },
});
