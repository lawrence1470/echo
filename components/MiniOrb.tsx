import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Pressable, AppState, AppStateStatus } from 'react-native';
import {
  Canvas,
  Shader,
  Skia,
  Fill,
  useClock,
} from '@shopify/react-native-skia';
import Animated, {
  useDerivedValue,
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

// Simplified SKSL shader - captures essence of main Orb
// Key elements: organic ring, cellular blobs, watching core, noir palette
const skslSource = Skia.RuntimeEffect.Make(`
uniform float uTime;
uniform vec2 uResolution;

const float PI = 3.14159265358979323846;

// Hash for noise
vec2 hash2(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return -1.0 + 2.0 * fract(sin(p) * 43758.5453123);
}

// Gradient noise
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(dot(hash2(i + vec2(0.0, 0.0)), f - vec2(0.0, 0.0)),
        dot(hash2(i + vec2(1.0, 0.0)), f - vec2(1.0, 0.0)), u.x),
    mix(dot(hash2(i + vec2(0.0, 1.0)), f - vec2(0.0, 1.0)),
        dot(hash2(i + vec2(1.0, 1.0)), f - vec2(1.0, 1.0)), u.x),
    u.y
  );
}

// Fractal noise
float fbm(vec2 p, int octaves) {
  float value = 0.0;
  float amplitude = 0.5;
  for (int i = 0; i < 4; i++) {
    if (i >= octaves) break;
    value += amplitude * noise(p);
    p *= 2.0;
    amplitude *= 0.5;
  }
  return value;
}

// Circular noise for ring distortion
float circularNoise(float angle, float noiseScale, float timeOffset) {
  vec2 circlePos = vec2(cos(angle), sin(angle)) * noiseScale;
  return fbm(circlePos + timeOffset, 3);
}

// Metaball for organic blob
float metaball(vec2 uv, vec2 center, float radius, float softness) {
  float dist = length(uv - center);
  float blob = radius / (dist + 0.001);
  return pow(clamp(blob, 0.0, 1.0), softness);
}

vec4 main(vec2 fragCoord) {
  vec2 uv = (fragCoord / uResolution) * 2.0 - 1.0;
  float aspect = uResolution.x / uResolution.y;
  uv.x *= aspect;

  float radius = length(uv);
  float angle = atan(uv.y, uv.x);
  float time = uTime * 0.5;

  // === ORGANIC CELLULAR BLOBS (5 cells like main Orb) ===
  float cellField = 0.0;

  // Cell 1 - Large central mass
  float pulse1 = 1.0 + sin(uTime * 0.8) * 0.15;
  vec2 pos1 = vec2(
    sin(uTime * 0.12) * 0.14,
    cos(uTime * 0.1) * 0.12
  );
  cellField += metaball(uv, pos1, 0.11 * pulse1, 1.6);

  // Cell 2 - Medium orbiter with stretch
  float pulse2 = 1.0 + sin(uTime * 1.1 + 1.0) * 0.12;
  float stretch2 = 1.0 + sin(uTime * 0.4) * 0.3;
  vec2 pos2 = vec2(
    cos(uTime * 0.15 + 0.5) * 0.22 * stretch2,
    sin(uTime * 0.13 + 0.5) * 0.18
  );
  cellField += metaball(uv, pos2, 0.08 * pulse2, 1.8);

  // Cell 3 - Wanderer with separation
  float pulse3 = 1.0 + sin(uTime * 1.4 + 2.0) * 0.1;
  float separate3 = smoothstep(0.3, 0.7, sin(uTime * 0.2 + 1.0));
  vec2 pos3 = vec2(
    sin(uTime * 0.18 + 2.0) * (0.2 + separate3 * 0.12),
    cos(uTime * 0.16 + 1.5) * (0.16 + separate3 * 0.1)
  );
  cellField += metaball(uv, pos3, 0.065 * pulse3, 2.0);

  // Cell 4 - Figure-8 dancer
  float pulse4 = 1.0 + sin(uTime * 0.9 + 3.0) * 0.13;
  vec2 pos4 = vec2(
    sin(uTime * 0.14) * cos(uTime * 0.07) * 0.26,
    cos(uTime * 0.11) * 0.16
  );
  cellField += metaball(uv, pos4, 0.07 * pulse4, 1.9);

  // Cell 5 - Calm mover
  float pulse5 = 1.0 + sin(uTime * 0.6 + 5.0) * 0.18;
  vec2 pos5 = vec2(
    cos(uTime * 0.08 + 4.0) * 0.16,
    sin(uTime * 0.09 + 3.5) * 0.2
  );
  cellField += metaball(uv, pos5, 0.075 * pulse5, 1.7);

  // Cell threshold
  float cellThreshold = 0.32;
  float cells = smoothstep(cellThreshold - 0.15, cellThreshold + 0.12, cellField);

  // Membrane texture
  float membrane = fbm(uv * 6.0 + uTime * 0.15, 2);
  cells *= 0.88 + membrane * 0.12;

  // === WATCHING CORE - The Watching Center ===
  vec2 corePos = vec2(
    sin(uTime * 0.12) * 0.04 + cos(uTime * 0.17) * 0.02,
    cos(uTime * 0.14) * 0.035 + sin(uTime * 0.09) * 0.02
  );
  float coreDist = length(uv - corePos);
  float corePulse = 1.0 + sin(uTime * 1.8) * 0.12;
  float coreSize = 0.07 * corePulse;

  // Sharp inner core - the "pupil"
  float coreInner = smoothstep(coreSize * 0.5, coreSize * 0.15, coreDist);
  // Corona - brighter
  float coreCorona = smoothstep(coreSize * 1.4, coreSize * 0.4, coreDist) * 0.6;
  // Outer glow - larger
  float coreGlow = pow(smoothstep(coreSize * 2.5, coreSize * 0.6, coreDist), 2.0) * 0.35;
  float coreEffect = coreInner + coreCorona + coreGlow;

  // === BREATHING RING ===
  float breathe = sin(uTime * 1.5) * 0.012;
  float baseRadius = 0.48 + breathe;
  float thickness = 0.018;

  // Organic distortion
  float noiseA = circularNoise(angle, 1.8, time * 0.35);
  float distort = noiseA * 0.015;
  float ring1Radius = baseRadius + distort;

  // Ring with gradient
  float mainRing = smoothstep(thickness, thickness * 0.25, abs(radius - ring1Radius));
  float gradientAngle = (angle + PI) / (2.0 * PI);
  float ringGradient = 0.03 + gradientAngle * 0.12;

  // Ring glow
  float glowDist = abs(radius - ring1Radius);
  float glow1 = pow(smoothstep(0.05, 0.0, glowDist), 2.0) * 0.25;
  float glow2 = pow(smoothstep(0.1, 0.0, glowDist), 2.5) * 0.12;

  // Total alpha
  float totalAlpha = mainRing + glow1 + glow2;

  // Center fill with cells - brighter like main Orb
  float innerRadius = ring1Radius - thickness * 2.0;
  float centerMask = smoothstep(innerRadius + 0.05, innerRadius - 0.2, radius);
  float cellGlow = cells * 0.65;
  float cellEdgeGlowAlpha = smoothstep(cellThreshold - 0.05, cellThreshold + 0.05, cellField) * 0.3;
  float centerFill = centerMask * (0.35 + cellGlow + cellEdgeGlowAlpha);
  float fillOpacity = 0.7;
  centerFill *= fillOpacity;
  totalAlpha += centerFill;

  // Add core
  totalAlpha += coreEffect * centerMask;

  // === NOIR WARM MONOCHROME COLORS ===
  vec3 darkColor = vec3(0.039, 0.039, 0.039);   // void #0A0A0A
  vec3 midColor = vec3(0.541, 0.525, 0.502);    // ash #8A8680
  vec3 lightColor = vec3(0.961, 0.953, 0.941);  // warmWhite #F5F3F0

  // Grayscale calculation - brighter base like main Orb
  float grayscale = 0.3;
  grayscale += (1.0 - radius) * 0.28;

  // Ring contribution (darker for contrast)
  grayscale -= mainRing * (0.5 - ringGradient * 0.35);
  grayscale += (glow1 + glow2) * 0.08;

  // Cell contribution - brighter cells
  grayscale += cells * 0.35;
  float cellEdgeGlow = smoothstep(cellThreshold - 0.05, cellThreshold + 0.05, cellField) * 0.2;
  grayscale += cellEdgeGlow;

  // Core contribution (brightest) - more intense like main Orb
  grayscale += coreEffect * 0.65;
  grayscale += coreInner * 0.5;

  // Vignette - softer falloff
  float vignette = smoothstep(0.6, 0.2, radius);
  grayscale *= 0.75 + vignette * 0.25;

  grayscale = clamp(grayscale, 0.0, 1.0);

  // Apply color ramp
  vec3 color;
  if (grayscale < 0.5) {
    color = mix(darkColor, midColor, grayscale * 2.0);
  } else {
    color = mix(midColor, lightColor, (grayscale - 0.5) * 2.0);
  }

  // Subtle brightness variation
  float brightnessVar = 0.94 + 0.06 * sin(angle * 2.0 + uTime * 0.4);
  color *= brightnessVar;

  // Breathing brightness
  float breatheBrightness = 1.0 + sin(uTime * 1.5) * 0.02;
  color *= breatheBrightness;

  totalAlpha = clamp(totalAlpha, 0.0, 1.0);

  return vec4(color * totalAlpha, totalAlpha);
}
`)!;

interface MiniOrbProps {
  /** Size of the orb in pixels */
  size?: number;
  /** Callback when orb is pressed */
  onPress?: () => void;
  /** Whether the orb animation is active */
  animated?: boolean;
}

/**
 * MiniOrb - A compact version of the main Orb
 *
 * Uses the same SKSL shader approach as the main Orb but simplified.
 * Maintains key visual elements: organic ring, cellular blobs, watching core.
 */
export default function MiniOrb({
  size = 96,
  onPress,
  animated = true,
}: MiniOrbProps) {
  const clock = useClock();
  const scale = useSharedValue(1);

  // Track time offset for app pause/resume
  const timeOffset = useSharedValue(0);
  const pauseClockValue = useRef<number>(0);

  // Handle app state changes
  useEffect(() => {
    if (!animated) return;

    const handleAppStateChange = (nextState: AppStateStatus) => {
      if (nextState === 'background' || nextState === 'inactive') {
        pauseClockValue.current = clock.value;
      } else if (nextState === 'active' && pauseClockValue.current > 0) {
        const timeMissed = clock.value - pauseClockValue.current;
        timeOffset.value += timeMissed;
        pauseClockValue.current = 0;
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => subscription.remove();
  }, [clock, timeOffset, animated]);

  const uniforms = useDerivedValue(() => {
    'worklet';
    const adjustedTime = animated ? (clock.value - timeOffset.value) / 1000 : 0;
    return {
      uTime: adjustedTime,
      uResolution: [size, size] as [number, number],
    };
  }, [clock, timeOffset, animated, size]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.92, { damping: 15, stiffness: 400 });
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 15, stiffness: 400 });
  };

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress?.();
  };

  const containerSize = size + 8;

  return (
    <AnimatedPressable
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={handlePress}
      style={[styles.touchable, { width: containerSize, height: containerSize }, animatedStyle]}
    >
      <View style={[styles.container, { width: size, height: size, borderRadius: size / 2 }]}>
        <Canvas style={{ width: size, height: size }}>
          <Fill>
            <Shader source={skslSource} uniforms={uniforms} />
          </Fill>
        </Canvas>
      </View>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  touchable: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
