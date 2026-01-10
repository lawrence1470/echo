import * as React from 'react';
import { View, StyleSheet } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  interpolate,
  interpolateColor,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { Typography, Colors } from '@/constants/theme';

type ViewToggleProps = {
  onValueChange: (value: 'week' | 'month') => void;
  value: 'week' | 'month';
  disabled?: boolean;
};

const PILL_WIDTH = 56;
const PILL_HEIGHT = 28;
const TOGGLE_WIDTH = PILL_WIDTH * 2;
const PADDING = 2;

export function ViewToggle({
  onValueChange,
  value,
  disabled = false,
}: ViewToggleProps) {
  const isMonth = value === 'month';
  const animationValue = useSharedValue(isMonth ? 1 : 0);
  const bgAnimation = useSharedValue(isMonth ? 1 : 0);

  // Sync animation when value prop changes externally
  React.useEffect(() => {
    animationValue.value = withTiming(isMonth ? 1 : 0, { duration: 250 });
    bgAnimation.value = withTiming(isMonth ? 1 : 0, { duration: 250 });
  }, [isMonth]);

  const longPress = Gesture.LongPress()
    .minDuration(150)
    .enabled(!disabled)
    .onBegin(() => {
      // Squeeze to middle - expand pill to full width
      animationValue.value = withTiming(0.5, { duration: 150 });
    })
    .onFinalize(() => {
      // Release - snap to opposite side
      const newValue = isMonth ? 'week' : 'month';
      animationValue.value = withTiming(newValue === 'month' ? 1 : 0, { duration: 200 });
      bgAnimation.value = withTiming(newValue === 'month' ? 1 : 0, { duration: 200 });
      if (onValueChange) {
        runOnJS(onValueChange)(newValue);
      }
    });

  const tap = Gesture.Tap()
    .enabled(!disabled)
    .onEnd(() => {
      const newValue = isMonth ? 'week' : 'month';
      animationValue.value = withTiming(newValue === 'month' ? 1 : 0, { duration: 250 });
      bgAnimation.value = withTiming(newValue === 'month' ? 1 : 0, { duration: 250 });
      if (onValueChange) {
        runOnJS(onValueChange)(newValue);
      }
    });

  const gesture = Gesture.Race(longPress, tap);

  // Animated pill style - expands on press, slides on release
  const pillAnimatedStyle = useAnimatedStyle(() => {
    const width = interpolate(
      animationValue.value,
      [0, 0.5, 1],
      [PILL_WIDTH, TOGGLE_WIDTH - PADDING * 2, PILL_WIDTH]
    );
    const translateX = interpolate(
      animationValue.value,
      [0, 0.5, 1],
      [0, 0, PILL_WIDTH]
    );

    return {
      width,
      transform: [{ translateX }],
    };
  });

  // Week text color animation
  const weekTextStyle = useAnimatedStyle(() => {
    return {
      color: interpolateColor(bgAnimation.value, [0, 1], [Colors.white, Colors.gray[400]]),
    };
  });

  // Month text color animation
  const monthTextStyle = useAnimatedStyle(() => {
    return {
      color: interpolateColor(bgAnimation.value, [0, 1], [Colors.gray[400], Colors.white]),
    };
  });

  return (
    <GestureDetector gesture={gesture}>
      <View style={[styles.container, disabled && styles.disabled]}>
        {/* Sliding/expanding pill background */}
        <Animated.View style={[styles.pill, pillAnimatedStyle]} />

        {/* Week label */}
        <View style={styles.labelContainer}>
          <Animated.Text style={[styles.label, weekTextStyle]}>Week</Animated.Text>
        </View>

        {/* Month label */}
        <View style={styles.labelContainer}>
          <Animated.Text style={[styles.label, monthTextStyle]}>Month</Animated.Text>
        </View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: Colors.gray[800],
    borderRadius: PILL_HEIGHT / 2 + PADDING,
    padding: PADDING,
    position: 'relative',
  },
  disabled: {
    opacity: 0.5,
  },
  pill: {
    position: 'absolute',
    top: PADDING,
    left: PADDING,
    height: PILL_HEIGHT,
    backgroundColor: Colors.gray[200],
    borderRadius: PILL_HEIGHT / 2,
  },
  labelContainer: {
    width: PILL_WIDTH,
    height: PILL_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  label: {
    fontFamily: Typography.family.medium,
    fontSize: 13,
  },
});
