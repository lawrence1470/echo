import * as React from 'react';
import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { Colors } from '@/constants/theme';

export type Frame = number[][];
type MatrixMode = 'default' | 'vu';

interface CellPosition {
  x: number;
  y: number;
}

interface MatrixProps {
  rows: number;
  cols: number;
  pattern?: Frame;
  frames?: Frame[];
  fps?: number;
  autoplay?: boolean;
  loop?: boolean;
  size?: number;
  gap?: number;
  palette?: {
    on: string;
    off: string;
  };
  brightness?: number;
  onFrame?: (index: number) => void;
  onComplete?: () => void;
  mode?: MatrixMode;
  levels?: number[];
  style?: ViewStyle;
  enableHaptics?: boolean;
}

function clamp(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function ensureFrameSize(frame: Frame, rows: number, cols: number): Frame {
  const result: Frame = [];
  for (let r = 0; r < rows; r++) {
    const row = frame[r] || [];
    result.push([]);
    for (let c = 0; c < cols; c++) {
      result[r][c] = row[c] ?? 0;
    }
  }
  return result;
}

// Calculate average brightness of a frame (0-1)
function calculateFrameIntensity(frame: Frame): number {
  let sum = 0;
  let count = 0;
  for (const row of frame) {
    for (const value of row) {
      sum += value;
      count++;
    }
  }
  return count > 0 ? sum / count : 0;
}

// Determine if animation is expanding or contracting by comparing frame intensities
// Returns: 'expanding' when radius is growing (intensity decreasing), 'contracting' when radius is shrinking
function getAnimationPhase(
  frames: Frame[],
  currentIndex: number
): 'expanding' | 'contracting' | 'neutral' {
  if (frames.length < 2) return 'neutral';

  const prevIndex = (currentIndex - 1 + frames.length) % frames.length;
  const currentIntensity = calculateFrameIntensity(frames[currentIndex]);
  const prevIntensity = calculateFrameIntensity(frames[prevIndex]);

  const delta = currentIntensity - prevIntensity;

  // In pulse animation: high intensity = contracted (small radius), low intensity = expanded (large radius)
  // So decreasing intensity = expanding, increasing intensity = contracting
  if (delta < -0.02) return 'expanding';
  if (delta > 0.02) return 'contracting';
  return 'neutral';
}

// Get haptic style that conveys expansion (soft, diffuse) or contraction (rigid, focused)
function getDirectionalHapticStyle(
  phase: 'expanding' | 'contracting' | 'neutral',
  progress: number // 0-1 how far into the phase
): Haptics.ImpactFeedbackStyle {
  if (phase === 'expanding') {
    // Expansion: start focused, end diffuse - Soft feels like energy dispersing outward
    // Ramp: Light → Medium → Soft to feel the "spreading out"
    if (progress < 0.33) return Haptics.ImpactFeedbackStyle.Light;
    if (progress < 0.66) return Haptics.ImpactFeedbackStyle.Medium;
    return Haptics.ImpactFeedbackStyle.Soft;
  } else if (phase === 'contracting') {
    // Contraction: start diffuse, end focused - Rigid feels like energy concentrating
    // Ramp: Soft → Medium → Rigid to feel the "pulling in"
    if (progress < 0.33) return Haptics.ImpactFeedbackStyle.Soft;
    if (progress < 0.66) return Haptics.ImpactFeedbackStyle.Medium;
    return Haptics.ImpactFeedbackStyle.Rigid;
  }
  return Haptics.ImpactFeedbackStyle.Light;
}

function useAnimation(
  frames: Frame[] | undefined,
  options: {
    fps: number;
    autoplay: boolean;
    loop: boolean;
    onFrame?: (index: number) => void;
    onComplete?: () => void;
    enableHaptics?: boolean;
  }
): { frameIndex: number; isPlaying: boolean } {
  const [frameIndex, setFrameIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(options.autoplay);
  const frameIdRef = useRef<number | undefined>(undefined);
  const lastTimeRef = useRef<number>(0);
  const accumulatorRef = useRef<number>(0);

  // Track phase progression for directional haptics
  const phaseProgressRef = useRef({ phase: 'neutral' as 'expanding' | 'contracting' | 'neutral', count: 0 });

  // Trigger haptic with directional style that conveys expansion/contraction feel
  const triggerHaptic = useCallback((frameIdx: number) => {
    if (!options.enableHaptics || !frames) return;

    // Key frames only: every 3rd frame for smoother directional feel
    // This creates ~5-6 haptics per cycle for better phase representation
    const keyFrameInterval = Math.max(1, Math.floor(frames.length / 5));
    if (frameIdx % keyFrameInterval !== 0) return;

    const phase = getAnimationPhase(frames, frameIdx);

    // Track how far we are into the current phase
    if (phase !== phaseProgressRef.current.phase) {
      phaseProgressRef.current = { phase, count: 0 };
    } else {
      phaseProgressRef.current.count++;
    }

    // Estimate progress through the phase (roughly 4 haptics per phase)
    const progress = Math.min(1, phaseProgressRef.current.count / 3);

    const hapticStyle = getDirectionalHapticStyle(phase, progress);
    Haptics.impactAsync(hapticStyle);
  }, [options.enableHaptics, frames]);

  useEffect(() => {
    if (!frames || frames.length === 0 || !isPlaying) {
      return;
    }

    const frameInterval = 1000 / options.fps;

    const animate = (currentTime: number) => {
      // Reset if first frame OR returning from background (gap > 100ms)
      // Using 100ms threshold - tighter than 500ms for smoother experience
      if (lastTimeRef.current === 0 || currentTime - lastTimeRef.current > 100) {
        lastTimeRef.current = currentTime;
        accumulatorRef.current = 0;
        frameIdRef.current = requestAnimationFrame(animate);
        return; // Skip this frame, start fresh next frame
      }

      const deltaTime = currentTime - lastTimeRef.current;
      lastTimeRef.current = currentTime;
      accumulatorRef.current += deltaTime;

      if (accumulatorRef.current >= frameInterval) {
        accumulatorRef.current -= frameInterval;

        setFrameIndex((prev) => {
          const next = prev + 1;
          if (next >= frames.length) {
            if (options.loop) {
              // Schedule callbacks outside of setState to avoid setState-during-render
              setTimeout(() => {
                options.onFrame?.(0);
                triggerHaptic(0);
              }, 0);
              return 0;
            } else {
              setIsPlaying(false);
              // Schedule onComplete outside of setState to avoid setState-during-render
              setTimeout(() => {
                options.onComplete?.();
              }, 0);
              return prev;
            }
          }
          // Schedule callbacks outside of setState
          setTimeout(() => {
            options.onFrame?.(next);
            triggerHaptic(next);
          }, 0);
          return next;
        });
      }

      frameIdRef.current = requestAnimationFrame(animate);
    };

    frameIdRef.current = requestAnimationFrame(animate);

    return () => {
      if (frameIdRef.current) {
        cancelAnimationFrame(frameIdRef.current);
      }
    };
  }, [frames, isPlaying, options.fps, options.loop, options.onFrame, options.onComplete, triggerHaptic]);

  useEffect(() => {
    setFrameIndex(0);
    setIsPlaying(options.autoplay);
    lastTimeRef.current = 0;
    accumulatorRef.current = 0;
  }, [frames, options.autoplay]);

  return { frameIndex, isPlaying };
}

function emptyFrame(rows: number, cols: number): Frame {
  return Array.from({ length: rows }, () => Array(cols).fill(0));
}

function setPixel(frame: Frame, row: number, col: number, value: number): void {
  if (row >= 0 && row < frame.length && col >= 0 && col < frame[0].length) {
    frame[row][col] = value;
  }
}

// Animation Patterns

export const pulse: Frame[] = (() => {
  const frames: Frame[] = [];
  const size = 7;
  const center = 3;

  for (let frame = 0; frame < 16; frame++) {
    const f = emptyFrame(size, size);
    const phase = (frame / 16) * Math.PI * 2;
    const intensity = (Math.sin(phase) + 1) / 2;

    setPixel(f, center, center, 1);

    const radius = Math.floor((1 - intensity) * 3) + 1;
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (Math.abs(dist - radius) < 0.7) {
          setPixel(f, center + dy, center + dx, intensity * 0.6);
        }
      }
    }

    frames.push(f);
  }

  return frames;
})();

