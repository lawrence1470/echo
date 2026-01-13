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
  /** Grid size (e.g., 9 = 9x9 grid) */
  gridSize?: number;
  /** Size of each dot in pixels */
  size?: number;
  /** Gap between dots in pixels */
  gap?: number;
  /** Color palette matching Matrix component */
  palette?: {
    on: string;
    off: string;
  };
  /** Animation duration for one complete scan cycle (ms) */
  duration?: number;
  /** Container style */
  style?: ViewStyle;
}

interface DotProps {
  cx: number;
  cy: number;
  r: number;
  delay: number;
  progress: Animated.SharedValue<number>;
}

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

function PulsingDot({ cx, cy, r, delay, progress }: DotProps) {
  const animatedProps = useAnimatedProps(() => {
    // Scanning wave - sweeps left to right, row by row
    const diff = progress.value - delay;

    // Create a sharp pulse that follows the scan line
    const distance = Math.abs(diff % 1);
    const wrapDistance = Math.min(distance, 1 - distance);

    // Sharp falloff for scanning effect - bright dot with trailing fade
    const intensity = Math.max(0, 1 - wrapDistance * 8);

    // Match Matrix component: on dots have higher opacity, off dots are dim
    const isOn = intensity > 0.05;
    const opacity = isOn ? intensity : 0.1;

    return {
      opacity,
      fill: isOn ? 'url(#preloader-pixel-on)' : 'url(#preloader-pixel-off)',
      r: r * (0.9 + intensity * 0.1),
    };
  });

  return (
    <AnimatedCircle
      cx={cx}
      cy={cy}
      animatedProps={animatedProps}
    />
  );
}

export function Preloader({
  gridSize = 7,
  size = 8,
  gap = 2,
  palette = {
    on: Colors.gray[800],
    off: Colors.gray[200],
  },
  duration = 2000,
  style,
}: PreloaderProps) {
  const progress = useSharedValue(0);
  const totalSize = gridSize * (size + gap) - gap;
  const totalDots = gridSize * gridSize;
  const circleRadius = (size / 2) * 0.9;

  useEffect(() => {
    progress.value = withRepeat(
      withTiming(1, {
        duration,
        easing: Easing.linear,
      }),
      -1,
      false
    );
  }, [duration]);

  const dots = useMemo(() => {
    const result: Array<{
      key: string;
      cx: number;
      cy: number;
      delay: number;
    }> = [];

    for (let row = 0; row < gridSize; row++) {
      for (let col = 0; col < gridSize; col++) {
        const cx = col * (size + gap) + size / 2;
        const cy = row * (size + gap) + size / 2;

        // Scanning delay: row by row, left to right (like typewriter)
        const index = row * gridSize + col;
        const delay = index / totalDots;

        result.push({
          key: `${row}-${col}`,
          cx,
          cy,
          delay,
        });
      }
    }

    return result;
  }, [gridSize, size, gap, totalDots]);

  return (
    <View style={[styles.container, { width: totalSize, height: totalSize }, style]}>
      <Svg width={totalSize} height={totalSize}>
        {/* Match Matrix component's radial gradients exactly */}
        <Defs>
          <RadialGradient id="preloader-pixel-on" cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor={palette.on} stopOpacity={1} />
            <Stop offset="70%" stopColor={palette.on} stopOpacity={0.85} />
            <Stop offset="100%" stopColor={palette.on} stopOpacity={0.6} />
          </RadialGradient>
          <RadialGradient id="preloader-pixel-off" cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor={palette.off} stopOpacity={0.3} />
            <Stop offset="100%" stopColor={palette.off} stopOpacity={0.1} />
          </RadialGradient>
        </Defs>

        {dots.map((dot) => (
          <PulsingDot
            key={dot.key}
            cx={dot.cx}
            cy={dot.cy}
            r={circleRadius}
            delay={dot.delay}
            progress={progress}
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
    gridSize: 5,
    size: 6,
    gap: 2,
    duration: 1200,
  },
  /** Medium loader for cards/sections */
  medium: {
    gridSize: 7,
    size: 8,
    gap: 2,
    duration: 1500,
  },
  /** Large loader for full-screen */
  large: {
    gridSize: 9,
    size: 8,
    gap: 2,
    duration: 2000,
  },
  /** Echo brand theme - matches Matrix component defaults */
  echo: {
    gridSize: 7,
    size: 8,
    gap: 2,
    palette: {
      on: Colors.gray[800],
      off: Colors.gray[200],
    },
    duration: 1500,
  },
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
