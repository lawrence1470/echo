import { useState, useCallback, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { Sentry } from '@/lib/sentry';

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL;

export interface SearchResult {
  id: string;
  title: string;
  transcription: string;
  sentiment_label: string | null;
  sentiment_emotions: Array<{ emotion: string; confidence: number }> | null;
  created_at: string;
  combined_score: number;
  emotion_match?: boolean;
}

interface SearchResponse {
  results: SearchResult[];
  detectedEmotions: string[];
  searchType: 'hybrid' | 'semantic';
}

interface UseSearchReturn {
  search: (query: string, limit?: number) => Promise<SearchResult[]>;
  clearResults: () => void;
  results: SearchResult[];
  detectedEmotions: string[];
  isLoading: boolean;
  error: string | null;
}

/**
 * Hook for searching diary entries with semantic understanding
 *
 * Supports natural language queries like:
 * - "when I felt anxious about work"
 * - "happy moments with friends"
 * - "sad about the breakup"
 */
export function useSearch(): UseSearchReturn {
  const { session } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [detectedEmotions, setDetectedEmotions] = useState<string[]>([]);

  // Abort controller for cancelling in-flight requests
  const abortControllerRef = useRef<AbortController | null>(null);

  const search = useCallback(async (query: string, limit = 10): Promise<SearchResult[]> => {
    // Cancel any in-flight request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    if (!session?.access_token) {
      setError('Not authenticated');
      return [];
    }

    const trimmedQuery = query.trim();
    if (!trimmedQuery) {
      setResults([]);
      setDetectedEmotions([]);
      setError(null);
      return [];
    }

    // Create new abort controller
    abortControllerRef.current = new AbortController();

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(`${SUPABASE_URL}/functions/v1/search-entries`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query: trimmedQuery,
          limit,
        }),
        signal: abortControllerRef.current.signal,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `Search failed: ${response.status}`);
      }

      const data: SearchResponse = await response.json();

      setResults(data.results || []);
      setDetectedEmotions(data.detectedEmotions || []);

      console.log(`🔍 Search completed: "${trimmedQuery}" -> ${data.results?.length || 0} results, emotions: ${data.detectedEmotions?.join(', ') || 'none'}`);

      return data.results || [];
    } catch (err) {
      // Don't treat abort as an error
      if (err instanceof Error && err.name === 'AbortError') {
        return [];
      }

      const message = err instanceof Error ? err.message : 'Search failed';
      console.error('🔍 Search error:', err);

      Sentry.captureException(err, {
        tags: { feature: 'search', action: 'search_entries' },
        extra: { query: trimmedQuery, limit },
      });

      setError(message);
      return [];
    } finally {
      setIsLoading(false);
      abortControllerRef.current = null;
    }
  }, [session?.access_token]);

  const clearResults = useCallback(() => {
    // Cancel any in-flight request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }

    setResults([]);
    setDetectedEmotions([]);
    setError(null);
  }, []);

  return {
    search,
    clearResults,
    results,
    detectedEmotions,
    isLoading,
    error,
  };
}
