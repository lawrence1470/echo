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
import { SafeAreaView } from 'react-native-safe-area-context';

import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Brand, Colors, Typography, Spacing } from '@/constants/theme';
import { AnimatedButton } from '@/components/AnimatedButton';
import { STORAGE_KEYS } from '@/constants/storage';
import { Matrix, loader, pulse } from '@/components/Matrix';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { OnboardingProvider, useOnboardingStatus } from '@/contexts/OnboardingContext';

SplashScreen.preventAutoHideAsync();

// DEV ONLY: Set to true to test onboarding, then set back to false
const DEV_RESET_ONBOARDING = false;
let hasDevReset = false; // Module-level to persist across remounts

function RootLayoutNav() {
  const { session, isLoading } = useAuth();
  const { isFirstTime, isLoading: onboardingLoading, resetOnboarding } = useOnboardingStatus();
  const [isNavigationReady, setIsNavigationReady] = useState(false);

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
    Urbanist_400Regular,
    Urbanist_500Medium,
    Urbanist_600SemiBold,
    Urbanist_700Bold,
  });
  const [appReady, setAppReady] = useState(false);
  const [isFirstTimeUser, setIsFirstTimeUser] = useState<boolean | null>(null);
  const [isExiting, setIsExiting] = useState(false);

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
        // First-time user - wait for Continue button tap (don't auto-proceed)
        // appReady stays false until user taps Continue
      }
      // Returning user - Matrix onComplete callback will set appReady
    }
  }, [fontsLoaded, isFirstTimeUser]);

  const handleContinue = () => {
    // Start fade-out animation, then transition after it completes
    setIsExiting(true);
    setTimeout(() => {
      setAppReady(true);
    }, 300); // Match the FadeOut duration
  };

  if (!appReady || isFirstTimeUser === null) {
    return (
      <GestureHandlerRootView style={{ flex: 1, backgroundColor: Brand.background }}>
        <StatusBar style="dark" />
        {isFirstTimeUser === true && fontsLoaded ? (
          // First-time user: Welcome text + Matrix + Continue button
          // Layout matches onboarding.tsx structure to prevent layout shift
          <Animated.View
            style={{ flex: 1 }}
            exiting={isExiting ? FadeOut.duration(300) : undefined}
          >
            <SafeAreaView style={styles.welcomeContainer}>
              <View style={styles.welcomeContent}>
                {/* Placeholder matching onboarding header + step indicator height */}
                <View style={styles.welcomeHeaderPlaceholder} />

                {/* Content Area - matches onboarding contentArea */}
                <View style={styles.welcomeContentArea}>
                  <Animated.Text
                    entering={FadeIn.delay(400).duration(400)}
                    style={styles.welcomeTitle}
                  >
                    Welcome to Echo
                  </Animated.Text>
                  <View style={{ marginTop: Spacing['2xl'] }}>
                    <Matrix
                      rows={7}
                      cols={7}
                      frames={pulse}
                      fps={6}
                      loop={true}
                      autoplay={true}
                      size={12}
                      gap={8}
                      enableHaptics={true}
                      palette={{
                        on: Colors.gray[800],
                        off: Colors.gray[200],
                      }}
                    />
                  </View>
                </View>

                {/* Bottom Nav - matches onboarding bottomNav */}
                <Animated.View entering={FadeIn.delay(800).duration(400)} style={styles.welcomeBottomNav}>
                  <AnimatedButton
                    idleText="Continue"
                    loadingText="Loading"
                    successText="Let's go"
                    onPress={async () => {}}
                    onSuccess={handleContinue}
                  />
                </Animated.View>
              </View>
            </SafeAreaView>
          </Animated.View>
        ) : isFirstTimeUser === false ? (
          // Returning user: welcome back + pulse animation, proceeds after one loop
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <Animated.Text
              entering={FadeIn.delay(200).duration(400)}
              style={styles.welcomeTitle}
            >
              Welcome back to Echo
            </Animated.Text>
            <View style={{ marginTop: Spacing['2xl'] }}>
              <Matrix
                rows={7}
                cols={7}
                frames={pulse}
                fps={6}
                loop={false}
                autoplay={true}
                size={12}
                gap={8}
                enableHaptics={true}
                onComplete={() => setAppReady(true)}
                palette={{
                  on: Colors.gray[800],
                  off: Colors.gray[200],
                }}
              />
            </View>
          </View>
        ) : null}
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

const styles = StyleSheet.create({
  // Welcome screen styles - match onboarding.tsx layout
  welcomeContainer: {
    flex: 1,
    backgroundColor: Brand.background,
  },
  welcomeContent: {
    flex: 1,
    paddingHorizontal: Spacing.lg,
  },
  welcomeHeaderPlaceholder: {
    // Matches onboarding header (40 + paddingTop) + stepIndicator (paddingTop + dots)
    height: 40 + Spacing.sm + Spacing.lg + 8 + Spacing.lg,
  },
  welcomeContentArea: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  welcomeTitle: {
    fontFamily: Typography.family.bold,
    fontSize: Typography.size['3xl'],
    color: Colors.gray[800],
    textAlign: 'center',
  },
  welcomeBottomNav: {
    paddingBottom: Spacing.xl,
    paddingTop: Spacing.lg,
    alignItems: 'center',
  },
});

export default RootLayout;
