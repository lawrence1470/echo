import React, { useEffect, useRef, useState, useMemo } from 'react';
import { View, ViewStyle } from 'react-native';
import Svg, { Rect } from 'react-native-svg';
import { Colors } from '@/constants/theme';

interface StaticLiveWaveformProps {
  width?: number;
  height?: number;
  barWidth?: number;
  barGap?: number;
  barRadius?: number;
  barColor?: string;
  barCount?: number;
  style?: ViewStyle;
}

export default function StaticLiveWaveform({
  width = 200,
  height = 80,
  barWidth = 3,
  barGap = 2,
  barRadius = 1.5,
  barColor = Colors.gray[800],
  barCount,
  style,
}: StaticLiveWaveformProps) {
  const [barValues, setBarValues] = useState<number[]>([]);
  const animationRef = useRef<number>(0);
  const startTimeRef = useRef<number>(0);
  const lastRenderRef = useRef<number>(0);

  // Calculate bar count based on width if not provided
  const calculatedBarCount = useMemo(() => {
    if (barCount) return barCount;
    return Math.floor(width / (barWidth + barGap));
  }, [barCount, width, barWidth, barGap]);

  // Calculate total width of bars to center them
  const totalBarsWidth = calculatedBarCount * (barWidth + barGap) - barGap;
  const startX = (width - totalBarsWidth) / 2;

  useEffect(() => {
    startTimeRef.current = Date.now();
    lastRenderRef.current = Date.now();

    const animate = () => {
      const now = Date.now();

      // Reset start time if large gap detected (app resume)
      // Using 100ms threshold for animation-critical smoothness
      if (now - lastRenderRef.current > 100) {
        startTimeRef.current = now;
      }
      lastRenderRef.current = now;

      const time = (now - startTimeRef.current) / 1000;
      const halfCount = Math.floor(calculatedBarCount / 2);
      const values: number[] = [];

      for (let i = 0; i < calculatedBarCount; i++) {
        const normalizedPosition = halfCount > 0 ? (i - halfCount) / halfCount : 0;
        const centerWeight = 1 - Math.abs(normalizedPosition) * 0.4;

        // Combine multiple sine waves for natural voice-like pattern
        const wave1 = Math.sin(time * 1.5 + normalizedPosition * 3) * 0.25;
        const wave2 = Math.sin(time * 0.8 - normalizedPosition * 2) * 0.2;
        const wave3 = Math.cos(time * 2 + normalizedPosition) * 0.15;
        const value = (0.2 + wave1 + wave2 + wave3) * centerWeight;

        values.push(Math.max(0.05, Math.min(1, value)));
      }

      setBarValues(values);
      animationRef.current = requestAnimationFrame(animate);
    };

    animationRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [calculatedBarCount]);

  return (
    <View style={style}>
      <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        {barValues.map((value, index) => {
          const barHeight = Math.max(4, value * height * 0.8);
          const x = startX + index * (barWidth + barGap);
          const y = (height - barHeight) / 2;
          const opacity = 0.4 + value * 0.6;

          return (
            <Rect
              key={index}
              x={x}
              y={y}
              width={barWidth}
              height={barHeight}
              rx={barRadius}
              ry={barRadius}
              fill={barColor}
              opacity={opacity}
            />
          );
        })}
      </Svg>
    </View>
  );
}
