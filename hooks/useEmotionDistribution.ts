import { useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { EmotionDistribution } from '@/components/charts/PlutchikWheel';

interface UseEmotionDistributionResult {
  data: EmotionDistribution | null;
  loading: boolean;
  error: string | null;
  fetch: (month?: Date) => Promise<void>;
}

function getMonthRange(month: Date): { startDate: string; endDate: string } {
  const year = month.getFullYear();
  const monthIndex = month.getMonth();

  const firstDay = new Date(year, monthIndex, 1);
  const lastDay = new Date(year, monthIndex + 1, 0);

  return {
    startDate: firstDay.toISOString().split('T')[0],
    endDate: lastDay.toISOString().split('T')[0],
  };
}

export function useEmotionDistribution(): UseEmotionDistributionResult {
  const [data, setData] = useState<EmotionDistribution | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async (month?: Date) => {
    setLoading(true);
    setError(null);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        setError('Not authenticated');
        setLoading(false);
        return;
      }

      let params: { p_user_id: string; p_start_date?: string; p_end_date?: string } = {
        p_user_id: session.user.id,
      };

      if (month) {
        const { startDate, endDate } = getMonthRange(month);
        params.p_start_date = startDate;
        params.p_end_date = endDate;
      }

      const { data: result, error: rpcError } = await supabase.rpc(
        'get_emotion_distribution',
        params
      );

      if (rpcError) throw rpcError;
      setData(result as EmotionDistribution);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch emotion distribution');
    } finally {
      setLoading(false);
    }
  }, []);

  return { data, loading, error, fetch };
}