export const loader: Frame[] = (() => {
  const frames: Frame[] = [];
  const size = 7;
  const center = 3;
  const radius = 2.5;

  for (let frame = 0; frame < 12; frame++) {
    const f = emptyFrame(size, size);
    for (let i = 0; i < 8; i++) {
      const angle = (frame / 12) * Math.PI * 2 + (i / 8) * Math.PI * 2;
      const x = Math.round(center + Math.cos(angle) * radius);
      const y = Math.round(center + Math.sin(angle) * radius);
      const brightness = 1 - i / 10;
      setPixel(f, y, x, Math.max(0.2, brightness));
    }
    frames.push(f);
  }

  return frames;
})();

export const wave: Frame[] = (() => {
  const frames: Frame[] = [];
  const rows = 7;
  const cols = 7;

  for (let frame = 0; frame < 24; frame++) {
    const f = emptyFrame(rows, cols);
    const phase = (frame / 24) * Math.PI * 2;

    for (let col = 0; col < cols; col++) {
      const colPhase = (col / cols) * Math.PI * 2;
      const height = Math.sin(phase + colPhase) * 2.5 + 3.5;
      const row = Math.floor(height);

      if (row >= 0 && row < rows) {
        setPixel(f, row, col, 1);
        const frac = height - row;
        if (row > 0) setPixel(f, row - 1, col, 1 - frac);
        if (row < rows - 1) setPixel(f, row + 1, col, frac);
      }
    }

    frames.push(f);
  }

  return frames;
})();

