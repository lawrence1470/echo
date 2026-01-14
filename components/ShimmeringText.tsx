import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  Canvas,
  Text as SkiaText,
  useFont,
  LinearGradient,
  vec,
} from '@shopify/react-native-skia';
import {
  useSharedValue,
  withRepeat,
  withTiming,
  Easing,
  useDerivedValue,
} from 'react-native-reanimated';
import { Colors } from '@/constants/theme';

interface ShimmeringTextProps {
  /** Text to display with shimmer effect */
  text: string;
  /** Font size in pixels */
  fontSize?: number;
  /** Base text color (dimmer) */
  color?: string;
  /** Shimmer highlight color (brighter) */
  shimmerColor?: string;
  /** Duration of one shimmer cycle in ms */
  duration?: number;
}

/**
 * ShimmeringText - Animated gradient text effect using Skia.
 * Creates a smooth shimmer animation that sweeps across the text.
 */
export default function ShimmeringText({
  text,
  fontSize = 16,
  color = Colors.gray[600],
  shimmerColor = '#FFFFFF',
  duration = 1200,
}: ShimmeringTextProps) {
  const font = useFont(
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    require('@expo-google-fonts/space-grotesk/400Regular/SpaceGrotesk_400Regular.ttf'),
    fontSize
  );

  // Animation progress (0 to 1)
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = 0;
    progress.value = withRepeat(
      withTiming(1, {
        duration,
        easing: Easing.inOut(Easing.ease),
      }),
      -1,
      false
    );
  }, [duration, text]);

  // Calculate text dimensions
  const textWidth = font?.measureText(text).width ?? 200;
  const textHeight = fontSize * 1.4;
  const canvasWidth = textWidth + 40;
  const canvasHeight = textHeight + 10;
  const textX = 20;
  const textY = fontSize + 2;

  // Animated gradient colors that create the shimmer sweep
  const gradientColors = useDerivedValue(() => {
    'worklet';
    return [color, shimmerColor, color];
  }, [color, shimmerColor]);

  // Gradient positions that animate across the text
  const gradientStart = useDerivedValue(() => {
    'worklet';
    // Move gradient from left to right across the canvas
    const totalDistance = canvasWidth * 2;
    const x = -canvasWidth + progress.value * totalDistance;
    return vec(x, 0);
  }, [progress, canvasWidth]);

  const gradientEnd = useDerivedValue(() => {
    'worklet';
    const totalDistance = canvasWidth * 2;
    const x = -canvasWidth + progress.value * totalDistance + canvasWidth;
    return vec(x, 0);
  }, [progress, canvasWidth]);

  if (!font) {
    return null;
  }

  return (
    <View style={[styles.container, { width: canvasWidth, height: canvasHeight }]}>
      <Canvas style={{ width: canvasWidth, height: canvasHeight }}>
        <SkiaText
          x={textX}
          y={textY}
          text={text}
          font={font}
        >
          <LinearGradient
            start={gradientStart}
            end={gradientEnd}
            colors={gradientColors}
          />
        </SkiaText>
      </Canvas>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
