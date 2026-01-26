import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, AppState, AppStateStatus } from 'react-native';
import {
  Canvas,
  Shader,
  Skia,
  Fill,
  useClock,
} from '@shopify/react-native-skia';
import { SharedValue, useDerivedValue, useSharedValue } from 'react-native-reanimated';
import { OrbStage } from './OrbResponseLoader';

// SKSL shader with organic cellular blobs
const skslSource = Skia.RuntimeEffect.Make(`
uniform float uTime;
uniform float uIntensity;
uniform float uIsRecording;
uniform vec2 uResolution;

const float PI = 3.14159265358979323846;

// Hash functions for noise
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
  for (int i = 0; i < 6; i++) {
    if (i >= octaves) break;
    value += amplitude * noise(p);
    p *= 2.0;
    amplitude *= 0.5;
  }
  return value;
}

// Seamless circular noise
float circularNoise(float angle, float noiseScale, float timeOffset, int octaves) {
  vec2 circlePos = vec2(cos(angle), sin(angle)) * noiseScale;
  return fbm(circlePos + timeOffset, octaves);
}

// Smooth metaball function - creates organic blob with falloff
float metaball(vec2 uv, vec2 center, float radius, float softness) {
  float dist = length(uv - center);
  // Smoother falloff for organic feel
  float blob = radius / (dist + 0.001);
  return pow(clamp(blob, 0.0, 1.0), softness);
}

// Calculate ring with distortion
float calculateRing(vec2 uv, float baseRad, float thickness, float time, float angle, float intensity) {
  float radius = length(uv);

  float slowNoise = circularNoise(angle, 2.0, time * 0.4, 5);
  float medNoise = circularNoise(angle * 2.0, 1.5, time * 0.6 + 5.0, 4);
  float fastNoise = circularNoise(angle * 3.0, 1.0, time * 1.0 + 10.0, 3);

  float angularNoise = slowNoise * 0.6 + medNoise * 0.3 + fastNoise * 0.1;
  float distortion = angularNoise * (0.06 + intensity * 0.1);

  float distortedRadius = baseRad + distortion;
  float dist = abs(radius - distortedRadius);

  return smoothstep(thickness * 1.5, thickness * 0.2, dist);
}

vec4 main(vec2 fragCoord) {
  vec2 uv = (fragCoord / uResolution) * 2.0 - 1.0;
  float aspect = uResolution.x / uResolution.y;
  uv.x *= aspect;

  float radius = length(uv);
  float angle = atan(uv.y, uv.x);

  float time = uTime * 0.4;

  // === ORGANIC CELLULAR BLOBS ===
  // Use metaball technique for smooth organic merging
  float cellField = 0.0;

  // 8 cells with varied sizes and organic movement
  // Each cell has unique movement pattern

  // Voice reactivity - SIZE and GLOW only, NOT speed (prevents spazzing)
  // Following same pattern as core: steady rhythm, reactive size/brightness
  float sizeBoost = 1.0 + uIntensity * 0.5;        // Cells grow with voice
  float spreadBoost = 1.0 + uIntensity * 0.3;      // Cells spread outward slightly
  float glowBoost = 1.0 + uIntensity * 0.4;        // Cells glow brighter

  // Cell 1 - Large, slow drifter
  float pulse1 = 1.0 + sin(uTime * 0.8) * 0.15;
  vec2 pos1 = vec2(
    sin(uTime * 0.12) * 0.15 * spreadBoost,
    cos(uTime * 0.1) * 0.12 * spreadBoost
  );
  cellField += metaball(uv, pos1, 0.08 * pulse1 * sizeBoost, 2.0);

  // Cell 2 - Medium, orbiting
  float pulse2 = 1.0 + sin(uTime * 1.1 + 1.0) * 0.12;
  vec2 pos2 = vec2(
    cos(uTime * 0.15 + 0.5) * 0.22 * spreadBoost,
    sin(uTime * 0.13 + 0.5) * 0.18 * spreadBoost
  );
  cellField += metaball(uv, pos2, 0.065 * pulse2 * sizeBoost, 2.2);

  // Cell 3 - Small, faster
  float pulse3 = 1.0 + sin(uTime * 1.4 + 2.0) * 0.1;
  vec2 pos3 = vec2(
    sin(uTime * 0.2 + 2.0) * 0.25 * spreadBoost,
    cos(uTime * 0.18 + 1.5) * 0.2 * spreadBoost
  );
  cellField += metaball(uv, pos3, 0.045 * pulse3 * sizeBoost, 2.5);

  // Cell 4 - Medium, figure-8 pattern
  float pulse4 = 1.0 + sin(uTime * 0.9 + 3.0) * 0.13;
  vec2 pos4 = vec2(
    sin(uTime * 0.14) * cos(uTime * 0.07) * 0.28 * spreadBoost,
    cos(uTime * 0.11) * 0.15 * spreadBoost
  );
  cellField += metaball(uv, pos4, 0.055 * pulse4 * sizeBoost, 2.3);

  // Cell 5 - Tiny, quick
  float pulse5 = 1.0 + sin(uTime * 1.8 + 4.0) * 0.08;
  vec2 pos5 = vec2(
    cos(uTime * 0.25 + 3.0) * 0.18 * spreadBoost,
    sin(uTime * 0.22 + 2.5) * 0.22 * spreadBoost
  );
  cellField += metaball(uv, pos5, 0.035 * pulse5 * sizeBoost, 2.8);

  // Cell 6 - Large, slow breathing
  float pulse6 = 1.0 + sin(uTime * 0.6 + 5.0) * 0.18;
  vec2 pos6 = vec2(
    cos(uTime * 0.08 + 4.0) * 0.12 * spreadBoost,
    sin(uTime * 0.09 + 3.5) * 0.2 * spreadBoost
  );
  cellField += metaball(uv, pos6, 0.07 * pulse6 * sizeBoost, 2.1);

  // Cell 7 - Medium, wandering
  float pulse7 = 1.0 + sin(uTime * 1.2 + 6.0) * 0.1;
  vec2 pos7 = vec2(
    sin(uTime * 0.17 + 1.0) * 0.2 * spreadBoost + cos(uTime * 0.3) * 0.05,
    cos(uTime * 0.14 + 2.0) * 0.16 * spreadBoost
  );
  cellField += metaball(uv, pos7, 0.05 * pulse7 * sizeBoost, 2.4);

  // Cell 8 - Tiny nucleus
  float pulse8 = 1.0 + sin(uTime * 2.0) * 0.05;
  vec2 pos8 = vec2(
    sin(uTime * 0.05) * 0.03,
    cos(uTime * 0.06) * 0.03
  );
  cellField += metaball(uv, pos8, 0.04 * pulse8 * sizeBoost, 1.8);

  // Threshold the metaball field for cell-like appearance
  float cellThreshold = 0.45;  // Constant threshold for smooth transitions
  float cells = smoothstep(cellThreshold - 0.15, cellThreshold + 0.1, cellField);

  // Add subtle internal membrane texture
  float membrane = fbm(uv * 8.0 + uTime * 0.2, 3);
  cells *= 0.85 + membrane * 0.15;

  // Apply glow boost - cells brighten with voice
  cells *= glowBoost;

  // === INTENSE CORE - The Watching Center ===
  // Subtle drift when idle, locks on when recording
  float coreDriftAmount = 0.05 * (1.0 - uIsRecording * 0.9);
  vec2 corePos = vec2(
    sin(uTime * 0.12) * coreDriftAmount + cos(uTime * 0.17) * coreDriftAmount * 0.4,
    cos(uTime * 0.14) * coreDriftAmount + sin(uTime * 0.09) * coreDriftAmount * 0.5
  );

  // Core distance from current position
  float coreDist = length(uv - corePos);

  // Steady pulsing - NOT tied to audio intensity (prevents spazzing)
  float corePulse = 1.0 + sin(uTime * 1.8) * 0.12;
  float coreSize = 0.07 * corePulse;

  // Recording makes core slightly larger and more present
  coreSize *= 1.0 + uIsRecording * 0.25;

  // Sharp inner core - the "pupil"
  float coreInner = smoothstep(coreSize * 0.5, coreSize * 0.15, coreDist);

  // Bright corona around core
  float coreCorona = smoothstep(coreSize * 1.4, coreSize * 0.4, coreDist) * 0.6;

  // Outer glow - awareness radius
  float coreGlow = pow(smoothstep(coreSize * 2.5, coreSize * 0.6, coreDist), 2.0) * 0.35;

  // Combined core effect - stable, not tied to fluctuating audio
  float coreEffect = coreInner + coreCorona + coreGlow;

  // Recording intensification - steady, not erratic
  coreEffect *= 1.0 + uIsRecording * 0.2;

  // === BREATHING ANIMATION ===
  float idleFactor = 1.0 - uIntensity;
  float breathe = sin(uTime * 1.5) * 0.015 * idleFactor;
  float recordingBoost = uIsRecording * 0.03;

  // === MAIN RING WITH GRADIENT ===
  float baseRadius = 0.52 + breathe + recordingBoost + uIntensity * 0.04;
  float thickness = 0.022;

  // Minimal distortion - clean look
  float noiseA = circularNoise(angle, 2.0, time * 0.4, 5);
  float distort = noiseA * 0.012;

  float ring1Radius = baseRadius + distort;
  float mainRing = smoothstep(thickness, thickness * 0.3, abs(radius - ring1Radius));

  // Gradient around circumference - dark at top, lighter at bottom
  float gradientAngle = (angle + PI) / (2.0 * PI);  // 0-1 around circle
  float ringGradient = 0.08 + gradientAngle * 0.25;  // Dark to lighter

  // Single clean ring
  float combinedRings = mainRing;
  float ringDarkness = ringGradient;


  // Glow uses ring1's distortion for consistency
  float glowDist = abs(radius - ring1Radius);

  // Tighter glow - sharp falloff
  float glow1 = pow(smoothstep(0.06, 0.0, glowDist), 2.0) * 0.3;
  float glow2 = pow(smoothstep(0.12, 0.0, glowDist), 2.5) * 0.15;

  // Total alpha from rings and glow
  float totalAlpha = combinedRings + glow1 + glow2;

  // Voice reactivity
  float voicePulse = 1.0 + uIntensity * 0.5;
  totalAlpha *= voicePulse;

  // === CENTER FILL WITH CELLS ===
  float innerRadius = ring1Radius - thickness * 2.0;
  float centerMask = smoothstep(innerRadius + 0.05, innerRadius - 0.2, radius);

  // Bioluminescent glow from cells
  float cellGlow = cells * 0.6;
  float cellEdgeGlow = smoothstep(cellThreshold - 0.05, cellThreshold + 0.05, cellField) * 0.3;

  // Combine cell effects with center fill
  float centerFill = centerMask * (0.3 + cellGlow + cellEdgeGlow);
  float fillOpacity = 0.6 + uIntensity * 0.25;
  centerFill *= fillOpacity;
  totalAlpha += centerFill;

  // Add intense core to alpha - makes it prominent
  totalAlpha += coreEffect * centerMask;

  // === COLOR GRADIENT - NOIR WARM MONOCHROME ===
  // Deep blacks + warm stone grays - sophisticated, premium look
  vec3 darkColor = vec3(0.039, 0.039, 0.039);   // void #0A0A0A - true black
  vec3 midColor = vec3(0.541, 0.525, 0.502);    // ash #8A8680 - warm mid gray
  vec3 lightColor = vec3(0.961, 0.953, 0.941);  // warmWhite #F5F3F0 - creamy white

  // Recording tint - subtle warm shift
  vec3 recordingTint = vec3(0.98, 0.97, 0.95) * uIsRecording + vec3(1.0) * (1.0 - uIsRecording);

  // Create grayscale from effects - NOIR palette favors contrast
  float grayscale = 0.25;                         // Deeper base for void blacks
  grayscale += (1.0 - radius) * 0.25;             // Brighter toward center

  // VARIATION C: Layer separation - distinct ring vs cells vs core
  // Layer 1: Rings - varied darkness based on which ring
  grayscale -= combinedRings * (0.4 - ringDarkness * 0.5);  // Rings with varied darkness
  grayscale += (glow1 + glow2) * 0.08;                       // Subtle ring glow

  // Layer 2: Cells - mid-tone, organic movement
  grayscale += cells * 0.3;                       // Cells are mid-bright
  grayscale += cellEdgeGlow * 0.15;               // Cell edges have subtle glow

  // Layer 3: Core - brightest, intense focal point against void
  grayscale += coreEffect * 0.6;                  // Core stands out more with deeper darks
  grayscale += coreInner * 0.45;                  // Inner core burns bright - warm white

  // Voice adds brightness across all layers
  grayscale += uIntensity * 0.1;

  // VARIATION B: Edge vignette - darker perimeter draws eye to center
  float vignette = smoothstep(0.6, 0.2, radius);  // Dark falloff at edges
  grayscale *= 0.7 + vignette * 0.3;              // Apply vignette darkening

  grayscale = clamp(grayscale, 0.0, 1.0);

  // Apply 3-color ramp
  vec3 color;
  if (grayscale < 0.5) {
    color = mix(darkColor, midColor, grayscale * 2.0);
  } else {
    color = mix(midColor, lightColor, (grayscale - 0.5) * 2.0);
  }
  color *= recordingTint;

  // Subtle variation for organic feel
  float brightnessVar = 0.92 + 0.08 * sin(angle * 2.0 + uTime * 0.5);
  color *= brightnessVar;

  // Breathing brightness
  float breatheBrightness = 1.0 + sin(uTime * 1.5) * 0.025 * idleFactor;
  color *= breatheBrightness;

  totalAlpha = clamp(totalAlpha, 0.0, 1.0);

  return vec4(color * totalAlpha, totalAlpha);
}
`)!;

