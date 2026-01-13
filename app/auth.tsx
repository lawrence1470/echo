import { useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  TouchableWithoutFeedback,
  Keyboard,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Brand, Typography, Spacing, BorderRadius } from '@/constants/theme';
import { AnimatedButton } from '@/components/AnimatedButton';
import { Sentry } from '@/lib/sentry';

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL;

export default function AuthScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const emailRef = useRef('');

  // Keep ref in sync with state for use in async callback
  emailRef.current = email;

  const handleContinue = useCallback(async () => {
    const currentEmail = emailRef.current;

    if (!currentEmail) {
      Alert.alert('Error', 'Please enter your email');
      throw new Error('No email');
    }

    const res = await fetch(`${SUPABASE_URL}/functions/v1/send-otp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email: currentEmail }),
    });

    const data = await res.json();

    if (!res.ok) {
      const error = new Error(data.error || 'Failed to send code');
      Sentry.captureException(error, {
        tags: { screen: 'auth', action: 'send_otp' },
        extra: { email: currentEmail },
      });
      Alert.alert('Error', data.error || 'Failed to send code');
      throw error;
    }
  }, []);

  const handleSuccess = useCallback(() => {
    router.push({ pathname: '/verify-otp', params: { email: emailRef.current } });
  }, [router]);

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardAvoid}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <View style={styles.content}>
            <View style={styles.header}>
              <Text style={styles.title}>Welcome</Text>
              <Text style={styles.subtitle}>Enter your email and we'll send you a one-time code to sign in</Text>
            </View>

            <View style={styles.form}>
              <View>
                <Text style={styles.label}>Email</Text>
                <TextInput
                  style={styles.input}
                  placeholder="you@example.com"
                  placeholderTextColor={Brand.textMuted}
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  autoComplete="email"
                />
              </View>

              <AnimatedButton
                idleText="Send OTP"
                loadingText="Sending"
                successText="Sent"
                onPress={handleContinue}
                onSuccess={handleSuccess}
                disabled={!email}
              />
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
  content: {
    flex: 1,
    paddingHorizontal: Spacing.lg,
    justifyContent: 'center',
  },
  header: {
    marginBottom: Spacing['2xl'],
  },
  title: {
    fontFamily: Typography.header.bold,
    fontSize: Typography.size['4xl'],
    color: Brand.text,
  },
  subtitle: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.lg,
    color: Brand.textSecondary,
    marginTop: Spacing.xs,
  },
  form: {
    gap: Spacing.md,
  },
  label: {
    fontFamily: Typography.family.medium,
    fontSize: Typography.size.sm,
    color: Brand.textSecondary,
    marginBottom: Spacing.xs,
  },
  input: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.base,
    color: Brand.text,
    backgroundColor: Brand.card,
    borderWidth: 1,
    borderColor: Brand.border,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
  },
});
