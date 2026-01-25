import React from 'react';
import { StyleSheet, View } from 'react-native';
import {
  Canvas,
  Shader,
  Skia,
  Fill,
  useClock,
} from '@shopify/react-native-skia';
import { GestureDetector, Gesture } from 'react-native-gesture-handler';
import Animated, {
  SharedValue,
  useDerivedValue,
  useSharedValue,
  useAnimatedReaction,
  withSpring,
} from 'react-native-reanimated';

// Custom hook that caps large time gaps to prevent animation jumps on app resume
// When app goes to background, clock.value continues accumulating time.
// On resume, delta would be huge (seconds/minutes), causing animation to jump.
// This hook caps large deltas to ~16ms (normal frame time) for smooth continuity.
function useSmoothClock() {
  const clock = useClock();
  const smoothTime = useSharedValue(0);
  const lastClockValue = useSharedValue(0);

  useAnimatedReaction(
    () => clock.value,
    (currentClock) => {
      'worklet';
      if (lastClockValue.value === 0) {
        lastClockValue.value = currentClock;
        return;
      }
      const delta = currentClock - lastClockValue.value;
      lastClockValue.value = currentClock;

      // Cap large gaps to ~16ms (normal frame time)
      // This handles app resume gracefully - animation continues from where it was
      const cappedDelta = delta > 100 ? 16 : delta;
      smoothTime.value += cappedDelta;
    },
    []
  );

  return smoothTime;
}

