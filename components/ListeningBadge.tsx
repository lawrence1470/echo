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
import { Brand, Typography, Spacing, BorderRadius, Colors } from '@/constants/theme';

interface ListeningBadgeProps {
  visible: boolean;
  subtitle?: string;
}

export default function ListeningBadge({ visible, subtitle }: ListeningBadgeProps) {
  // Animation for badge fade in/out
  const badgeOpacity = useSharedValue(0);

  // Animation for each dot (0 = hidden, 1 = visible)
  const dot1 = useSharedValue(0);
  const dot2 = useSharedValue(0);
  const dot3 = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      // Fade in badge
      badgeOpacity.value = withTiming(1, { duration: 300 });

      // Start typing animation for dots
      // Dot 1: appears at 0ms, disappears at 900ms, repeats
      dot1.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 150, easing: Easing.out(Easing.ease) }),
          withDelay(750, withTiming(0, { duration: 150 }))
        ),
        -1, // infinite
        false
      );

      // Dot 2: appears at 300ms offset
      dot2.value = withDelay(
        300,
        withRepeat(
          withSequence(
            withTiming(1, { duration: 150, easing: Easing.out(Easing.ease) }),
            withDelay(750, withTiming(0, { duration: 150 }))
          ),
          -1,
          false
        )
      );

      // Dot 3: appears at 600ms offset
      dot3.value = withDelay(
        600,
        withRepeat(
          withSequence(
            withTiming(1, { duration: 150, easing: Easing.out(Easing.ease) }),
            withDelay(750, withTiming(0, { duration: 150 }))
          ),
          -1,
          false
        )
      );
    } else {
      // Fade out badge
      badgeOpacity.value = withTiming(0, { duration: 200 });

      // Reset dots
      dot1.value = withTiming(0, { duration: 100 });
      dot2.value = withTiming(0, { duration: 100 });
      dot3.value = withTiming(0, { duration: 100 });
    }
  }, [visible]);

  const badgeStyle = useAnimatedStyle(() => ({
    opacity: badgeOpacity.value,
    transform: [
      { scale: interpolate(badgeOpacity.value, [0, 1], [0.9, 1]) },
    ],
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

  if (!visible && badgeOpacity.value === 0) {
    return null;
  }

  return (
    <Animated.View style={[styles.container, badgeStyle]}>
      <View style={styles.mainRow}>
        <Text style={styles.text}>Listening</Text>
        <View style={styles.dotsContainer}>
          <Animated.Text style={[styles.dot, dot1Style]}>.</Animated.Text>
          <Animated.Text style={[styles.dot, dot2Style]}>.</Animated.Text>
          <Animated.Text style={[styles.dot, dot3Style]}>.</Animated.Text>
        </View>
      </View>
      {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    backgroundColor: Brand.card,
    borderWidth: 1,
    borderColor: Brand.border,
    borderRadius: BorderRadius.full,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    marginTop: Spacing.lg,
  },
  mainRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  text: {
    fontFamily: Typography.family.medium,
    fontSize: Typography.size.sm,
    color: Colors.gray[900], // anti-flash-white for emphasis
  },
  subtitle: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.xs,
    color: Brand.textMuted,
    marginTop: 2,
  },
  dotsContainer: {
    flexDirection: 'row',
    width: 20,
    marginLeft: 2,
  },
  dot: {
    fontFamily: Typography.family.medium,
    fontSize: Typography.size.sm,
    color: Colors.gray[900], // anti-flash-white for emphasis
  },
});