export const snake: Frame[] = (() => {
  const frames: Frame[] = [];
  const rows = 7;
  const cols = 7;
  const path: Array<[number, number]> = [];

  let x = 0;
  let y = 0;
  let dx = 1;
  let dy = 0;

  const visited = new Set<string>();
  while (path.length < rows * cols) {
    path.push([y, x]);
    visited.add(`${y},${x}`);

    const nextX = x + dx;
    const nextY = y + dy;

    if (
      nextX >= 0 &&
      nextX < cols &&
      nextY >= 0 &&
      nextY < rows &&
      !visited.has(`${nextY},${nextX}`)
    ) {
      x = nextX;
      y = nextY;
    } else {
      const newDx = -dy;
      const newDy = dx;
      dx = newDx;
      dy = newDy;

      const tryX = x + dx;
      const tryY = y + dy;

      if (
        tryX >= 0 &&
        tryX < cols &&
        tryY >= 0 &&
        tryY < rows &&
        !visited.has(`${tryY},${tryX}`)
      ) {
        x = tryX;
        y = tryY;
      } else {
        break;
      }
    }
  }

  const snakeLength = 5;
  for (let frame = 0; frame < path.length; frame++) {
    const f = emptyFrame(rows, cols);

    for (let i = 0; i < snakeLength; i++) {
      const idx = frame - i;
      if (idx >= 0 && idx < path.length) {
        const [py, px] = path[idx];
        const brightness = 1 - i / snakeLength;
        setPixel(f, py, px, brightness);
      }
    }

    frames.push(f);
  }

  return frames;
})();

// Corners animation - dots expand from corners
export const corners: Frame[] = (() => {
  const frames: Frame[] = [];
  const size = 7;

  for (let i = 0; i < 16; i++) {
    const frame = emptyFrame(size, size);
    const progress = i / 16;

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const distFromCorner = Math.min(
          Math.sqrt(r * r + c * c),
          Math.sqrt(r * r + (6 - c) * (6 - c)),
          Math.sqrt((6 - r) * (6 - r) + c * c),
          Math.sqrt((6 - r) * (6 - r) + (6 - c) * (6 - c))
        );
        const threshold = progress * 8;
        if (distFromCorner <= threshold) {
          frame[r][c] = Math.max(0, 1 - Math.abs(distFromCorner - threshold) * 0.5);
        }
      }
    }
    frames.push(frame);
  }

  return frames;
})();