// SKSL shader with organic cellular blobs and touch deformation
const skslSource = Skia.RuntimeEffect.Make(`
uniform float uTime;
uniform float uIntensity;
uniform float uIsRecording;
uniform vec2 uResolution;

// Touch interaction uniforms
uniform vec2 uPullOffset;    // How far pulled from center (in pixels)
uniform vec2 uTouchPos;      // Normalized touch position (0-1)
uniform float uIsDragging;   // 1.0 when actively dragging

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

// === TOUCH DEFORMATION FUNCTION ===
vec2 applyTouchDeformation(vec2 uv, float time) {
  vec2 result = uv;

  // Normalize pull offset
  vec2 pull = uPullOffset / uResolution;
  float pullMag = length(pull);
  float distFromCenter = length(uv);

  // 1. Elastic stretch in pull direction
  // Center moves most, edges move less (falloff)
  float stretchFalloff = 1.0 - smoothstep(0.0, 0.7, distFromCenter);
  result -= pull * stretchFalloff * 0.5 * uIsDragging;

  // 2. Touch point bulge effect
  if (uIsDragging > 0.1) {
    vec2 touchUV = uTouchPos * 2.0 - 1.0;  // Convert to -1 to 1 range
    touchUV.x *= uResolution.x / uResolution.y;  // Correct aspect
    vec2 delta = result - touchUV;
    float touchDist = length(delta);
    // Gaussian bulge at touch point
    float bulge = exp(-touchDist * touchDist * 6.0) * 0.12 * uIsDragging;
    result += normalize(delta + 0.001) * bulge;
  }

  // 3. Wobble effect (spring oscillation on release)
  // When not dragging, pullMag still has residual value during spring back
  float wobbleActive = (1.0 - uIsDragging) * pullMag;
  float wobblePhase = time * 15.0;
  float wobbleDecay = exp(-pullMag * 3.0);
  float wobble = sin(wobblePhase + distFromCenter * 12.0) * wobbleActive * 0.15 * wobbleDecay;
  result += normalize(uv + 0.001) * wobble;

  return result;
}

vec4 main(vec2 fragCoord) {
  vec2 uv = (fragCoord / uResolution) * 2.0 - 1.0;
  float aspect = uResolution.x / uResolution.y;
  uv.x *= aspect;

  // Apply touch deformation to UV coordinates
  uv = applyTouchDeformation(uv, uTime);

  float radius = length(uv);
  float angle = atan(uv.y, uv.x);

  float time = uTime * 0.4;

  // === ORGANIC CELLULAR BLOBS ===
  // Use metaball technique for smooth organic merging
  float cellField = 0.0;

  // 8 cells with varied sizes and organic movement
  // Each cell has unique movement pattern

  // Voice reactivity factors
  float sizeBoost = 1.0 + uIntensity * 0.8;        // Cells grow with voice
  float speedBoost = 1.0 + uIntensity * 2.0;       // Movement speeds up
  float pulseBoost = 1.0 + uIntensity * 1.5;       // Pulsing intensifies
  float spreadBoost = 1.0 + uIntensity * 0.4;      // Cells spread outward

  // Cell 1 - Large, slow drifter
  float pulse1 = 1.0 + sin(uTime * 0.8 * speedBoost) * 0.15 * pulseBoost;
  vec2 pos1 = vec2(
    sin(uTime * 0.12 * speedBoost) * 0.15 * spreadBoost,
    cos(uTime * 0.1 * speedBoost) * 0.12 * spreadBoost
  );
  cellField += metaball(uv, pos1, 0.08 * pulse1 * sizeBoost, 2.0);

  // Cell 2 - Medium, orbiting
  float pulse2 = 1.0 + sin(uTime * 1.1 * speedBoost + 1.0) * 0.12 * pulseBoost;
  vec2 pos2 = vec2(
    cos(uTime * 0.15 * speedBoost + 0.5) * 0.22 * spreadBoost,
    sin(uTime * 0.13 * speedBoost + 0.5) * 0.18 * spreadBoost
  );
  cellField += metaball(uv, pos2, 0.065 * pulse2 * sizeBoost, 2.2);

  // Cell 3 - Small, faster
  float pulse3 = 1.0 + sin(uTime * 1.4 * speedBoost + 2.0) * 0.1 * pulseBoost;
  vec2 pos3 = vec2(
    sin(uTime * 0.2 * speedBoost + 2.0) * 0.25 * spreadBoost,
    cos(uTime * 0.18 * speedBoost + 1.5) * 0.2 * spreadBoost
  );
  cellField += metaball(uv, pos3, 0.045 * pulse3 * sizeBoost, 2.5);

  // Cell 4 - Medium, figure-8 pattern
  float pulse4 = 1.0 + sin(uTime * 0.9 * speedBoost + 3.0) * 0.13 * pulseBoost;
  vec2 pos4 = vec2(
    sin(uTime * 0.14 * speedBoost) * cos(uTime * 0.07 * speedBoost) * 0.28 * spreadBoost,
    cos(uTime * 0.11 * speedBoost) * 0.15 * spreadBoost
  );
  cellField += metaball(uv, pos4, 0.055 * pulse4 * sizeBoost, 2.3);

  // Cell 5 - Tiny, quick
  float pulse5 = 1.0 + sin(uTime * 1.8 * speedBoost + 4.0) * 0.08 * pulseBoost;
  vec2 pos5 = vec2(
    cos(uTime * 0.25 * speedBoost + 3.0) * 0.18 * spreadBoost,
    sin(uTime * 0.22 * speedBoost + 2.5) * 0.22 * spreadBoost
  );
  cellField += metaball(uv, pos5, 0.035 * pulse5 * sizeBoost, 2.8);

  // Cell 6 - Large, slow breathing
  float pulse6 = 1.0 + sin(uTime * 0.6 * speedBoost + 5.0) * 0.18 * pulseBoost;
  vec2 pos6 = vec2(
    cos(uTime * 0.08 * speedBoost + 4.0) * 0.12 * spreadBoost,
    sin(uTime * 0.09 * speedBoost + 3.5) * 0.2 * spreadBoost
  );
  cellField += metaball(uv, pos6, 0.07 * pulse6 * sizeBoost, 2.1);

  // Cell 7 - Medium, erratic
  float pulse7 = 1.0 + sin(uTime * 1.2 * speedBoost + 6.0) * 0.1 * pulseBoost;
  vec2 pos7 = vec2(
    sin(uTime * 0.17 * speedBoost + 1.0) * 0.2 * spreadBoost + cos(uTime * 0.3 * speedBoost) * 0.05,
    cos(uTime * 0.14 * speedBoost + 2.0) * 0.16 * spreadBoost
  );
  cellField += metaball(uv, pos7, 0.05 * pulse7 * sizeBoost, 2.4);

  // Cell 8 - Tiny nucleus
  float pulse8 = 1.0 + sin(uTime * 2.0 * speedBoost) * 0.05 * pulseBoost;
  vec2 pos8 = vec2(
    sin(uTime * 0.05 * speedBoost) * 0.03,
    cos(uTime * 0.06 * speedBoost) * 0.03
  );
  cellField += metaball(uv, pos8, 0.04 * pulse8 * sizeBoost, 1.8);

  // Threshold the metaball field for cell-like appearance
  float cellThreshold = 0.45 + uIntensity * 0.1;
  float cells = smoothstep(cellThreshold - 0.15, cellThreshold + 0.1, cellField);

  // Add subtle internal membrane texture
  float membrane = fbm(uv * 8.0 + uTime * 0.2, 3);
  cells *= 0.85 + membrane * 0.15;

  // === BREATHING ANIMATION ===
  float idleFactor = 1.0 - uIntensity;
  float breathe = sin(uTime * 1.5) * 0.015 * idleFactor;
  float recordingBoost = uIsRecording * 0.03;

  // === RING CALCULATIONS ===
  float baseRadius = 0.52 + breathe + recordingBoost + uIntensity * 0.04;
  float ringThickness = 0.014 + uIntensity * 0.012;

  // Multi-layer rings
  float mainRing = calculateRing(uv, baseRadius, ringThickness, time, angle, uIntensity);
  float innerGhost = calculateRing(uv, baseRadius - 0.04, ringThickness * 0.7, time * 0.8, angle, uIntensity * 0.5) * 0.25;
  float outerGhost = calculateRing(uv, baseRadius + 0.035, ringThickness * 0.6, time * 1.2, angle, uIntensity * 0.7) * 0.2;

  // Glow calculations
  float slowNoise = circularNoise(angle, 2.0, time * 0.4, 5);
  float medNoise = circularNoise(angle * 2.0, 1.5, time * 0.6 + 5.0, 4);
  float angularNoise = slowNoise * 0.7 + medNoise * 0.3;
  float distortion = angularNoise * (0.06 + uIntensity * 0.1);
  float distortedRadius = baseRadius + distortion;
  float dist = abs(radius - distortedRadius);

  // Layered glow
  float glow1 = pow(smoothstep(0.15, 0.0, dist), 1.5) * 0.4;
  float glow2 = pow(smoothstep(0.3, 0.0, dist), 2.0) * 0.2;
  float glow3 = pow(smoothstep(0.5, 0.0, dist), 2.5) * 0.1;
  float ambientGlow = pow(smoothstep(0.8, 0.2, dist), 3.0) * 0.05;

  // Combine rings
  float combinedRings = mainRing + innerGhost + outerGhost;
  float totalAlpha = combinedRings + glow1 + glow2 + glow3 + ambientGlow;

  // Voice reactivity
  float pulse = 1.0 + uIntensity * 0.5;
  totalAlpha *= pulse;

  // === CENTER FILL WITH CELLS ===
  float innerRadius = distortedRadius - ringThickness * 2.0;
  float centerMask = smoothstep(innerRadius + 0.05, innerRadius - 0.2, radius);

  // Bioluminescent glow from cells
  float cellGlow = cells * 0.6;
  float cellEdgeGlow = smoothstep(cellThreshold - 0.05, cellThreshold + 0.05, cellField) * 0.3;

  // Combine cell effects with center fill
  float centerFill = centerMask * (0.3 + cellGlow + cellEdgeGlow);
  float fillOpacity = 0.6 + uIntensity * 0.25;
  centerFill *= fillOpacity;
  totalAlpha += centerFill;

  // === JET BLACK COLOR SCHEME ===
  vec3 jetBlack = vec3(0.02);    // True jet black
  vec3 darkCharcoal = vec3(0.06); // Dark charcoal
  vec3 charcoal = vec3(0.12);     // Charcoal for highlights

  // Create dark grayscale from effects
  float darkness = 0.3;
  darkness += (1.0 - radius) * 0.15;            // Slightly lighter toward center
  darkness += cells * 0.25;                      // Cells add subtle variation
  darkness += cellEdgeGlow * 0.15;              // Cell edges glow subtly
  darkness += (glow1 + glow2) * 0.08;           // Ring glow
  darkness -= combinedRings * 0.1;              // Ring is darkest
  darkness += uIntensity * 0.1;                 // Voice adds subtle brightness
  darkness = clamp(darkness, 0.0, 1.0);

  // Apply 3-color dark ramp
  vec3 color;
  if (darkness < 0.5) {
    color = mix(jetBlack, darkCharcoal, darkness * 2.0);
  } else {
    color = mix(darkCharcoal, charcoal, (darkness - 0.5) * 2.0);
  }

  // Subtle variation for organic feel
  float brightnessVar = 0.95 + 0.05 * sin(angle * 2.0 + uTime * 0.5);
  color *= brightnessVar;

  // Breathing - very subtle in dark mode
  float breatheBrightness = 1.0 + sin(uTime * 1.5) * 0.015 * idleFactor;
  color *= breatheBrightness;

  totalAlpha = clamp(totalAlpha, 0.0, 1.0);

  return vec4(color * totalAlpha, totalAlpha);
}
`)!;

