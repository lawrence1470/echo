import * as React from 'react';
import { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Dimensions } from 'react-native';
import {
  Matrix,
  Frame,
  pulse,
  wave,
  loader,
  snake,
  corners,
  sweep,
  expand,
  rain,
  logoMini,
} from './Matrix';
import { Brand, Colors } from '@/constants/theme';

interface MatrixSplashProps {
  onFinish?: () => void;
  duration?: number;
}

interface AnimationConfig {
  frames?: Frame[];
  pattern?: Frame;
  fps: number;
}

// 3x3 grid of animations
// Center cell shows the logo, surrounding cells show different animations
const animations: AnimationConfig[] = [
  { frames: pulse, fps: 8 },
  { frames: wave, fps: 10 },
  { frames: loader, fps: 6 },
  { frames: snake, fps: 8 },
  { pattern: logoMini, fps: 1 },
  { frames: corners, fps: 6 },
  { frames: sweep, fps: 7 },
  { frames: expand, fps: 6 },
  { frames: rain, fps: 7 },
];

const DOT_SIZE = 8;
const DOT_GAP = 2;
const GRID_GAP = 8;
const CELL_SIZE = 7 * (DOT_SIZE + DOT_GAP) - DOT_GAP; // 68px
const TOTAL_SIZE = CELL_SIZE * 3 + GRID_GAP * 2; // 220px

export function MatrixSplash({ onFinish, duration = 4000 }: MatrixSplashProps) {
  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.8)).current;

  useEffect(() => {
    // Fade in with spring scale
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.spring(scale, {
        toValue: 1,
        friction: 8,
        tension: 40,
        useNativeDriver: true,
      }),
    ]).start();

    // Schedule fade out
    const fadeOutTimer = setTimeout(() => {
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 0,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.timing(scale, {
          toValue: 1.1,
          duration: 500,
          useNativeDriver: true,
        }),
      ]).start(() => {
        onFinish?.();
      });
    }, duration - 500);

    return () => {
      clearTimeout(fadeOutTimer);
    };
  }, [duration, onFinish, opacity, scale]);

  return (
    <Animated.View style={[styles.container, { opacity }]}>
      <Animated.View style={[styles.grid, { transform: [{ scale }] }]}>
        {animations.map((anim, index) => {
          const row = Math.floor(index / 3);
          const col = index % 3;

          return (
            <View
              key={index}
              style={[
                styles.cell,
                {
                  left: col * (CELL_SIZE + GRID_GAP),
                  top: row * (CELL_SIZE + GRID_GAP),
                },
              ]}
            >
              <Matrix
                rows={7}
                cols={7}
                frames={anim.frames}
                pattern={anim.pattern}
                fps={anim.fps}
                size={DOT_SIZE}
                gap={DOT_GAP}
                loop
                autoplay
                enableHaptics={false}
                palette={{
                  on: Colors.gray[800],
                  off: Colors.gray[200],
                }}
              />
            </View>
          );
        })}
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: Brand.background,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 9999,
  },
  grid: {
    width: TOTAL_SIZE,
    height: TOTAL_SIZE,
    position: 'relative',
  },
  cell: {
    position: 'absolute',
    width: CELL_SIZE,
    height: CELL_SIZE,
  },
});
