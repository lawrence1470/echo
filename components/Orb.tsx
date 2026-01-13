import React, { useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import {
  Canvas,
  Skia,
  Shader,
  Fill,
  useClock,
} from '@shopify/react-native-skia';
import { SharedValue, useDerivedValue, useSharedValue } from 'react-native-reanimated';

const DOT_MATRIX_SHADER = `
uniform float uTime;
uniform float uIntensity;
uniform float uIsRecording;
uniform vec2 uResolution;

const float PI = 3.14159265358979323846;
const float GRID_SIZE = 28.0;

// Hash and noise functions
vec2 hash2(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return -1.0 + 2.0 * fract(sin(p) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(dot(hash2(i + vec2(0.0, 0.0)), f - vec2(0.0, 0.0)),
        dot(hash2(i + vec2(1.0, 0.0)), f - vec2(1.0, 0.0)), u.x),
    mix(dot(hash2(i + vec2(0.0, 1.0)), f - vec2(0.0, 1.0)),
        dot(hash2(i + vec2(1.0, 1.0)), f - vec2(1.0, 1.1)), u.x),
    u.y
  );
}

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

// Metaball for organic blobs
float metaball(vec2 uv, vec2 center, float radius, float softness) {
  float dist = length(uv - center);
  float blob = radius / (dist + 0.001);
  return pow(clamp(blob, 0.0, 1.0), softness);
}

vec4 main(vec2 fragCoord) {
  vec2 uv = fragCoord / uResolution;
  float cellSize = uResolution.x / GRID_SIZE;
  float dotRadius = cellSize * 0.38;

  // Find which grid cell we're in
  vec2 gridPos = floor(uv * GRID_SIZE);
  vec2 cellCenter = (gridPos + 0.5) / GRID_SIZE;
  vec2 cellUV = fract(uv * GRID_SIZE) - 0.5;

  // Distance from center of cell (for dot shape)
  float distFromCenter = length(cellUV) * cellSize;

  // Only render if within dot radius
  if (distFromCenter > dotRadius * 1.2) {
    return vec4(0.0, 0.0, 0.0, 1.0);
  }

  // Normalized coordinates for effects (-1 to 1)
  vec2 nx = (gridPos - GRID_SIZE / 2.0 + 0.5) / (GRID_SIZE / 2.0);
  float dist = length(nx);
  float angle = atan(nx.y, nx.x);

  float time = uTime * 0.5;

  // Voice reactivity - highly amplified for dramatic response
  float sizeBoost = 1.0 + uIntensity * 2.0;
  float speedBoost = 1.0 + uIntensity * 5.0;
  float pulseBoost = 1.0 + uIntensity * 4.0;
  float spreadBoost = 1.0 + uIntensity * 0.8;

  // Calculate metaball field for organic cells
  float cellField = 0.0;

  // Cell 1 - Large slow drifter (expands dramatically with voice)
  float pulse1 = 1.0 + sin(uTime * 0.8 * speedBoost) * 0.25 * pulseBoost;
  vec2 pos1 = vec2(sin(uTime * 0.12 * speedBoost) * 0.15 * spreadBoost, cos(uTime * 0.1 * speedBoost) * 0.12 * spreadBoost);
  cellField += metaball(nx, pos1, 0.22 * pulse1 * sizeBoost, 1.8);

  // Cell 2 - Medium orbiting (faster orbit with voice)
  float pulse2 = 1.0 + sin(uTime * 1.3 * speedBoost + 1.0) * 0.2 * pulseBoost;
  vec2 pos2 = vec2(cos(uTime * 0.18 * speedBoost + 0.5) * 0.22 * spreadBoost, sin(uTime * 0.15 * speedBoost + 0.5) * 0.18 * spreadBoost);
  cellField += metaball(nx, pos2, 0.18 * pulse2 * sizeBoost, 2.0);

  // Cell 3 - Small faster (erratic movement)
  float pulse3 = 1.0 + sin(uTime * 1.8 * speedBoost + 2.0) * 0.18 * pulseBoost;
  vec2 pos3 = vec2(sin(uTime * 0.25 * speedBoost + 2.0) * 0.26 * spreadBoost, cos(uTime * 0.22 * speedBoost + 1.5) * 0.2 * spreadBoost);
  cellField += metaball(nx, pos3, 0.14 * pulse3 * sizeBoost, 2.2);

  // Cell 4 - Figure-8 pattern (complex movement)
  float pulse4 = 1.0 + sin(uTime * 1.1 * speedBoost + 3.0) * 0.22 * pulseBoost;
  vec2 pos4 = vec2(sin(uTime * 0.16 * speedBoost) * cos(uTime * 0.09 * speedBoost) * 0.3 * spreadBoost, cos(uTime * 0.13 * speedBoost) * 0.16 * spreadBoost);
  cellField += metaball(nx, pos4, 0.16 * pulse4 * sizeBoost, 2.0);

  // Cell 5 - Quick dancer
  float pulse5 = 1.0 + sin(uTime * 2.2 * speedBoost + 4.0) * 0.15 * pulseBoost;
  vec2 pos5 = vec2(cos(uTime * 0.3 * speedBoost + 3.0) * 0.2 * spreadBoost, sin(uTime * 0.28 * speedBoost + 2.5) * 0.24 * spreadBoost);
  cellField += metaball(nx, pos5, 0.12 * pulse5 * sizeBoost, 2.4);

  // Cell 6 - Center nucleus (pulsing core)
  float pulse6 = 1.0 + sin(uTime * 2.5 * speedBoost) * 0.12 * pulseBoost;
  vec2 pos6 = vec2(sin(uTime * 0.08 * speedBoost) * 0.04, cos(uTime * 0.07 * speedBoost) * 0.04);
  cellField += metaball(nx, pos6, 0.15 * pulse6 * sizeBoost, 1.5);

  // Cell 7 - Outer wanderer (appears with voice)
  float pulse7 = 1.0 + sin(uTime * 1.6 * speedBoost + 5.0) * 0.2 * pulseBoost;
  vec2 pos7 = vec2(sin(uTime * 0.2 * speedBoost + 1.0) * 0.28 * spreadBoost, cos(uTime * 0.17 * speedBoost + 2.0) * 0.22 * spreadBoost);
  cellField += metaball(nx, pos7, 0.1 * pulse7 * sizeBoost * (0.5 + uIntensity * 0.8), 2.3);

  // Cell 8 - Satellite (orbits outer edge with voice)
  float pulse8 = 1.0 + sin(uTime * 2.0 * speedBoost + 6.0) * 0.18 * pulseBoost;
  vec2 pos8 = vec2(cos(uTime * 0.35 * speedBoost) * 0.32 * spreadBoost, sin(uTime * 0.32 * speedBoost) * 0.28 * spreadBoost);
  cellField += metaball(nx, pos8, 0.08 * pulse8 * sizeBoost * (0.3 + uIntensity * 1.0), 2.6);

  // Cell threshold - lower threshold with voice reveals more structure
  float cellThreshold = 0.35 - uIntensity * 0.1;
  float cellValue = smoothstep(cellThreshold - 0.12, cellThreshold + 0.18, cellField);

  // Membrane texture - more turbulent with voice
  float membrane = fbm(nx * (4.0 + uIntensity * 3.0) + time * (0.2 + uIntensity * 0.5), 3);
  float cellIntensity = cellValue * (0.6 + membrane * 0.4 + uIntensity * 0.2);

  // Breathing animation - dramatic with voice
  float breathe = sin(uTime * (1.5 + uIntensity * 2.0)) * (0.02 + uIntensity * 0.04) * (1.0 - uIntensity * 0.3);
  float baseRingRadius = 0.36 + breathe + uIsRecording * 0.04 + uIntensity * 0.15;

  // Ring with noise distortion - wild with voice
  float noiseSpeed = 0.3 + uIntensity * 0.8;
  float noiseScale = 2.0 + uIntensity * 2.0;
  float ringNoise = fbm(vec2(angle * noiseScale + time * noiseSpeed, dist * 3.0 + uIntensity * 2.0), 3) - 0.5;
  float distortedRingRadius = baseRingRadius + ringNoise * (0.05 + uIntensity * 0.2);
  float ringDist = abs(dist - distortedRingRadius);
  float ringThickness = 0.04 + uIntensity * 0.06;

  // Main ring - sharper with voice
  float ringIntensity = 0.0;
  float ringFalloff = 2.0 - uIntensity * 0.5;
  if (ringDist < ringThickness * 2.0) {
    ringIntensity = 1.0 - ringDist / (ringThickness * 2.0);
    ringIntensity = pow(ringIntensity, ringFalloff);
  }

  // Ghost rings - more visible with voice
  float innerRingDist = abs(dist - (distortedRingRadius - 0.08 - uIntensity * 0.04));
  float innerRingIntensity = max(0.0, (1.0 - innerRingDist / (ringThickness * 1.8)) * (0.25 + uIntensity * 0.3));

  float outerRingDist = abs(dist - (distortedRingRadius + 0.06 + uIntensity * 0.05));
  float outerRingIntensity = max(0.0, (1.0 - outerRingDist / (ringThickness * 1.5)) * (0.2 + uIntensity * 0.35));

  // Third ghost ring (appears with voice)
  float thirdRingDist = abs(dist - (distortedRingRadius + 0.12 + uIntensity * 0.08));
  float thirdRingIntensity = max(0.0, (1.0 - thirdRingDist / (ringThickness * 1.2)) * uIntensity * 0.4);

  // Glow - expands dramatically with voice
  float glowRadius = 0.15 + uIntensity * 0.25;
  float glow = 0.0;
  if (dist < distortedRingRadius + glowRadius) {
    glow = pow(1.0 - dist / (distortedRingRadius + glowRadius), 2.0) * (0.3 + uIntensity * 0.4);
  }

  // Combine effects
  float intensity = 0.04 + uIntensity * 0.04;

  // Cells inside ring - more visible with voice
  if (dist < distortedRingRadius - ringThickness * 0.5) {
    intensity = max(intensity, cellIntensity * (0.8 + uIntensity * 0.3) + glow);
  }

  // All rings - layer them up
  intensity = max(intensity, ringIntensity * (0.9 + uIntensity * 0.1));
  intensity = max(intensity, innerRingIntensity);
  intensity = max(intensity, outerRingIntensity);
  intensity = max(intensity, thirdRingIntensity);
  intensity = max(intensity, glow * (0.5 + uIntensity * 0.3));

  // Pulse wave effect (ripples outward with voice)
  float pulseWave = sin(dist * 12.0 - uTime * 3.0 * speedBoost) * 0.5 + 0.5;
  intensity += pulseWave * uIntensity * 0.15 * (1.0 - dist);

  // Breathing brightness - varies with voice
  float breatheSpeed = 1.5 + uIntensity * 1.5;
  float breatheBrightness = 1.0 + sin(uTime * breatheSpeed) * (0.03 + uIntensity * 0.08);
  intensity *= breatheBrightness;
  intensity *= 1.0 + uIntensity * 0.7;
  intensity = clamp(intensity, 0.04, 1.0);

  // Size variation - dots grow dramatically with voice and cell field
  float cellSizeBoost = cellField > cellThreshold ? 0.15 + uIntensity * 0.1 : 0.0;
  float ringSizeBoost = ringIntensity > 0.3 ? 0.1 : 0.0;
  float voiceSizeBoost = uIntensity * 0.25;
  float sizeVar = 1.0 + cellSizeBoost + ringSizeBoost + voiceSizeBoost;

  // Dots near ring edge get bigger with voice
  float edgeProximity = 1.0 - abs(dist - distortedRingRadius) * 5.0;
  edgeProximity = clamp(edgeProximity, 0.0, 1.0);
  sizeVar += edgeProximity * uIntensity * 0.2;

  float adjustedRadius = dotRadius * sizeVar;
  float dotMask = smoothstep(adjustedRadius, adjustedRadius - 1.5, distFromCenter);

  vec3 color = vec3(intensity);
  return vec4(color * dotMask, dotMask);
}
`;

interface OrbProps {
  intensity?: SharedValue<number>;
  size?: number;
  isRecording?: boolean;
}

export default function Orb({
  intensity,
  size = 300,
  isRecording = false
}: OrbProps) {
  const clock = useClock();

  const shaderSource = useMemo(() => {
    try {
      return Skia.RuntimeEffect.Make(DOT_MATRIX_SHADER);
    } catch (e) {
      console.error('Failed to compile DotMatrixOrb shader:', e);
      return null;
    }
  }, []);

  const fallbackIntensity = useSharedValue(0);
  const safeIntensity = intensity ?? fallbackIntensity;

  const uniforms = useDerivedValue(() => {
    'worklet';
    return {
      uTime: clock.value / 1000,
      uIntensity: safeIntensity.value,
      uIsRecording: isRecording ? 1 : 0,
      uResolution: [size, size] as [number, number],
    };
  }, [clock, safeIntensity, isRecording, size]);

  if (!shaderSource) {
    return <View style={[styles.container, { width: size, height: size }]} />;
  }

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Canvas style={{ width: size, height: size }}>
        <Fill>
          <Shader source={shaderSource} uniforms={uniforms} />
        </Fill>
      </Canvas>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
    borderRadius: 60,
  },
});
