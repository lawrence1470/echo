import * as React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import {
  Matrix,
  Frame,
  pulse,
  wave,
  spinner,
  snake,
  elevenLogo,
  corners,
  sweep,
  expand,
  rain,
} from './Matrix';
import { Colors } from '@/constants/theme';

interface AnimationConfig {
  frames?: Frame[];
  pattern?: Frame;
  fps: number;
}

interface MatrixGridProps {
  /** Size of each dot in pixels */
  dotSize?: number;
  /** Gap between dots in pixels */
  dotGap?: number;
  /** Gap between grid cells in pixels */
  gridGap?: number;
  /** Custom animation configurations (9 items for 3x3 grid) */
  animations?: AnimationConfig[];
  /** Color palette for the dots */
  palette?: {
    on: string;
    off: string;
  };
  /** Enable haptic feedback */
  enableHaptics?: boolean;
  /** Additional style for the container */
  style?: ViewStyle;
}

// Default 3x3 grid of animations
const DEFAULT_ANIMATIONS: AnimationConfig[] = [
  { frames: pulse, fps: 8 },
  { frames: wave, fps: 10 },
  { frames: spinner, fps: 10 },
  { frames: snake, fps: 8 },
  { frames: elevenLogo, fps: 6 },
  { frames: corners, fps: 6 },
  { frames: sweep, fps: 7 },
  { frames: expand, fps: 6 },
  { frames: rain, fps: 7 },
];

const DEFAULT_DOT_SIZE = 8;
const DEFAULT_DOT_GAP = 2;
const DEFAULT_GRID_GAP = 8;

export function MatrixGrid({
  dotSize = DEFAULT_DOT_SIZE,
  dotGap = DEFAULT_DOT_GAP,
  gridGap = DEFAULT_GRID_GAP,
  animations = DEFAULT_ANIMATIONS,
  palette = {
    on: Colors.gray[800],
    off: Colors.gray[200],
  },
  enableHaptics = false,
  style,
}: MatrixGridProps) {
  // Calculate cell dimensions based on 7x7 grid
  const cellSize = 7 * (dotSize + dotGap) - dotGap;
  const totalSize = cellSize * 3 + gridGap * 2;

  return (
    <View style={[styles.container, { width: totalSize, height: totalSize }, style]}>
      {animations.slice(0, 9).map((anim, index) => {
        const row = Math.floor(index / 3);
        const col = index % 3;

        return (
          <View
            key={index}
            style={[
              styles.cell,
              {
                width: cellSize,
                height: cellSize,
                left: col * (cellSize + gridGap),
                top: row * (cellSize + gridGap),
              },
            ]}
          >
            <Matrix
              rows={7}
              cols={7}
              frames={anim.frames}
              pattern={anim.pattern}
              fps={anim.fps}
              size={dotSize}
              gap={dotGap}
              loop
              autoplay
              enableHaptics={enableHaptics}
              palette={palette}
            />
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
  },
  cell: {
    position: 'absolute',
  },
});

// Re-export animations for external use
export {
  pulse,
  wave,
  spinner,
  snake,
  elevenLogo,
  corners,
  sweep,
  expand,
  rain,
} from './Matrix';
