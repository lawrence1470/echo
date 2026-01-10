import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withRepeat,
  withSequence,
  withDelay,
  Easing,
  interpolate,
} from 'react-native-reanimated';
import { useSpeechInput } from './SpeechInputContext';
import { Colors, Typography, Spacing } from '@/constants/theme';

interface SpeechInputPreviewProps {
  placeholder?: string;
}

export function SpeechInputPreview({ placeholder = 'Recording...' }: SpeechInputPreviewProps) {
  const { isRecording, isTranscribing, durationMillis } = useSpeechInput();

  const opacity = useSharedValue(0);
  const scale = useSharedValue(0.95);

  // Animated dots for transcribing state
  const dot1 = useSharedValue(0);
  const dot2 = useSharedValue(0);
  const dot3 = useSharedValue(0);

  // Show/hide preview
  useEffect(() => {
    if (isRecording || isTranscribing) {
      opacity.value = withTiming(1, { duration: 200, easing: Easing.out(Easing.ease) });
      scale.value = withTiming(1, { duration: 200, easing: Easing.out(Easing.ease) });
    } else {
      opacity.value = withTiming(0, { duration: 150, easing: Easing.in(Easing.ease) });
      scale.value = withTiming(0.95, { duration: 150, easing: Easing.in(Easing.ease) });
    }
  }, [isRecording, isTranscribing]);

  // Typing animation for transcribing dots
  useEffect(() => {
    if (isTranscribing) {
      dot1.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 150 }),
          withDelay(750, withTiming(0, { duration: 150 }))
        ),
        -1,
        false
      );
      dot2.value = withDelay(
        300,
        withRepeat(
          withSequence(
            withTiming(1, { duration: 150 }),
            withDelay(750, withTiming(0, { duration: 150 }))
          ),
          -1,
          false
        )
      );
      dot3.value = withDelay(
        600,
        withRepeat(
          withSequence(
            withTiming(1, { duration: 150 }),
            withDelay(750, withTiming(0, { duration: 150 }))
          ),
          -1,
          false
        )
      );
    } else {
      dot1.value = withTiming(0, { duration: 100 });
      dot2.value = withTiming(0, { duration: 100 });
      dot3.value = withTiming(0, { duration: 100 });
    }
  }, [isTranscribing]);

  const containerStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  const dot1Style = useAnimatedStyle(() => ({
    opacity: dot1.value,
    transform: [{ scale: interpolate(dot1.value, [0, 1], [0.5, 1]) }],
  }));

  const dot2Style = useAnimatedStyle(() => ({
    opacity: dot2.value,
    transform: [{ scale: interpolate(dot2.value, [0, 1], [0.5, 1]) }],
  }));

  const dot3Style = useAnimatedStyle(() => ({
    opacity: dot3.value,
    transform: [{ scale: interpolate(dot3.value, [0, 1], [0.5, 1]) }],
  }));

  const formatDuration = (ms: number) => {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  if (!isRecording && !isTranscribing) {
    return null;
  }

  return (
    <Animated.View style={[styles.container, containerStyle]}>
      {isTranscribing ? (
        <View style={styles.transcribingRow}>
          <Text style={styles.subtitle}>Transcribing</Text>
          <View style={styles.dotsContainer}>
            <Animated.Text style={[styles.dot, dot1Style]}>.</Animated.Text>
            <Animated.Text style={[styles.dot, dot2Style]}>.</Animated.Text>
            <Animated.Text style={[styles.dot, dot3Style]}>.</Animated.Text>
          </View>
        </View>
      ) : (
        <>
          <Text style={styles.timer}>{formatDuration(durationMillis)}</Text>
          <Text style={styles.subtitle}>{placeholder}</Text>
        </>
      )}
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
  transcribingRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dotsContainer: {
    flexDirection: 'row',
    width: 20,
    marginLeft: 2,
  },
  dot: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.base,
    color: Colors.gray[500],
  },
});