// Sweep animation - diagonal line sweeps across
export const sweep: Frame[] = (() => {
  const frames: Frame[] = [];
  const size = 7;

  for (let i = 0; i < 14; i++) {
    const frame = emptyFrame(size, size);
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (r + c === i) frame[r][c] = 1;
        else if (r + c === i - 1) frame[r][c] = 0.6;
        else if (r + c === i + 1) frame[r][c] = 0.6;
        else if (r + c === i - 2) frame[r][c] = 0.3;
        else if (r + c === i + 2) frame[r][c] = 0.3;
      }
    }
    frames.push(frame);
  }

  return frames;
})();

// Expand animation - expanding square border from center
export const expand: Frame[] = (() => {
  const frames: Frame[] = [];
  const size = 7;
  const center = 3;

  for (let i = 0; i <= 6; i++) {
    const frame = emptyFrame(size, size);
    for (let r = center - i; r <= center + i; r++) {
      for (let c = center - i; c <= center + i; c++) {
        if (r >= 0 && r < size && c >= 0 && c < size) {
          if (r === center - i || r === center + i || c === center - i || c === center + i) {
            frame[r][c] = 1;
          }
        }
      }
    }
    frames.push(frame);
  }

  return frames;
})();

// Rain animation - falling drops
export const rain: Frame[] = (() => {
  const frames: Frame[] = [];
  const size = 7;
  const cols = [1, 3, 5, 2, 4, 0, 6];

  for (let f = 0; f < 21; f++) {
    const frame = emptyFrame(size, size);
    for (let i = 0; i < cols.length; i++) {
      const col = cols[i];
      const row = (f + i * 3) % 10;
      if (row < size) {
        frame[row][col] = 1;
        if (row > 0) frame[row - 1][col] = 0.5;
        if (row > 1) frame[row - 2][col] = 0.2;
      }
    }
    frames.push(frame);
  }

  return frames;
})();

// Spinner animation - rotating dots in a circle
export const spinner: Frame[] = (() => {
  const frames: Frame[] = [];
  const positions: Array<[number, number]> = [
    [1, 3], [1, 4], [2, 5], [3, 5], [4, 5], [5, 4],
    [5, 3], [5, 2], [4, 1], [3, 1], [2, 1], [1, 2],
  ];

  for (let f = 0; f < 12; f++) {
    const frame = emptyFrame(7, 7);
    for (let i = 0; i < 4; i++) {
      const idx = (f + i) % positions.length;
      const [r, c] = positions[idx];
      frame[r][c] = 1 - i * 0.25;
    }
    frames.push(frame);
  }
  return frames;
})();

// Eleven Logo - pulsing vertical bars
export const elevenLogo: Frame[] = (() => {
  const frames: Frame[] = [];
  for (let f = 0; f < 30; f++) {
    const frame = emptyFrame(7, 7);
    const phase = (f / 30) * Math.PI * 2;
    const intensity = ((Math.sin(phase) + 1) / 2) * 0.3 + 0.7;

    for (let r = 1; r <= 5; r++) {
      frame[r][2] = intensity;
      frame[r][4] = intensity;
    }
    frames.push(frame);
  }
  return frames;
})();

// Mini logo - simplified 7x7 version (two vertical bars) - static
export const logoMini: Frame = (() => {
  const frame = emptyFrame(7, 7);
  for (let r = 1; r <= 5; r++) {
    frame[r][2] = 1;
    frame[r][4] = 1;
  }
  return frame;
})();

