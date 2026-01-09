import { Ionicons } from "@expo/vector-icons";
import { AnimatePresence, MotiText, MotiView } from "moti";
import * as React from "react";
import { useEffect, useState } from "react";
import { Dimensions, StyleSheet, View } from "react-native";
import { Brand, Typography } from "@/constants/theme";

const { width } = Dimensions.get("screen");

const _size = width * 0.4;
const _color = "#262626"; // Gray-800 to match Brand.text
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

  useEffect(() => {
    // Start expansion immediately
    const expandTimer = setTimeout(() => {
      setPhase('expanded');
    }, 100);

    // Call onComplete after animation + delay
    const completeTimer = setTimeout(() => {
      onComplete?.();
    }, delay + _duration * 2);

    return () => {
      clearTimeout(expandTimer);
      clearTimeout(completeTimer);
    };
  }, [delay, onComplete]);

  const isExpanded = phase === 'expanded';

  return (
    <View style={styles.container}>
      {/* Text at top */}
      <AnimatePresence exitBeforeEnter>
        {!isExpanded ? (
          <MotiView
            key="saving"
            from={{ translateY: 10, opacity: 0 }}
            animate={{ translateY: 0, opacity: 1 }}
            exit={{ translateY: -10, opacity: 0 }}
            transition={{ type: "timing", duration: _duration * 0.7 }}
            style={styles.topContainer}
          >
            <MotiText
              animate={{ color: "#000" }}
              transition={{ type: "timing", duration: _duration }}
              style={styles.title}
            >
              Saving...
            </MotiText>
          </MotiView>
        ) : (
          <MotiView
            key="saved"
            from={{ translateY: 10, opacity: 0 }}
            animate={{ translateY: 0, opacity: 1 }}
            exit={{ translateY: -10, opacity: 0 }}
            transition={{ type: "timing", duration: _duration * 0.7 }}
            style={styles.topContainer}
          >
            <MotiText
              animate={{ color: "#fff" }}
              transition={{ type: "timing", duration: _duration }}
              style={styles.title}
            >
              Saved!
            </MotiText>
            <MotiText
              animate={{ color: "#fff" }}
              transition={{ type: "timing", duration: _duration }}
              style={styles.subtitle}
            >
              Your entry is safe
            </MotiText>
          </MotiView>
        )}
      </AnimatePresence>

      {/* Circle animation */}
      <View style={styles.circleContainer}>
        {/* Expanding background circle */}
        <MotiView
          animate={{ scale: isExpanded ? 12 : 1 }}
          transition={{ type: "timing", duration: _duration * 1.4 }}
          style={styles.backgroundCircle}
        />

        {/* Main circle with checkmark */}
        <MotiView
          animate={{ backgroundColor: isExpanded ? "#fff" : _color }}
          transition={{ type: "timing", duration: _duration }}
          style={styles.mainCircle}
        >
          <AnimatePresence exitBeforeEnter>
            {!isExpanded ? (
              <MotiView
                key="checkWhite"
                from={{ opacity: 0, scale: 0.5 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ type: "timing", duration: _duration / 2 }}
              >
                <Ionicons name="checkmark" size={_size / 2} color="white" />
              </MotiView>
            ) : (
              <MotiView
                key="checkGreen"
                from={{ opacity: 0, scale: 0.5 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ type: "timing", duration: _duration / 2 }}
              >
                <Ionicons name="checkmark" size={_size / 2} color={_color} />
              </MotiView>
            )}
          </AnimatePresence>
        </MotiView>
      </View>

      {/* Streak counter at bottom */}
      {streak > 0 && (
        <MotiView
          from={{ opacity: 0, translateY: 20 }}
          animate={{ opacity: isExpanded ? 1 : 0, translateY: isExpanded ? 0 : 20 }}
          transition={{ type: "timing", duration: _duration, delay: _duration * 0.5 }}
          style={styles.streakContainer}
        >
          <MotiText
            animate={{ color: isExpanded ? "#fff" : "#000" }}
            transition={{ type: "timing", duration: _duration }}
            style={styles.streakLabel}
          >
            STREAK
          </MotiText>
          <View style={styles.counterRow}>
            {streak
              .toString()
              .split("")
              .map((digit, index) => (
                <View key={index} style={styles.digitContainer}>
                  <AnimatePresence>
                    <MotiText
                      key={`digit-${index}-${digit}`}
                      from={{
                        opacity: 0,
                        translateY: _counterSize,
                      }}
                      animate={{
                        opacity: 1,
                        translateY: 0,
                        color: "#fff",
                      }}
                      exit={{
                        opacity: 0,
                        translateY: -_counterSize,
                      }}
                      transition={{
                        type: "timing",
                        duration: _duration,
                        delay: index * 50,
                      }}
                      style={styles.counter}
                    >
                      {digit}
                    </MotiText>
                  </AnimatePresence>
                </View>
              ))}
          </View>
          <MotiText
            animate={{ color: isExpanded ? "rgba(255,255,255,0.7)" : "#000" }}
            transition={{ type: "timing", duration: _duration }}
            style={styles.daysLabel}
          >
            {streak === 1 ? "day" : "days"}
          </MotiText>
        </MotiView>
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
    fontFamily: Typography.family.bold,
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
