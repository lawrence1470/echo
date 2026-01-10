import { TouchableOpacity, View, Text, StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, withTiming, Easing } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { Brand, Typography, Spacing, Shadows, Colors } from '@/constants/theme';

const PILL_WIDTH = 88;
const PILL_HEIGHT = 44;
const DOT_SIZE = 28;
const PADDING = 8;

interface RecordToggleProps {
  isRecording: boolean;
  duration: number;
  onToggle: () => void;
  disabled?: boolean;
}

export default function RecordToggle({ isRecording, duration, onToggle, disabled = false }: RecordToggleProps) {
  const formatDuration = (ms: number) => {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const handlePress = () => {
    console.log('🔴 RecordToggle pressed, disabled:', disabled);
    if (disabled) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onToggle();
  };

  // Smooth glide animation - dot slides left to right when recording
  const dotAnimatedStyle = useAnimatedStyle(() => {
    return {
      transform: [
        {
          translateX: withTiming(
            isRecording ? PILL_WIDTH - DOT_SIZE - PADDING * 2 : 0,
            {
              duration: 300,
              easing: Easing.bezier(0.4, 0.0, 0.2, 1), // Material Design ease-out
            }
          ),
        },
      ],
    };
  }, [isRecording]);

  return (
    <View style={styles.container}>
      {/* Labels above the pill */}
      <View style={styles.labelContainer}>
        <Text style={styles.timer}>{formatDuration(duration)}</Text>
        <Text style={styles.label}>{isRecording ? 'Stop' : 'Record'}</Text>
      </View>

      {/* Horizontal pill toggle */}
      <TouchableOpacity
        onPress={handlePress}
        disabled={disabled}
        activeOpacity={0.7}
        hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
        style={[
          styles.pill,
          disabled && styles.pillDisabled,
        ]}
      >
        <Animated.View style={[styles.dot, disabled && styles.dotDisabled, dotAnimatedStyle]} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: Spacing.md,
  },
  labelContainer: {
    alignItems: 'center',
  },
  timer: {
    fontFamily: Typography.family.semibold,
    fontSize: Typography.size['2xl'],
    color: Colors.gray[900], // anti-flash-white for emphasis
  },
  label: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.base,
    color: Brand.textMuted,
    marginTop: Spacing.xs,
  },
  pill: {
    width: PILL_WIDTH,
    height: PILL_HEIGHT,
    borderRadius: PILL_HEIGHT / 2,
    backgroundColor: Colors.white,
    padding: PADDING,
    justifyContent: 'center',
    ...Shadows.md,
  },
  pillPressed: {
    transform: [{ scale: 0.96 }],
  },
  dot: {
    width: DOT_SIZE,
    height: DOT_SIZE,
    borderRadius: DOT_SIZE / 2,
    backgroundColor: Colors.error,
  },
  pillDisabled: {
    opacity: 0.5,
  },
  dotDisabled: {
    backgroundColor: Colors.gray[500],
  },
});
