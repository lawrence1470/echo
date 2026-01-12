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

import { View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Brand, Colors } from '@/constants/theme';
import { STORAGE_KEYS } from '@/constants/storage';
import { Matrix, loader } from '@/components/Matrix';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { OnboardingProvider, useOnboardingStatus } from '@/contexts/OnboardingContext';

SplashScreen.preventAutoHideAsync();

// DEV ONLY: Set to true to test onboarding, then set back to false
const DEV_RESET_ONBOARDING = true;
let hasDevReset = false; // Module-level to persist across remounts

function RootLayoutNav() {
  const { session, isLoading } = useAuth();
  const { isFirstTime, isLoading: onboardingLoading, resetOnboarding } = useOnboardingStatus();

  // TODO: Remove after testing - resets onboarding flag once on app start
  useEffect(() => {
    if (__DEV__ && DEV_RESET_ONBOARDING && !hasDevReset) {
      hasDevReset = true;
      resetOnboarding().then(() => {
        console.log('[DEV] Onboarding flag reset for testing (one-time)');
      });
    }
  }, [resetOnboarding]);

  const router = useRouter();
  const segments = useSegments();

  useEffect(() => {
    console.log('[RootLayoutNav] State:', {
      isLoading,
      onboardingLoading,
      hasSession: !!session,
      isFirstTime,
      segments: segments[0],
    });

    if (isLoading || onboardingLoading) {
      console.log('[RootLayoutNav] Still loading, skipping navigation');
      return;
    }

    const inAuthFlow = segments[0] === 'auth' || segments[0] === 'verify-otp';
    const inOnboarding = segments[0] === 'onboarding';

    console.log('[RootLayoutNav] Navigation check:', {
      inAuthFlow,
      inOnboarding,
      willRedirectToOnboarding: session && isFirstTime && !inAuthFlow && !inOnboarding,
    });

    if (!session && !inAuthFlow) {
      // Not logged in, redirect to auth
      console.log('[RootLayoutNav] → Redirecting to /auth (no session)');
      router.replace('/auth');
    } else if (session && inAuthFlow) {
      // Logged in from auth flow - check if first time
      if (isFirstTime) {
        console.log('[RootLayoutNav] → Redirecting to /onboarding (from auth flow, first time)');
        router.replace('/onboarding');
      } else {
        console.log('[RootLayoutNav] → Redirecting to /(tabs) (from auth flow, returning user)');
        router.replace('/(tabs)');
      }
    } else if (session && inOnboarding && !isFirstTime) {
      // Already completed onboarding, go to home
      console.log('[RootLayoutNav] → Redirecting to /(tabs) (onboarding already complete)');
      router.replace('/(tabs)');
    } else if (session && isFirstTime && !inAuthFlow && !inOnboarding) {
      // First-time user with existing session (cold start scenario)
      console.log('[RootLayoutNav] → Redirecting to /onboarding (cold start, first time)');
      router.replace('/onboarding');
    } else {
      console.log('[RootLayoutNav] → No redirect needed');
    }
  }, [session, isLoading, segments, isFirstTime, onboardingLoading]);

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
        name="onboarding"
        options={{
          animation: 'fade',
          gestureEnabled: false,
        }}
      />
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
  const [isFirstTimeUser, setIsFirstTimeUser] = useState<boolean | null>(null);

  useEffect(() => {
    // Check if first-time user to skip loader animation
    // If DEV_RESET_ONBOARDING is true, treat as first-time user (will be reset anyway)
    if (__DEV__ && DEV_RESET_ONBOARDING) {
      setIsFirstTimeUser(true);
    } else {
      AsyncStorage.getItem(STORAGE_KEYS.HAS_COMPLETED_ONBOARDING).then((value) => {
        setIsFirstTimeUser(value !== 'true');
      });
    }
    SplashScreen.hideAsync();
  }, []);

  useEffect(() => {
    if (fontsLoaded && isFirstTimeUser !== null) {
      if (isFirstTimeUser) {
        // First-time user - skip loader, go straight to onboarding animation
        setAppReady(true);
      } else {
        // Returning user - show brief loader
        const timer = setTimeout(() => {
          setAppReady(true);
        }, 1200);
        return () => clearTimeout(timer);
      }
    }
  }, [fontsLoaded, isFirstTimeUser]);

  if (!appReady || isFirstTimeUser === null) {
    // Show loader only for returning users (or blank while checking status)
    return (
      <GestureHandlerRootView style={{ flex: 1, backgroundColor: Brand.background }}>
        <StatusBar style="dark" />
        {isFirstTimeUser === false && (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <Matrix
              rows={7}
              cols={7}
              frames={loader}
              fps={12}
              loop={true}
              autoplay={true}
              size={10}
              gap={6}
              enableHaptics={false}
              palette={{
                on: Colors.gray[800],
                off: Colors.gray[200],
              }}
            />
          </View>
        )}
      </GestureHandlerRootView>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <AuthProvider>
        <OnboardingProvider>
          <StatusBar style="dark" />
          <RootLayoutNav />
        </OnboardingProvider>
      </AuthProvider>
    </GestureHandlerRootView>
  );
}

export default RootLayout;
