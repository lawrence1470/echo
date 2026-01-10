import React, { useEffect } from 'react';
import { TouchableOpacity, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { useSpeechInput } from './SpeechInputContext';
import { Colors } from '@/constants/theme';

const BUTTON_SIZE = 44;

export function SpeechInputCancelButton() {
  const { isRecording, isTranscribing, onCancel } = useSpeechInput();

  const opacity = useSharedValue(0);
  const scale = useSharedValue(0.8);

  // Show/hide based on recording state
  useEffect(() => {
    if (isRecording && !isTranscribing) {
      opacity.value = withTiming(1, { duration: 200, easing: Easing.out(Easing.ease) });
      scale.value = withTiming(1, { duration: 200, easing: Easing.out(Easing.ease) });
    } else {
      opacity.value = withTiming(0, { duration: 150, easing: Easing.in(Easing.ease) });
      scale.value = withTiming(0.8, { duration: 150, easing: Easing.in(Easing.ease) });
    }
  }, [isRecording, isTranscribing]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onCancel();
  };

  // Don't render if not recording
  if (!isRecording || isTranscribing) {
    return null;
  }

  return (
    <Animated.View style={animatedStyle}>
      <TouchableOpacity
        onPress={handlePress}
        activeOpacity={0.7}
        style={styles.button}
        accessibilityLabel="Cancel recording"
        accessibilityRole="button"
      >
        <Ionicons name="close" size={20} color={Colors.gray[800]} />
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  button: {
    width: BUTTON_SIZE,
    height: BUTTON_SIZE,
    borderRadius: BUTTON_SIZE / 2,
    backgroundColor: Colors.gray[100],
    borderWidth: 1,
    borderColor: Colors.gray[200],
    alignItems: 'center',
    justifyContent: 'center',
  },
});
