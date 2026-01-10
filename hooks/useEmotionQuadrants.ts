import { useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';

type Period = 'week' | 'month' | 'all';

interface QuadrantStats {
  count: number;
  total_confidence: number;
  avg_confidence: number;
}

export interface EmotionQuadrantData {
  period: Period;
  total_entries: number;
  entries_with_emotions: number;
  quadrants: {
    positive_energized?: QuadrantStats;
    positive_calm?: QuadrantStats;
    negative_energized?: QuadrantStats;
    negative_calm?: QuadrantStats;
  };
}

interface UseEmotionQuadrantsResult {
  data: EmotionQuadrantData | null;
  loading: boolean;
  error: string | null;
  fetch: (period?: Period) => Promise<void>;
}

export function useEmotionQuadrants(): UseEmotionQuadrantsResult {
  const [data, setData] = useState<EmotionQuadrantData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async (period: Period = 'week') => {
    setLoading(true);
    setError(null);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        setError('Not authenticated');
        setLoading(false);
        return;
      }

      const { data: result, error: rpcError } = await supabase.rpc(
        'get_emotion_quadrant_data',
        {
          p_user_id: session.user.id,
          p_period: period,
        }
      );

      if (rpcError) throw rpcError;
      setData(result as unknown as EmotionQuadrantData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch data');
    } finally {
      setLoading(false);
    }
  }, []);

  return { data, loading, error, fetch };
}
