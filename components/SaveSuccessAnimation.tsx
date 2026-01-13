import { Ionicons } from "@expo/vector-icons";
import * as React from "react";
import { useEffect, useState } from "react";
import { Dimensions, StyleSheet, View, Text } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  FadeIn,
  FadeOut,
  SlideInDown,
  SlideOutUp,
  ZoomIn,
  ZoomOut,
} from "react-native-reanimated";
import { Brand, Typography, Colors } from "@/constants/theme";

const { width } = Dimensions.get("screen");

const _size = width * 0.4;
const _color = Colors.gray[200]; // night-rider #2E2E2E
const _duration = 300;
const _counterSize = 72;

interface SaveSuccessAnimationProps {
  onComplete?: () => void;
  delay?: number;
  streak?: number;
}

export default function SaveSuccessAnimation({
  onComplete,
  delay = 1500,
  streak = 0,
}: SaveSuccessAnimationProps) {
  const [phase, setPhase] = useState<'initial' | 'expanded'>('initial');

  // Animated values
  const circleScale = useSharedValue(1);
  const mainCircleBg = useSharedValue(0); // 0 = _color, 1 = white
  const textColorProgress = useSharedValue(0); // 0 = black, 1 = white

  useEffect(() => {
    // Start expansion immediately
    const expandTimer = setTimeout(() => {
      setPhase('expanded');
      circleScale.value = withTiming(12, { duration: _duration * 1.4 });
      mainCircleBg.value = withTiming(1, { duration: _duration });
      textColorProgress.value = withTiming(1, { duration: _duration * 0.7 });
    }, 100);

    // Call onComplete after animation + delay
    const completeTimer = setTimeout(() => {
      onComplete?.();
    }, delay + _duration * 2);

    return () => {
      clearTimeout(expandTimer);
      clearTimeout(completeTimer);
    };
  }, [delay, onComplete, circleScale, mainCircleBg, textColorProgress]);

  const isExpanded = phase === 'expanded';

  const backgroundCircleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: circleScale.value }],
  }));

  const mainCircleStyle = useAnimatedStyle(() => ({
    backgroundColor: mainCircleBg.value === 0 ? _color :
      `rgba(${Math.round(46 + (255 - 46) * mainCircleBg.value)}, ${Math.round(46 + (255 - 46) * mainCircleBg.value)}, ${Math.round(46 + (255 - 46) * mainCircleBg.value)}, 1)`,
  }));

  return (
    <View style={styles.container}>
      {/* Text at top */}
      {!isExpanded ? (
        <Animated.View
          key="saving"
          entering={SlideInDown.duration(_duration * 0.7)}
          exiting={SlideOutUp.duration(_duration * 0.7)}
          style={styles.topContainer}
        >
          <Text style={[styles.title, { color: "#000" }]}>
            Saving...
          </Text>
        </Animated.View>
      ) : (
        <Animated.View
          key="saved"
          entering={SlideInDown.duration(_duration * 0.7)}
          style={styles.topContainer}
        >
          <Text style={[styles.title, { color: "#fff" }]}>
            Saved!
          </Text>
          <Text style={[styles.subtitle, { color: "#fff" }]}>
            Your entry is safe
          </Text>
        </Animated.View>
      )}

      {/* Circle animation */}
      <View style={styles.circleContainer}>
        {/* Expanding background circle */}
        <Animated.View
          style={[styles.backgroundCircle, backgroundCircleStyle]}
        />

        {/* Main circle with checkmark */}
        <Animated.View
          style={[styles.mainCircle, mainCircleStyle]}
        >
          {!isExpanded ? (
            <Animated.View
              key="checkWhite"
              entering={ZoomIn.duration(_duration / 2)}
              exiting={FadeOut.duration(_duration / 2)}
            >
              <Ionicons name="checkmark" size={_size / 2} color="white" />
            </Animated.View>
          ) : (
            <Animated.View
              key="checkGreen"
              entering={ZoomIn.duration(_duration / 2)}
            >
              <Ionicons name="checkmark" size={_size / 2} color={_color} />
            </Animated.View>
          )}
        </Animated.View>
      </View>

      {/* Streak counter at bottom */}
      {streak > 0 && (
        <Animated.View
          entering={FadeIn.delay(_duration * 0.5).duration(_duration)}
          style={[styles.streakContainer, { opacity: isExpanded ? 1 : 0 }]}
        >
          <Text
            style={[styles.streakLabel, { color: isExpanded ? "#fff" : "#000" }]}
          >
            STREAK
          </Text>
          <View style={styles.counterRow}>
            {streak
              .toString()
              .split("")
              .map((digit, index) => (
                <View key={index} style={styles.digitContainer}>
                  <Animated.Text
                    entering={SlideInDown.delay(index * 50).duration(_duration)}
                    style={[styles.counter, { color: "#fff" }]}
                  >
                    {digit}
                  </Animated.Text>
                </View>
              ))}
          </View>
          <Text
            style={[styles.daysLabel, { color: isExpanded ? "rgba(255,255,255,0.7)" : "#000" }]}
          >
            {streak === 1 ? "day" : "days"}
          </Text>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Brand.background,
    zIndex: 100,
  },
  topContainer: {
    alignItems: "center",
    position: "absolute",
    top: "25%",
  },
  title: {
    fontFamily: Typography.header.bold,
    fontSize: Typography.size["3xl"],
    marginBottom: 8,
  },
  subtitle: {
    fontFamily: Typography.family.medium,
    fontSize: Typography.size.lg,
    opacity: 0.9,
  },
  circleContainer: {
    zIndex: -1,
  },
  backgroundCircle: {
    position: "absolute",
    width: _size,
    height: _size,
    borderRadius: _size / 2,
    backgroundColor: _color,
    alignItems: "center",
    justifyContent: "center",
  },
  mainCircle: {
    width: _size,
    height: _size,
    borderRadius: _size / 2,
    backgroundColor: _color,
    alignItems: "center",
    justifyContent: "center",
  },
  streakContainer: {
    alignItems: "center",
    position: "absolute",
    bottom: "20%",
  },
  streakLabel: {
    fontFamily: Typography.family.semibold,
    fontSize: Typography.size.sm,
    letterSpacing: 2,
    marginBottom: 8,
  },
  counterRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  digitContainer: {
    overflow: "hidden",
    justifyContent: "center",
    height: _counterSize,
    width: _counterSize * 0.6,
    alignItems: "center",
  },
  counter: {
    fontSize: _counterSize,
    fontFamily: Typography.family.bold,
    position: "absolute",
  },
  daysLabel: {
    fontFamily: Typography.family.medium,
    fontSize: Typography.size.base,
    marginTop: 4,
  },
});
