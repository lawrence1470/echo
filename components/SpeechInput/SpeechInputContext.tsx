import { createContext, useContext } from 'react';

export interface SpeechInputContextValue {
  isRecording: boolean;
  isTranscribing: boolean;
  durationMillis: number;
  disabled: boolean;
  onStart: () => void;
  onStop: () => void;
  onCancel: () => void;
}

export const SpeechInputContext = createContext<SpeechInputContextValue | null>(null);

export function useSpeechInput() {
  const context = useContext(SpeechInputContext);
  if (!context) {
    throw new Error('useSpeechInput must be used within a SpeechInput component');
  }
  return context;
}
