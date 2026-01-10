import React, { useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import { SpeechInputContext, SpeechInputContextValue } from './SpeechInputContext';
import { Spacing } from '@/constants/theme';

interface SpeechInputProps {
  isRecording: boolean;
  isTranscribing: boolean;
  durationMillis: number;
  onStart: () => void;
  onStop: () => void;
  onCancel: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}

export function SpeechInput({
  isRecording,
  isTranscribing,
  durationMillis,
  onStart,
  onStop,
  onCancel,
  disabled = false,
  children,
}: SpeechInputProps) {
  const contextValue = useMemo<SpeechInputContextValue>(
    () => ({
      isRecording,
      isTranscribing,
      durationMillis,
      disabled,
      onStart,
      onStop,
      onCancel,
    }),
    [isRecording, isTranscribing, durationMillis, disabled, onStart, onStop, onCancel]
  );

  return (
    <SpeechInputContext.Provider value={contextValue}>
      <View style={styles.container}>{children}</View>
    </SpeechInputContext.Provider>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: Spacing.lg,
  },
});
