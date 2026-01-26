import React, { useEffect, useRef, useCallback } from 'react';
import { View, StyleSheet, LayoutChangeEvent, ViewStyle } from 'react-native';
import Svg, { Rect, Defs, LinearGradient, Stop, Mask, G } from 'react-native-svg';
import Animated, {
  useSharedValue,
  useAnimatedProps,
  withTiming,
  useDerivedValue,
  SharedValue,
  Easing,
  runOnJS,
} from 'react-native-reanimated';
import { Colors } from '@/constants/theme';

const AnimatedRect = Animated.createAnimatedComponent(Rect);

interface LiveWaveformProps {
  /** Audio intensity from 0-1, typically from useAudioRecording hook */
  intensity: SharedValue<number>;
  /** Whether recording is active */
  active?: boolean;
  /** Processing state (shows animated wave pattern) */
  processing?: boolean;
  /** Width of each bar */
  barWidth?: number;
  /** Gap between bars */
  barGap?: number;
  /** Border radius of bars */
  barRadius?: number;
  /** Color of the bars */
  barColor?: string;
  /** Height of the waveform container */
  height?: number;
  /** Sensitivity multiplier for audio levels */
  sensitivity?: number;
  /** Number of bars to display */
  barCount?: number;
  /** Whether to fade edges */
  fadeEdges?: boolean;
  /** Custom style */
  style?: ViewStyle;
}

// Individual animated bar component
interface WaveformBarProps {
  index: number;
  x: number;
  barWidth: number;
  barRadius: number;
  barColor: string;
  centerY: number;
  maxHeight: number;
  intensity: SharedValue<number>;
  active: boolean;
  processing: boolean;
  totalBars: number;
}

function WaveformBar({
  index,
  x,
  barWidth,
  barRadius,
  barColor,
  centerY,
  maxHeight,
  intensity,
  active,
  processing,
  totalBars,
}: WaveformBarProps) {
  const processingPhase = useSharedValue(0);
  const minHeight = 4;

  // Animate processing phase
  useEffect(() => {
    if (processing && !active) {
      const animate = () => {
        processingPhase.value = withTiming(
          processingPhase.value + 0.1,
          { duration: 50, easing: Easing.linear },
          () => {
            if (processing && !active) {
              runOnJS(animate)();
            }
          }
        );
      };
      animate();
    }
  }, [processing, active]);

  // Calculate bar height based on position and intensity
  const animatedProps = useAnimatedProps(() => {
    const halfCount = Math.floor(totalBars / 2);
    const normalizedPosition = halfCount > 0 ? (index - halfCount) / halfCount : 0;
    const centerWeight = 1 - Math.abs(normalizedPosition) * 0.5;

    let value: number;

    if (active) {
      // Active: respond to real audio with position-based variation
      const baseValue = intensity.value * centerWeight;
      // Add slight variation based on position for more natural look
      const variation = Math.sin(index * 0.5 + Date.now() * 0.005) * 0.1;
      value = Math.max(0.05, Math.min(1, baseValue + variation * intensity.value));
    } else if (processing) {
      // Processing: animated wave pattern
      const time = processingPhase.value;
      const wave1 = Math.sin(time * 1.5 + normalizedPosition * 3) * 0.25;
      const wave2 = Math.sin(time * 0.8 - normalizedPosition * 2) * 0.2;
      const wave3 = Math.cos(time * 2 + normalizedPosition) * 0.15;
      value = Math.max(0.05, Math.min(1, (0.2 + wave1 + wave2 + wave3) * centerWeight));
    } else {
      // Idle: minimal height
      value = 0.05;
    }

    const barHeight = Math.max(minHeight, value * maxHeight * 0.8);
    const y = centerY - barHeight / 2;
    const opacity = 0.4 + value * 0.6;

    return {
      y,
      height: barHeight,
      opacity,
    };
  });

  return (
    <AnimatedRect
      x={x}
      width={barWidth}
      rx={barRadius}
      ry={barRadius}
      fill={barColor}
      animatedProps={animatedProps}
    />
  );
}

export default function LiveWaveform({
  intensity,
  active = false,
  processing = false,
  barWidth = 3,
  barGap = 2,
  barRadius = 1.5,
  barColor = Colors.gray[600],
  height = 48,
  sensitivity = 1.5,
  barCount: propBarCount,
  fadeEdges = true,
  style,
}: LiveWaveformProps) {
  const [containerWidth, setContainerWidth] = React.useState(0);

  const handleLayout = useCallback((event: LayoutChangeEvent) => {
    setContainerWidth(event.nativeEvent.layout.width);
  }, []);

  // Calculate number of bars based on container width
  const calculatedBarCount = propBarCount || Math.floor(containerWidth / (barWidth + barGap));
  const barCount = Math.max(1, calculatedBarCount);

  // Calculate total width of bars to center them
  const totalBarsWidth = barCount * (barWidth + barGap) - barGap;
  const startX = (containerWidth - totalBarsWidth) / 2;
  const centerY = height / 2;

  // Scale intensity by sensitivity
  const scaledIntensity = useDerivedValue(() => {
    return Math.min(1, intensity.value * sensitivity);
  });

  if (containerWidth === 0) {
    return <View style={[styles.container, { height }, style]} onLayout={handleLayout} />;
  }

  return (
    <View style={[styles.container, { height }, style]} onLayout={handleLayout}>
      {/* Idle state dotted line */}
      {!active && !processing && (
        <View style={styles.idleLine} />
      )}

      <Svg width={containerWidth} height={height} style={styles.svg}>
        {fadeEdges && (
          <Defs>
            <LinearGradient id="fadeGradient" x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor="white" stopOpacity="0" />
              <Stop offset="0.1" stopColor="white" stopOpacity="1" />
              <Stop offset="0.9" stopColor="white" stopOpacity="1" />
              <Stop offset="1" stopColor="white" stopOpacity="0" />
            </LinearGradient>
            <Mask id="fadeMask">
              <Rect x="0" y="0" width={containerWidth} height={height} fill="url(#fadeGradient)" />
            </Mask>
          </Defs>
        )}

        <G mask={fadeEdges ? "url(#fadeMask)" : undefined}>
          {Array.from({ length: barCount }).map((_, index) => (
            <WaveformBar
              key={index}
              index={index}
              x={startX + index * (barWidth + barGap)}
              barWidth={barWidth}
              barRadius={barRadius}
              barColor={barColor}
              centerY={centerY}
              maxHeight={height}
              intensity={scaledIntensity}
              active={active}
              processing={processing}
              totalBars={barCount}
            />
          ))}
        </G>
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  svg: {
    position: 'absolute',
  },
  idleLine: {
    position: 'absolute',
    left: 24,
    right: 24,
    height: 2,
    borderStyle: 'dotted',
    borderWidth: 1,
    borderColor: Colors.gray[300],
    borderRadius: 1,
  },
});
