import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '@/constants/storage';
import { GoalKey, JOURNALING_GOALS } from '@/types/database';
import { supabase } from '@/lib/supabase';

interface OnboardingContextType {
  isFirstTime: boolean | null;
  isLoading: boolean;
  selectedGoal: GoalKey | null;
  setSelectedGoal: (goal: GoalKey) => void;
  saveGoalToSupabase: () => Promise<boolean>;
  markOnboardingComplete: () => Promise<void>;
  resetOnboarding: () => Promise<void>;
}

const OnboardingContext = createContext<OnboardingContextType>({
  isFirstTime: null,
  isLoading: true,
  selectedGoal: null,
  setSelectedGoal: () => {},
  saveGoalToSupabase: async () => false,
  markOnboardingComplete: async () => {},
  resetOnboarding: async () => {},
});

export function OnboardingProvider({ children }: { children: ReactNode }) {
  const [isFirstTime, setIsFirstTime] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedGoal, setSelectedGoal] = useState<GoalKey | null>(null);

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

  const saveGoalToSupabase = useCallback(async (): Promise<boolean> => {
    if (!selectedGoal) {
      console.error('[OnboardingContext] No goal selected');
      return false;
    }

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        console.error('[OnboardingContext] No authenticated user');
        return false;
      }

      const goal = JOURNALING_GOALS[selectedGoal];
      const { error } = await supabase
        .from('user_goals')
        .upsert({
          user_id: user.id,
          goal_key: selectedGoal,
          entries_per_week: 0, // Deprecated field, kept for DB compatibility
          minutes_per_session: goal.minutesPerSession,
        }, {
          onConflict: 'user_id',
        });

      if (error) {
        console.error('[OnboardingContext] Error saving goal:', error);
        return false;
      }

      console.log('[OnboardingContext] Goal saved successfully:', selectedGoal);
      return true;
    } catch (error) {
      console.error('[OnboardingContext] Error saving goal:', error);
      return false;
    }
  }, [selectedGoal]);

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
    try {
      await AsyncStorage.removeItem(STORAGE_KEYS.HAS_COMPLETED_ONBOARDING);
      setIsFirstTime(true);
      setSelectedGoal(null);
      console.log('[OnboardingContext] Reset onboarding, isFirstTime now true');
    } catch (error) {
      console.error('[OnboardingContext] Error resetting:', error);
    }
  }, []);

  return (
    <OnboardingContext.Provider value={{
      isFirstTime,
      isLoading,
      selectedGoal,
      setSelectedGoal,
      saveGoalToSupabase,
      markOnboardingComplete,
      resetOnboarding,
    }}>
      {children}
    </OnboardingContext.Provider>
  );
}

export const useOnboardingStatus = () => useContext(OnboardingContext);