interface OrbProps {
  intensity?: SharedValue<number>;
  size?: number;
  isRecording?: boolean;
  orbStage?: OrbStage;
}

export default function Orb({ intensity, size = 250, isRecording = false, orbStage = 'idle' }: OrbProps) {
  const clock = useClock();

  // Track time offset to handle app pause/resume without animation catchup
  // Using shared values so they're accessible from worklets
  const timeOffset = useSharedValue(0);
  const pauseClockValue = useRef<number>(0);

  // Handle app state changes to prevent animation catchup after pause
  useEffect(() => {
    const handleAppStateChange = (nextState: AppStateStatus) => {
      if (nextState === 'background' || nextState === 'inactive') {
        // Store the clock value when going to background
        pauseClockValue.current = clock.value;
      } else if (nextState === 'active' && pauseClockValue.current > 0) {
        // When coming back, add the time we missed to the offset
        // This effectively "pauses" the animation while backgrounded
        const timeMissed = clock.value - pauseClockValue.current;
        timeOffset.value += timeMissed;
        pauseClockValue.current = 0;
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => subscription.remove();
  }, [clock, timeOffset]);

  // Stable fallback SharedValue for optional intensity prop
  // This prevents conditional SharedValue creation which causes threading issues
  const fallbackIntensity = useSharedValue(0);
  const safeIntensity = intensity ?? fallbackIntensity;

  // Single useDerivedValue with worklet directive to avoid nested derived value crashes
  // The 'worklet' directive ensures this runs on the UI thread safely
  const uniforms = useDerivedValue(() => {
    'worklet';
    // Calculate adjusted time that doesn't include background time
    const adjustedTime = (clock.value - timeOffset.value) / 1000;
    return {
      uTime: adjustedTime,
      uIntensity: safeIntensity.value,
      uIsRecording: isRecording ? 1 : 0,
      uResolution: [size, size] as [number, number],
    };
  }, [clock, timeOffset, safeIntensity, isRecording, size]);

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Canvas style={{ width: size, height: size }}>
        <Fill>
          <Shader source={skslSource} uniforms={uniforms} />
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
  },
});
