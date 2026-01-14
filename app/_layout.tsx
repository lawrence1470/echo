import { Stack, useRouter, useSegments, useNavigationContainerRef } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import {
  useFonts,
  SpaceGrotesk_400Regular,
  SpaceGrotesk_500Medium,
  SpaceGrotesk_600SemiBold,
  SpaceGrotesk_700Bold,
} from '@expo-google-fonts/space-grotesk';
import {
  Exo2_500Medium,
  Exo2_600SemiBold,
  Exo2_700Bold,
} from '@expo-google-fonts/exo-2';
import {
  SpaceMono_400Regular,
  SpaceMono_700Bold,
} from '@expo-google-fonts/space-mono';
import { useEffect, useState } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { View, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Brand } from '@/constants/theme';
import { STORAGE_KEYS } from '@/constants/storage';
import { MatrixSplash } from '@/components/MatrixSplash';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { OnboardingProvider, useOnboardingStatus } from '@/contexts/OnboardingContext';
import { initSentry, navigationIntegration, identifyUser, clearUser, Sentry } from '@/lib/sentry';

// Initialize Sentry before app renders
initSentry();

SplashScreen.preventAutoHideAsync();

// DEV ONLY: Set to true to test onboarding, then set back to false
const DEV_RESET_ONBOARDING = false;
let hasDevReset = false; // Module-level to persist across remounts

function RootLayoutNav() {
  const { session, isLoading } = useAuth();
  const { isFirstTime, isLoading: onboardingLoading, resetOnboarding } = useOnboardingStatus();
  const [isNavigationReady, setIsNavigationReady] = useState(false);
  const navigationRef = useNavigationContainerRef();

  // Register navigation container with Sentry for route tracking
  useEffect(() => {
    if (navigationRef) {
      navigationIntegration.registerNavigationContainer(navigationRef);
    }
  }, [navigationRef]);

  // Identify user in Sentry when session changes
  useEffect(() => {
    if (session?.user) {
      identifyUser(session.user.id, session.user.email);
    } else if (!isLoading) {
      clearUser();
    }
  }, [session, isLoading]);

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

    // Mark navigation as ready after a brief delay for navigation to complete
    const timer = setTimeout(() => setIsNavigationReady(true), 50);
    return () => clearTimeout(timer);
  }, [session, isLoading, segments, isFirstTime, onboardingLoading]);

  return (
    <View style={{ flex: 1, backgroundColor: Brand.background }}>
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
      {/* Overlay to hide flash during initial navigation */}
      {!isNavigationReady && (
        <View
          style={{
            ...StyleSheet.absoluteFillObject,
            backgroundColor: Brand.background,
          }}
        />
      )}
    </View>
  );
}

function RootLayout() {
  const [fontsLoaded] = useFonts({
    SpaceGrotesk_400Regular,
    SpaceGrotesk_500Medium,
    SpaceGrotesk_600SemiBold,
    SpaceGrotesk_700Bold,
    Exo2_500Medium,
    Exo2_600SemiBold,
    Exo2_700Bold,
    SpaceMono_400Regular,
    SpaceMono_700Bold,
  });
  const [appReady, setAppReady] = useState(false);
  const [isFirstTimeUser, setIsFirstTimeUser] = useState<boolean | null>(null);

  useEffect(() => {
    // Check if first-time user to decide whether to show MatrixSplash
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
        // First-time user: skip splash, go straight to auth → onboarding
        setAppReady(true);
      }
      // Returning user: MatrixSplash onFinish will set appReady
    }
  }, [fontsLoaded, isFirstTimeUser]);

  if (!appReady || isFirstTimeUser === null) {
    return (
      <GestureHandlerRootView style={{ flex: 1, backgroundColor: Brand.background }}>
        <StatusBar style="dark" />
        {isFirstTimeUser === false && fontsLoaded ? (
          // Returning user: MatrixSplash 3x3 grid animation
          <MatrixSplash duration={3000} onFinish={() => setAppReady(true)} />
        ) : (
          // Loading or first-time user: just show background
          <View style={{ flex: 1, backgroundColor: Brand.background }} />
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

export default Sentry.wrap(RootLayout);
