import { useState, useCallback, useRef } from 'react';

interface ConversationalSessionState {
  /** All transcriptions in the current session */
  transcriptions: string[];
  /** Current follow-up question from Orb */
  currentFollowUp: string | null;
  /** Whether the user has reached their session goal */
  hasReachedGoal: boolean;
  /** Timestamp when session started */
  sessionStartTime: number;
}

interface UseConversationalSessionReturn {
  /** Current session state */
  state: ConversationalSessionState;
  /** Add a new transcription to the session */
  addTranscription: (text: string) => void;
  /** Set the current follow-up question */
  setFollowUp: (question: string | null) => void;
  /** Check if user has reached their goal and update state */
  checkGoalProgress: (currentDurationMs: number, goalDurationMs: number) => boolean;
  /** Get the last N transcriptions for context */
  getRecentTranscriptions: (count?: number) => string[];
  /** Reset the session state */
  reset: () => void;
}

const initialState: ConversationalSessionState = {
  transcriptions: [],
  currentFollowUp: null,
  hasReachedGoal: false,
  sessionStartTime: Date.now(),
};

export function useConversationalSession(): UseConversationalSessionReturn {
  const [state, setState] = useState<ConversationalSessionState>(initialState);
  const stateRef = useRef(state);
  stateRef.current = state;

  const addTranscription = useCallback((text: string) => {
    if (!text.trim()) return;
    setState((prev) => ({
      ...prev,
      transcriptions: [...prev.transcriptions, text.trim()],
    }));
  }, []);

  const setFollowUp = useCallback((question: string | null) => {
    setState((prev) => ({
      ...prev,
      currentFollowUp: question,
    }));
  }, []);

  const checkGoalProgress = useCallback(
    (currentDurationMs: number, goalDurationMs: number): boolean => {
      const reached = currentDurationMs >= goalDurationMs;
      setState((prev) => ({
        ...prev,
        hasReachedGoal: reached,
      }));
      return reached;
    },
    []
  );

  const getRecentTranscriptions = useCallback(
    (count = 3): string[] => {
      return stateRef.current.transcriptions.slice(-count);
    },
    []
  );

  const reset = useCallback(() => {
    setState({
      ...initialState,
      sessionStartTime: Date.now(),
    });
  }, []);

  return {
    state,
    addTranscription,
    setFollowUp,
    checkGoalProgress,
    getRecentTranscriptions,
    reset,
  };
}
