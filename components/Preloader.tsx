import * as React from 'react';
import { useEffect, useMemo } from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import Animated, {
  useSharedValue,
  useAnimatedProps,
  withRepeat,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { Colors } from '@/constants/theme';

interface PreloaderProps {
  /** Size of each dot in pixels */
  size?: number;
  /** Gap between dots in pixels */
  gap?: number;
  /** Full cycle duration in ms */
  duration?: number;
  /** Dot color */
  color?: string;
  /** Container style */
  style?: ViewStyle;
}

// Default to carbon for MONOCHROME theme
const DEFAULT_COLOR = Colors.gray[800];

// Clockwise positions around perimeter: [row, col]
// Starting from top-left, going clockwise
const CLOCKWISE_POSITIONS: [number, number][] = [
  [0, 0], // 0: top-left
  [0, 1], // 1: top-center
  [0, 2], // 2: top-right
  [1, 2], // 3: middle-right
  [2, 2], // 4: bottom-right
  [2, 1], // 5: bottom-center
  [2, 0], // 6: bottom-left
  [1, 0], // 7: middle-left
];

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface DotProps {
  cx: number;
  cy: number;
  r: number;
  positionIndex: number; // -1 for center, 0-7 for perimeter
  progress: Animated.SharedValue<number>;
  color: string;
}

function AnimatedDot({ cx, cy, r, positionIndex, progress, color }: DotProps) {
  const animatedProps = useAnimatedProps(() => {
    // Center dot stays dim
    if (positionIndex === -1) {
      return {
        opacity: 0.1,
        r,
      };
    }

    const currentPos = progress.value % 8;
    const current = Math.floor(currentPos);
    const fractional = currentPos - current;

    let opacity = 0.1; // Base dim state

    // Current active dot (fading out)
    if (positionIndex === current) {
      opacity = 1 - fractional * 0.6;
    }
    // Next dot (fading in)
    else if (positionIndex === (current + 1) % 8) {
      opacity = 0.1 + fractional * 0.9;
    }
    // Previous dot (trailing fade)
    else if (positionIndex === (current - 1 + 8) % 8) {
      opacity = 0.3 * (1 - fractional);
    }

    return {
      opacity,
      r: r * (0.9 + opacity * 0.1), // Subtle size pulse
    };
  });

  return (
    <AnimatedCircle
      cx={cx}
      cy={cy}
      fill="url(#preloader-dot)"
      animatedProps={animatedProps}
    />
  );
}

export function Preloader({
  size = 10,
  gap = 6,
  duration = 900,
  color = DEFAULT_COLOR,
  style,
}: PreloaderProps) {
  const progress = useSharedValue(0);

  // Total dimensions for 3x3 grid
  const gridSize = 3;
  const totalSize = gridSize * size + (gridSize - 1) * gap;
  const circleRadius = (size / 2) * 0.9;

  useEffect(() => {
    progress.value = withRepeat(
      withTiming(8, {
        duration,
        easing: Easing.linear,
      }),
      -1, // Infinite
      false // Don't reverse
    );
  }, [duration]);

  // Build dot positions for all 9 dots
  const dots = useMemo(() => {
    const result: Array<{
      key: string;
      cx: number;
      cy: number;
      positionIndex: number;
    }> = [];

    for (let row = 0; row < gridSize; row++) {
      for (let col = 0; col < gridSize; col++) {
        const cx = col * (size + gap) + size / 2;
        const cy = row * (size + gap) + size / 2;

        // Check if this is a perimeter position
        const perimeterIndex = CLOCKWISE_POSITIONS.findIndex(
          ([r, c]) => r === row && c === col
        );

        result.push({
          key: `${row}-${col}`,
          cx,
          cy,
          positionIndex: perimeterIndex, // -1 for center (not in CLOCKWISE_POSITIONS)
        });
      }
    }

    return result;
  }, [size, gap]);

  return (
    <View style={[styles.container, { width: totalSize, height: totalSize }, style]}>
      <Svg width={totalSize} height={totalSize}>
        <Defs>
          <RadialGradient id="preloader-dot" cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor={color} stopOpacity={1} />
            <Stop offset="70%" stopColor={color} stopOpacity={0.85} />
            <Stop offset="100%" stopColor={color} stopOpacity={0.6} />
          </RadialGradient>
        </Defs>

        {dots.map((dot) => (
          <AnimatedDot
            key={dot.key}
            cx={dot.cx}
            cy={dot.cy}
            r={circleRadius}
            positionIndex={dot.positionIndex}
            progress={progress}
            color={color}
          />
        ))}
      </Svg>
    </View>
  );
}

// Preset configurations
export const PreloaderPresets = {
  /** Small loader for inline use */
  small: {
    size: 8,
    gap: 4,
    duration: 800,
  },
  /** Medium loader for cards/sections */
  medium: {
    size: 10,
    gap: 6,
    duration: 900,
  },
  /** Large loader for full-screen */
  large: {
    size: 12,
    gap: 8,
    duration: 1000,
  },
  /** Echo MONOCHROME theme - carbon black */
  echo: {
    size: 10,
    gap: 6,
    duration: 900,
    color: Colors.gray[800],
  },
  /** Slate variant for softer look */
  slate: {
    size: 10,
    gap: 6,
    duration: 900,
    color: Colors.gray[500],
  },
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