export function vu(columns: number, levels: number[]): Frame {
  const rows = 7;
  const frame = emptyFrame(rows, columns);

  for (let col = 0; col < Math.min(columns, levels.length); col++) {
    const level = Math.max(0, Math.min(1, levels[col]));
    const height = Math.floor(level * rows);

    for (let row = 0; row < rows; row++) {
      const rowFromBottom = rows - 1 - row;
      if (rowFromBottom < height) {
        let brightness = 1;
        if (row < rows * 0.3) {
          brightness = 1;
        } else if (row < rows * 0.6) {
          brightness = 0.8;
        } else {
          brightness = 0.6;
        }
        frame[row][col] = brightness;
      }
    }
  }

  return frame;
}

export const Matrix = React.forwardRef<View, MatrixProps>(
  (
    {
      rows,
      cols,
      pattern,
      frames,
      fps = 12,
      autoplay = true,
      loop = true,
      size = 10,
      gap = 2,
      palette = {
        on: Colors.gray[800],
        off: Colors.gray[200],
      },
      brightness = 1,
      onFrame,
      onComplete,
      mode = 'default',
      levels,
      style,
      enableHaptics = true,
    },
    ref
  ) => {
    const { frameIndex } = useAnimation(frames, {
      fps,
      autoplay: autoplay && !pattern,
      loop,
      onFrame,
      onComplete,
      enableHaptics,
    });

    const currentFrame = useMemo(() => {
      if (mode === 'vu' && levels && levels.length > 0) {
        return ensureFrameSize(vu(cols, levels), rows, cols);
      }

      if (pattern) {
        return ensureFrameSize(pattern, rows, cols);
      }

      if (frames && frames.length > 0) {
        return ensureFrameSize(frames[frameIndex] || frames[0], rows, cols);
      }

      return ensureFrameSize([], rows, cols);
    }, [pattern, frames, frameIndex, rows, cols, mode, levels]);

    const cellPositions = useMemo(() => {
      const positions: CellPosition[][] = [];

      for (let row = 0; row < rows; row++) {
        positions[row] = [];
        for (let col = 0; col < cols; col++) {
          positions[row][col] = {
            x: col * (size + gap),
            y: row * (size + gap),
          };
        }
      }

      return positions;
    }, [rows, cols, size, gap]);

    const svgDimensions = useMemo(() => {
      return {
        width: cols * (size + gap) - gap,
        height: rows * (size + gap) - gap,
      };
    }, [rows, cols, size, gap]);

    const circleRadius = (size / 2) * 0.9;

    return (
      <View ref={ref} style={[styles.container, style]}>
        <Svg
          width={svgDimensions.width}
          height={svgDimensions.height}
          viewBox={`0 0 ${svgDimensions.width} ${svgDimensions.height}`}
        >
          <Defs>
            <RadialGradient id="matrix-pixel-on" cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor={palette.on} stopOpacity={1} />
              <Stop offset="70%" stopColor={palette.on} stopOpacity={0.85} />
              <Stop offset="100%" stopColor={palette.on} stopOpacity={0.6} />
            </RadialGradient>
            <RadialGradient id="matrix-pixel-off" cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor={palette.off} stopOpacity={0.3} />
              <Stop offset="100%" stopColor={palette.off} stopOpacity={0.1} />
            </RadialGradient>
          </Defs>

          {currentFrame.map((row, rowIndex) =>
            row.map((value, colIndex) => {
              const pos = cellPositions[rowIndex]?.[colIndex];
              if (!pos) return null;

              const opacity = clamp(brightness * value);
              const isOn = opacity > 0.05;
              const fill = isOn ? 'url(#matrix-pixel-on)' : 'url(#matrix-pixel-off)';

              return (
                <Circle
                  key={`${rowIndex}-${colIndex}`}
                  cx={pos.x + size / 2}
                  cy={pos.y + size / 2}
                  r={circleRadius}
                  fill={fill}
                  opacity={isOn ? opacity : 0.1}
                />
              );
            })
          )}
        </Svg>
      </View>
    );
  }
);

Matrix.displayName = 'Matrix';

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
