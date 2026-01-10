import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import {
  useFonts,
  Urbanist_400Regular,
  Urbanist_500Medium,
  Urbanist_600SemiBold,
  Urbanist_700Bold,
} from '@expo-google-fonts/urbanist';
import { useEffect, useState } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Constants from 'expo-constants';
import * as Sentry from '@sentry/react-native';

import { Brand } from '@/constants/theme';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { Preloader } from '@/components/Preloader';

// Initialize Sentry before any other code runs
const sentryEnvironment = Constants.expoConfig?.extra?.sentryEnvironment ?? 'development';

Sentry.init({
  dsn: process.env.EXPO_PUBLIC_SENTRY_DSN,

  // Environment from app.config.ts
  environment: sentryEnvironment,

  // Only enable in non-development builds
  enabled: sentryEnvironment !== 'development',

  // Performance monitoring - lower sample rate in production
  tracesSampleRate: sentryEnvironment === 'production' ? 0.2 : 1.0,

  // Debug mode for preview builds to verify setup
  debug: sentryEnvironment === 'preview',

  // Native crash handling
  enableNative: true,
  enableNativeCrashHandling: true,

  // App lifecycle tracking
  enableAutoSessionTracking: true,

  // Filter out development noise
  beforeSend: (event) => {
    if (sentryEnvironment === 'development') {
      return null;
    }
    return event;
  },
});

SplashScreen.preventAutoHideAsync();

function RootLayoutNav() {
  const { session, isLoading } = useAuth();
  const router = useRouter();
  const segments = useSegments();

  useEffect(() => {
    if (isLoading) return;

    const inAuthFlow = segments[0] === 'auth' || segments[0] === 'verify-otp';

    if (!session && !inAuthFlow) {
      // Not logged in, redirect to auth
      router.replace('/auth');
    } else if (session && inAuthFlow) {
      // Logged in, redirect to home
      router.replace('/(tabs)');
    }
  }, [session, isLoading, segments]);

  // Set user context when authenticated
  useEffect(() => {
    if (session?.user) {
      Sentry.setUser({
        id: session.user.id,
        email: session.user.email,
      });
    } else {
      Sentry.setUser(null);
    }
  }, [session]);

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: Brand.background },
      }}
    >
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="auth" />
      <Stack.Screen name="verify-otp" />
      <Stack.Screen
        name="record"
        options={{
          animation: 'slide_from_bottom',
          contentStyle: { backgroundColor: Brand.background },
        }}
      />
    </Stack>
  );
}

function RootLayout() {
  const [fontsLoaded] = useFonts({
    Urbanist_400Regular,
    Urbanist_500Medium,
    Urbanist_600SemiBold,
    Urbanist_700Bold,
  });
  const [appReady, setAppReady] = useState(false);

  useEffect(() => {
    // Hide native splash as soon as we can render our custom preloader
    SplashScreen.hideAsync();
  }, []);

  useEffect(() => {
    if (fontsLoaded) {
      // Small delay to show preloader animation
      const timer = setTimeout(() => {
        setAppReady(true);
      }, 1200);
      return () => clearTimeout(timer);
    }
  }, [fontsLoaded]);

  if (!appReady) {
    return (
      <GestureHandlerRootView style={{ flex: 1 }}>
        <StatusBar style="dark" />
        <Preloader />
      </GestureHandlerRootView>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <AuthProvider>
        <StatusBar style="dark" />
        <RootLayoutNav />
      </AuthProvider>
    </GestureHandlerRootView>
  );
}

// Wrap with Sentry error boundary for automatic error capture
export default Sentry.wrap(RootLayout);
