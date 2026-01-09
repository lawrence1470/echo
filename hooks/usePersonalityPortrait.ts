import { useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { PersonalityPortrait, GetPortraitResponse } from '@/types/database';

interface UsePersonalityPortraitResult {
  portrait: PersonalityPortrait | null;
  loading: boolean;
  error: string | null;
  insufficientData: boolean;
  minimumEntriesNeeded: number;
  currentEntryCount: number;
  message: string | null;
  fetch: () => Promise<void>;
  refresh: () => Promise<void>;
}

export function usePersonalityPortrait(): UsePersonalityPortraitResult {
  const [portrait, setPortrait] = useState<PersonalityPortrait | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [insufficientData, setInsufficientData] = useState(false);
  const [minimumEntriesNeeded, setMinimumEntriesNeeded] = useState(5);
  const [currentEntryCount, setCurrentEntryCount] = useState(0);
  const [message, setMessage] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        setError('Not authenticated');
        setLoading(false);
        return;
      }

      const response = await supabase.functions.invoke<GetPortraitResponse>('get-portrait', {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (response.error) {
        throw new Error(response.error.message);
      }

      const data = response.data;
      if (!data) {
        throw new Error('No response from portrait service');
      }

      if (!data.success) {
        throw new Error(data.error || 'Failed to fetch portrait');
      }

      setPortrait(data.portrait);
      setInsufficientData(data.insufficient_data);
      setMinimumEntriesNeeded(data.minimum_entries_needed);
      setCurrentEntryCount(data.current_entry_count);
      setMessage(data.message || null);

    } catch (err) {
      // Silently handle errors when portrait system isn't set up yet
      // This is expected if the personality tables haven't been created
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch portrait';
      if (errorMessage.includes('non-2xx') || errorMessage.includes('relation') || errorMessage.includes('does not exist')) {
        // Portrait system not set up - this is fine, just show insufficient data state
        setInsufficientData(true);
        setCurrentEntryCount(0);
      } else {
        console.error('Portrait fetch error:', err);
        setError(errorMessage);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const refresh = useCallback(async () => {
    // Simply re-fetch
    await fetch();
  }, [fetch]);

  return {
    portrait,
    loading,
    error,
    insufficientData,
    minimumEntriesNeeded,
    currentEntryCount,
    message,
    fetch,
    refresh,
  };
}
