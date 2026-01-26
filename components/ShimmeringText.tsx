import React, { useEffect } from 'react';
import { StyleSheet, View, StyleProp, TextStyle, ViewStyle } from 'react-native';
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
  /** Shimmer highlight color (brighter) - defaults to warm accent */
  shimmerColor?: string;
  /** Duration of one shimmer cycle in ms */
  duration?: number;
  /** Container style (supports fontSize, color, marginBottom etc.) */
  style?: StyleProp<TextStyle>;
  /** Font weight variant: 'regular' | 'medium' | 'semibold' */
  fontWeight?: 'regular' | 'medium' | 'semibold';
}

/**
 * ShimmeringText - Animated gradient text effect using Skia.
 * Creates a smooth shimmer animation that sweeps across the text.
 */
// Font file mappings for different weights
const FONT_FILES = {
  regular: require('@expo-google-fonts/space-grotesk/400Regular/SpaceGrotesk_400Regular.ttf'),
  medium: require('@expo-google-fonts/space-grotesk/500Medium/SpaceGrotesk_500Medium.ttf'),
  semibold: require('@expo-google-fonts/space-grotesk/600SemiBold/SpaceGrotesk_600SemiBold.ttf'),
} as const;

export default function ShimmeringText({
  text,
  fontSize: fontSizeProp = 16,
  color: colorProp = Colors.mono.graphite,
  shimmerColor = Colors.mono.ink,
  duration = 1400,
  style,
  fontWeight = 'medium',
}: ShimmeringTextProps) {
  // Extract fontSize and color from style if provided
  const flatStyle = StyleSheet.flatten(style) as TextStyle | undefined;
  const fontSize = flatStyle?.fontSize ?? fontSizeProp;
  const color = (flatStyle?.color as string) ?? colorProp;
  // Extract container-specific styles (margin, padding, etc.)
  const containerStyle: ViewStyle = {
    marginTop: flatStyle?.marginTop,
    marginBottom: flatStyle?.marginBottom,
    marginLeft: flatStyle?.marginLeft,
    marginRight: flatStyle?.marginRight,
    margin: flatStyle?.margin,
    padding: flatStyle?.padding,
    paddingTop: flatStyle?.paddingTop,
    paddingBottom: flatStyle?.paddingBottom,
    paddingLeft: flatStyle?.paddingLeft,
    paddingRight: flatStyle?.paddingRight,
  };
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const font = useFont(FONT_FILES[fontWeight], fontSize);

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

  // Store props as shared values to avoid useDerivedValue issues
  const colorValue = useSharedValue(color);
  const shimmerColorValue = useSharedValue(shimmerColor);
  const canvasWidthValue = useSharedValue(canvasWidth);

  // Update shared values when props/computed values change
  useEffect(() => {
    colorValue.value = color;
    shimmerColorValue.value = shimmerColor;
    canvasWidthValue.value = canvasWidth;
  }, [color, shimmerColor, canvasWidth]);

  // Animated gradient colors that create the shimmer sweep
  const gradientColors = useDerivedValue(() => {
    'worklet';
    return [colorValue.value, shimmerColorValue.value, colorValue.value];
  });

  // Gradient positions that animate across the text
  const gradientStart = useDerivedValue(() => {
    'worklet';
    const width = canvasWidthValue.value;
    // Move gradient from left to right across the canvas
    const totalDistance = width * 2;
    const x = -width + progress.value * totalDistance;
    return vec(x, 0);
  });

  const gradientEnd = useDerivedValue(() => {
    'worklet';
    const width = canvasWidthValue.value;
    const totalDistance = width * 2;
    const x = -width + progress.value * totalDistance + width;
    return vec(x, 0);
  });

  if (!font) {
    return null;
  }

  return (
    <View style={[styles.container, { width: canvasWidth, height: canvasHeight }, containerStyle]}>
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