// Snappy spring configuration for responsive feel
const SNAPPY_SPRING = {
  damping: 20,
  stiffness: 300,
  mass: 1,
};

interface OrbProps {
  intensity?: SharedValue<number>;
  size?: number;
  isRecording?: boolean;
  /** Enable drag interaction (default: true) */
  interactive?: boolean;
}

export default function Orb({
  intensity,
  size = 250,
  isRecording = false,
  interactive = true,
}: OrbProps) {
  // Use smooth clock that caps large time gaps (handles app resume gracefully)
  const smoothTime = useSmoothClock();

  // Stable fallback SharedValue for optional intensity prop
  // This prevents conditional SharedValue creation which causes threading issues
  const fallbackIntensity = useSharedValue(0);
  const safeIntensity = intensity ?? fallbackIntensity;

  // === TOUCH INTERACTION STATE ===
  // Touch state for shader deformation (stretch effect only, no position movement)
  const touchX = useSharedValue(size / 2);
  const touchY = useSharedValue(size / 2);
  const pullX = useSharedValue(0);
  const pullY = useSharedValue(0);
  const isDragging = useSharedValue(0);

  // Pan gesture for stretch deformation
  const panGesture = Gesture.Pan()
    .enabled(interactive)
    .minDistance(0)
    .minPointers(1)
    .maxPointers(1)
    .hitSlop({ left: 20, right: 20, top: 20, bottom: 20 })
    .onStart((e) => {
      'worklet';
      isDragging.value = 1;
      touchX.value = e.x;
      touchY.value = e.y;
    })
    .onUpdate((e) => {
      'worklet';
      // Update touch position for bulge effect
      touchX.value = e.x;
      touchY.value = e.y;

      // Track pull for shader stretch deformation
      pullX.value = e.translationX;
      pullY.value = e.translationY;
    })
    .onEnd((e) => {
      'worklet';
      // Smooth transition out of dragging state
      isDragging.value = withSpring(0, { damping: 25, stiffness: 200 });

      // Spring back stretch values (creates wobble effect on release)
      pullX.value = withSpring(0, {
        ...SNAPPY_SPRING,
        velocity: e.velocityX * 0.05,
      });
      pullY.value = withSpring(0, {
        ...SNAPPY_SPRING,
        velocity: e.velocityY * 0.05,
      });
    });

  // Tap gesture for immediate visual feedback (bulge at touch point)
  const tapGesture = Gesture.Tap()
    .enabled(interactive)
    .onStart((e) => {
      'worklet';
      touchX.value = e.x;
      touchY.value = e.y;
      isDragging.value = 0.5; // Partial press effect
    })
    .onEnd(() => {
      'worklet';
      isDragging.value = withSpring(0, { damping: 25, stiffness: 200 });
    });

  // Combine gestures - tap and pan work together
  const gesture = Gesture.Simultaneous(tapGesture, panGesture);

  // Combined uniforms including touch data
  const uniforms = useDerivedValue(() => {
    'worklet';
    return {
      uTime: smoothTime.value / 1000,
      uIntensity: safeIntensity.value,
      uIsRecording: isRecording ? 1 : 0,
      uResolution: [size, size] as [number, number],
      // Touch uniforms for shader deformation
      uPullOffset: [pullX.value, pullY.value] as [number, number],
      uTouchPos: [touchX.value / size, touchY.value / size] as [number, number],
      uIsDragging: isDragging.value,
    };
  });

  return (
    <View style={[styles.wrapper, { width: size, height: size }]}>
      <View style={[styles.container, { width: size, height: size }]}>
        <Canvas style={{ width: size, height: size }}>
          <Fill>
            <Shader source={skslSource} uniforms={uniforms} />
          </Fill>
        </Canvas>
      </View>
      {/* Touch overlay - sits on top of canvas to receive all gestures */}
      <GestureDetector gesture={gesture}>
        <Animated.View style={[styles.touchOverlay, { width: size, height: size }]} />
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'relative',
  },
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  touchOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    backgroundColor: 'transparent',
  },
});
