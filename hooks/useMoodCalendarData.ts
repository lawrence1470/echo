import { useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';

export interface DayMoodData {
  date: string;
  score: number | null;
  entryCount: number;
}

interface UseMoodCalendarDataResult {
  data: DayMoodData[];
  loading: boolean;
  error: string | null;
  fetch: (month: Date) => Promise<void>;
}

function getMonthRange(month: Date): { startDate: string; endDate: string } {
  const year = month.getFullYear();
  const monthIndex = month.getMonth();

  // Get first day of month
  const firstDay = new Date(year, monthIndex, 1);
  // Get last day of month
  const lastDay = new Date(year, monthIndex + 1, 0);

  // Extend to include previous month days shown in calendar
  const startDayOfWeek = firstDay.getDay();
  const calendarStart = new Date(firstDay);
  calendarStart.setDate(calendarStart.getDate() - startDayOfWeek);

  // Extend to include next month days shown in calendar
  const endDayOfWeek = lastDay.getDay();
  const calendarEnd = new Date(lastDay);
  calendarEnd.setDate(calendarEnd.getDate() + (6 - endDayOfWeek));

  return {
    startDate: calendarStart.toISOString().split('T')[0],
    endDate: calendarEnd.toISOString().split('T')[0],
  };
}

export function useMoodCalendarData(): UseMoodCalendarDataResult {
  const [data, setData] = useState<DayMoodData[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async (month: Date) => {
    setLoading(true);
    setError(null);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        setError('Not authenticated');
        setLoading(false);
        return;
      }

      const { startDate, endDate } = getMonthRange(month);

      const { data: result, error: rpcError } = await supabase.rpc(
        'get_mood_calendar_data',
        {
          p_user_id: session.user.id,
          p_start_date: startDate,
          p_end_date: endDate,
        }
      );

      if (rpcError) throw rpcError;
      setData((result as unknown as DayMoodData[]) || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch calendar data');
    } finally {
      setLoading(false);
    }
  }, []);

  return { data, loading, error, fetch };
}
