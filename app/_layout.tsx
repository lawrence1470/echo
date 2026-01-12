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

import { Brand } from '@/constants/theme';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { Preloader } from '@/components/Preloader';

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

export default RootLayout;
