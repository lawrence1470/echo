import React, { useEffect } from 'react';
import { Text, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { useSpeechInput } from './SpeechInputContext';
import { Colors, Typography, Spacing } from '@/constants/theme';

interface SpeechInputPreviewProps {
  placeholder?: string;
}

/**
 * SpeechInputPreview - Only shows recording state with timer.
 * Transcribing/thinking states are handled by OrbResponse component.
 */
export function SpeechInputPreview({ placeholder = 'Recording...' }: SpeechInputPreviewProps) {
  const { isRecording, durationMillis } = useSpeechInput();

  const opacity = useSharedValue(0);
  const scale = useSharedValue(0.95);

  // Show/hide preview - only for recording state
  useEffect(() => {
    if (isRecording) {
      opacity.value = withTiming(1, { duration: 200, easing: Easing.out(Easing.ease) });
      scale.value = withTiming(1, { duration: 200, easing: Easing.out(Easing.ease) });
    } else {
      opacity.value = withTiming(0, { duration: 150, easing: Easing.in(Easing.ease) });
      scale.value = withTiming(0.95, { duration: 150, easing: Easing.in(Easing.ease) });
    }
  }, [isRecording]);

  const containerStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  const formatDuration = (ms: number) => {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  if (!isRecording) {
    return null;
  }

  return (
    <Animated.View style={[styles.container, containerStyle]}>
      <Text style={styles.timer}>{formatDuration(durationMillis)}</Text>
      <Text style={styles.subtitle}>{placeholder}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  timer: {
    fontFamily: Typography.family.semibold,
    fontSize: Typography.size['2xl'],
    color: Colors.gray[900],
  },
  subtitle: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.base,
    color: Colors.gray[500],
    marginTop: Spacing.xs,
  },
});
