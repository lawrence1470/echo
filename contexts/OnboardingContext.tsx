import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '@/constants/storage';

interface OnboardingContextType {
  isFirstTime: boolean | null;
  isLoading: boolean;
  markOnboardingComplete: () => Promise<void>;
  resetOnboarding: () => Promise<void>;
}

const OnboardingContext = createContext<OnboardingContextType>({
  isFirstTime: null,
  isLoading: true,
  markOnboardingComplete: async () => {},
  resetOnboarding: async () => {},
});

export function OnboardingProvider({ children }: { children: ReactNode }) {
  const [isFirstTime, setIsFirstTime] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const checkOnboardingStatus = async () => {
      try {
        const value = await AsyncStorage.getItem(STORAGE_KEYS.HAS_COMPLETED_ONBOARDING);
        setIsFirstTime(value !== 'true');
        console.log('[OnboardingContext] Initial status:', value !== 'true' ? 'first time' : 'returning user');
      } catch (error) {
        console.error('[OnboardingContext] Error checking status:', error);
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
      console.log('[OnboardingContext] Marked complete, isFirstTime now false');
    } catch (error) {
      console.error('[OnboardingContext] Error marking complete:', error);
    }
  }, []);

  const resetOnboarding = useCallback(async () => {
    if (__DEV__) {
      try {
        await AsyncStorage.removeItem(STORAGE_KEYS.HAS_COMPLETED_ONBOARDING);
        setIsFirstTime(true);
        console.log('[OnboardingContext] Reset for development, isFirstTime now true');
      } catch (error) {
        console.error('[OnboardingContext] Error resetting:', error);
      }
    }
  }, []);

  return (
    <OnboardingContext.Provider value={{ isFirstTime, isLoading, markOnboardingComplete, resetOnboarding }}>
      {children}
    </OnboardingContext.Provider>
  );
}

export const useOnboardingStatus = () => useContext(OnboardingContext);
