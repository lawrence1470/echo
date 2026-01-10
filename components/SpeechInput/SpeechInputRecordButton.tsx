import React, { useEffect } from 'react';
import { TouchableOpacity, StyleSheet, ActivityIndicator, View } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withRepeat,
  withSequence,
  Easing,
  interpolateColor,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { useSpeechInput } from './SpeechInputContext';
import { Colors, Shadows } from '@/constants/theme';

const BUTTON_SIZE = 64;

export function SpeechInputRecordButton() {
  const { isRecording, isTranscribing, disabled, onStart, onStop } = useSpeechInput();

  const scale = useSharedValue(1);
  const colorProgress = useSharedValue(0);

  // Handle state changes
  useEffect(() => {
    if (isRecording) {
      // Pulse animation while recording
      scale.value = withRepeat(
        withSequence(
          withTiming(1.05, { duration: 750, easing: Easing.inOut(Easing.ease) }),
          withTiming(1.0, { duration: 750, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        true
      );
      colorProgress.value = withTiming(1, { duration: 200 });
    } else if (isTranscribing) {
      scale.value = withTiming(1, { duration: 150 });
      colorProgress.value = withTiming(2, { duration: 200 });
    } else {
      scale.value = withTiming(1, { duration: 150 });
      colorProgress.value = withTiming(0, { duration: 200 });
    }
  }, [isRecording, isTranscribing]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    backgroundColor: interpolateColor(
      colorProgress.value,
      [0, 1, 2],
      [Colors.white, Colors.gray[800], Colors.gray[200]]
    ),
  }));

  const handlePress = () => {
    if (disabled || isTranscribing) return;

    Haptics.impactAsync(
      isRecording ? Haptics.ImpactFeedbackStyle.Light : Haptics.ImpactFeedbackStyle.Medium
    );

    if (isRecording) {
      onStop();
    } else {
      onStart();
    }
  };

  const renderIcon = () => {
    if (isTranscribing) {
      return <ActivityIndicator size="small" color={Colors.gray[500]} />;
    }

    if (isRecording) {
      // Stop icon (filled square)
      return (
        <View style={styles.stopIcon} />
      );
    }

    // Mic icon
    return <Ionicons name="mic" size={28} color={Colors.black} />;
  };

  return (
    <TouchableOpacity
      onPress={handlePress}
      disabled={disabled || isTranscribing}
      activeOpacity={0.8}
      accessibilityLabel={isRecording ? 'Stop recording' : 'Start recording'}
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled || isTranscribing, busy: isTranscribing }}
    >
      <Animated.View style={[styles.button, animatedStyle, disabled && styles.buttonDisabled]}>
        {renderIcon()}
      </Animated.View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    width: BUTTON_SIZE,
    height: BUTTON_SIZE,
    borderRadius: BUTTON_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.md,
  },
  buttonDisabled: {
    backgroundColor: Colors.gray[300],
    opacity: 0.5,
  },
  stopIcon: {
    width: 20,
    height: 20,
    borderRadius: 4,
    backgroundColor: Colors.black,
  },
});
