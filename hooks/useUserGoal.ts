import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { GoalKey, JOURNALING_GOALS } from '@/types/database';

interface UserGoal {
  goalKey: GoalKey;
  minutesPerSession: number;
}

interface UseUserGoalReturn {
  goal: UserGoal | null;
  isLoading: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
}

export function useUserGoal(): UseUserGoalReturn {
  const [goal, setGoal] = useState<UserGoal | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchGoal = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setGoal(null);
        return;
      }

      const { data, error: fetchError } = await supabase
        .from('user_goals')
        .select('goal_key, minutes_per_session')
        .eq('user_id', user.id)
        .single();

      if (fetchError) {
        // No goal set yet - not an error, just return null
        if (fetchError.code === 'PGRST116') {
          setGoal(null);
          return;
        }
        throw fetchError;
      }

      if (data) {
        setGoal({
          goalKey: data.goal_key as GoalKey,
          minutesPerSession: data.minutes_per_session,
        });
      }
    } catch (err) {
      console.error('[useUserGoal] Error fetching goal:', err);
      setError(err instanceof Error ? err : new Error('Failed to fetch goal'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchGoal();
  }, [fetchGoal]);

  return {
    goal,
    isLoading,
    error,
    refetch: fetchGoal,
  };
}
