import { useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '@/constants/storage';

interface OnboardingStatus {
  /** null = loading, true = first time, false = returning user */
  isFirstTime: boolean | null;
  isLoading: boolean;
  markOnboardingComplete: () => Promise<void>;
  /** Development only: reset onboarding state */
  resetOnboarding: () => Promise<void>;
}

export function useOnboardingStatus(): OnboardingStatus {
  const [isFirstTime, setIsFirstTime] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const checkOnboardingStatus = async () => {
      try {
        const value = await AsyncStorage.getItem(STORAGE_KEYS.HAS_COMPLETED_ONBOARDING);
        // If value is 'true', user has completed onboarding (not first time)
        // If value is null, user hasn't completed onboarding (first time)
        setIsFirstTime(value !== 'true');
      } catch (error) {
        console.error('[useOnboardingStatus] Error checking status:', error);
        // Default to not first time on error to avoid blocking users
        setIsFirstTime(false);
      } finally {
        setIsLoading(false);
      }
    };

    checkOnboardingStatus();
  }, []);

  const markOnboardingComplete = useCallback(async () => {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.HAS_COMPLETED_ONBOARDING, 'true');
      setIsFirstTime(false);
    } catch (error) {
      console.error('[useOnboardingStatus] Error marking complete:', error);
    }
  }, []);

  const resetOnboarding = useCallback(async () => {
    if (__DEV__) {
      try {
        await AsyncStorage.removeItem(STORAGE_KEYS.HAS_COMPLETED_ONBOARDING);
        setIsFirstTime(true);
        console.log('[useOnboardingStatus] Onboarding reset for development');
      } catch (error) {
        console.error('[useOnboardingStatus] Error resetting:', error);
      }
    }
  }, []);

  return {
    isFirstTime,
    isLoading,
    markOnboardingComplete,
    resetOnboarding,
  };
}
