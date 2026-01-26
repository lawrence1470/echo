import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, AppState, AppStateStatus } from 'react-native';
import {
  Canvas,
  Shader,
  Skia,
  Fill,
  useClock,
} from '@shopify/react-native-skia';
import { SharedValue, useDerivedValue, useSharedValue, withTiming, Easing } from 'react-native-reanimated';
import { OrbStage } from './OrbResponseLoader';

// Map OrbStage to numeric values for shader
const STAGE_VALUES: Record<OrbStage, number> = {
  idle: 0,
  transcribing: 1,
  thinking: 2,
  complete: 3,
};

// Transition durations by target state (ms)
const TRANSITION_DURATIONS: Record<OrbStage, number> = {
  idle: 500,         // Gentle return to rest
  transcribing: 250, // Quick entry to processing
  thinking: 350,     // Deliberate transition
  complete: 300,     // Smooth completion
};

// SKSL shader with organic cellular blobs and multi-state animations
const skslSource = Skia.RuntimeEffect.Make(`
uniform float uTime;
uniform float uIntensity;
uniform float uIsRecording;
uniform float uStage;          // 0=idle, 1=transcribing, 2=thinking, 3=complete
uniform float uStageProgress;  // 0-1 transition progress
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

  // === STATE-BASED ANIMATION FACTORS ===
  // Calculate smooth factors for each state (0-1 range)
  float idleFactor = smoothstep(0.5, 0.0, uStage);
  float transcribingFactor = smoothstep(0.0, 0.5, uStage) * smoothstep(1.5, 1.0, uStage);
  float thinkingFactor = smoothstep(1.0, 1.5, uStage) * smoothstep(2.5, 2.0, uStage);
  float completeFactor = smoothstep(2.0, 2.5, uStage);

  // State-specific timing modifiers
  float transcribeRotation = uTime * 0.6 * transcribingFactor;  // Rotating effect
  float transcribePulse = (sin(uTime * 5.0) * 0.5 + 0.5) * transcribingFactor;  // Rhythmic pulse
  float thinkingConverge = 0.7 + 0.3 * (1.0 - thinkingFactor);  // Cells converge inward
  float completeBrightness = 1.0 + completeFactor * 0.15;  // Brighter when complete

  // === ORGANIC CELLULAR BLOBS WITH BREAKAWAY FRAGMENTS ===
  // Use metaball technique for smooth organic merging
  float cellField = 0.0;
  float fragmentField = 0.0;  // Separate field for small breakaway pieces

  // === ERRATIC RECORDING BEHAVIOR ===
  // Voice affects AMPLITUDE and DISPLACEMENT, NOT time/speed (avoids frame jumping)
  float voiceChaos = uIsRecording * pow(uIntensity, 1.3);  // Exponential chaos for loud sounds

  // Amplitude multipliers (smooth, bounded changes)
  float voiceAmplitude = 1.0 + voiceChaos * 0.6;  // How far cells move
  float voicePulseDepth = 1.0 + voiceChaos * 0.8;  // How much cells pulse in size

  // High-frequency ADDITIVE jitter (not time-multiplicative)
  float jitterStrength = voiceChaos * 0.15;  // Jitter magnitude scales with voice
  float jitterX = noise(vec2(uTime * 18.0, 0.0)) * jitterStrength;
  float jitterY = noise(vec2(uTime * 18.0, 100.0)) * jitterStrength;
  vec2 voiceJitterOffset = vec2(jitterX, jitterY);

  // Fragment-specific stronger jitter
  float fragJitterStrength = voiceChaos * 0.25;
  vec2 fragJitter = vec2(
    noise(vec2(uTime * 22.0, 200.0)) * fragJitterStrength,
    noise(vec2(uTime * 22.0, 300.0)) * fragJitterStrength
  );

  // Voice reactivity - size, spread, glow
  float sizeBoost = 1.0 + uIntensity * 0.6;
  // State-modified spread: normal for recording, contract for thinking, expand for complete
  float spreadBoost = 1.0 + uIntensity * 0.4;
  spreadBoost *= thinkingConverge;  // Converge during thinking
  spreadBoost *= 1.0 + completeFactor * 0.15;  // Expand when complete
  float glowBoost = 1.0 + uIntensity * 0.5;
  glowBoost *= completeBrightness;  // Brighter when complete

  // Breakaway factor - cells separate more during recording and certain phases
  float breakawayPhase = sin(uTime * 0.15) * 0.5 + 0.5;  // 0-1 oscillation
  float breakawayStrength = 0.3 + breakawayPhase * 0.4;
  breakawayStrength += voiceChaos * 0.8;  // More separation when loud

  // === MAIN CELLS (5 larger bodies) ===
  // Base motion uses CONSTANT time multipliers (smooth, no jumps)
  // Voice affects AMPLITUDE and adds JITTER displacement

  // Cell 1 - Large central mass (most affected by jitter)
  float pulse1 = 1.0 + sin(uTime * 0.8) * 0.15 * voicePulseDepth;
  vec2 pos1 = vec2(
    sin(uTime * 0.12) * 0.12 * spreadBoost * voiceAmplitude,
    cos(uTime * 0.1) * 0.1 * spreadBoost * voiceAmplitude
  ) + voiceJitterOffset * 1.2;
  cellField += metaball(uv, pos1, 0.09 * pulse1 * sizeBoost, 1.8);

  // Cell 2 - Medium orbiter with stretch
  float pulse2 = 1.0 + sin(uTime * 1.1 + 1.0) * 0.12 * voicePulseDepth;
  float stretch2 = 1.0 + sin(uTime * 0.4) * (0.3 + voiceChaos * 0.4);
  vec2 pos2 = vec2(
    cos(uTime * 0.15 + 0.5) * 0.2 * spreadBoost * stretch2 * voiceAmplitude,
    sin(uTime * 0.13 + 0.5) * 0.16 * spreadBoost * voiceAmplitude
  ) + voiceJitterOffset * 0.8;
  cellField += metaball(uv, pos2, 0.07 * pulse2 * sizeBoost, 2.0);

  // Cell 3 - Wanderer that separates more during loud sounds
  float pulse3 = 1.0 + sin(uTime * 1.4 + 2.0) * 0.1 * voicePulseDepth;
  float separate3 = smoothstep(0.3, 0.7, sin(uTime * 0.2 + 1.0));
  separate3 += voiceChaos * 0.5;  // More separation when loud (amplitude-based)
  vec2 pos3 = vec2(
    sin(uTime * 0.18 + 2.0) * (0.18 + separate3 * 0.12) * spreadBoost * voiceAmplitude,
    cos(uTime * 0.16 + 1.5) * (0.15 + separate3 * 0.1) * spreadBoost * voiceAmplitude
  ) + voiceJitterOffset * 1.0;
  cellField += metaball(uv, pos3, 0.055 * pulse3 * sizeBoost, 2.2);

  // Cell 4 - Figure-8 dancer
  float pulse4 = 1.0 + sin(uTime * 0.9 + 3.0) * 0.13 * voicePulseDepth;
  vec2 pos4 = vec2(
    sin(uTime * 0.14) * cos(uTime * 0.07) * 0.24 * spreadBoost * voiceAmplitude,
    cos(uTime * 0.11) * 0.14 * spreadBoost * voiceAmplitude
  ) + voiceJitterOffset * 0.6;
  cellField += metaball(uv, pos4, 0.06 * pulse4 * sizeBoost, 2.1);

  // Cell 5 - Calm mover with voice-reactive amplitude
  float pulse5 = 1.0 + sin(uTime * 0.6 + 5.0) * 0.18 * voicePulseDepth;
  vec2 pos5 = vec2(
    cos(uTime * 0.08 + 4.0) * 0.14 * spreadBoost * voiceAmplitude,
    sin(uTime * 0.09 + 3.5) * 0.18 * spreadBoost * voiceAmplitude
  ) + voiceJitterOffset * 0.9;
  cellField += metaball(uv, pos5, 0.065 * pulse5 * sizeBoost, 1.9);

  // === BREAKAWAY FRAGMENTS (7 small pieces) ===
  // Fragments use AMPLITUDE scaling and ADDITIVE jitter (no time multipliers)
  // Voice makes them spread further and jitter more, not move faster

  // Fragment amplitude multiplier (stronger than cells)
  float fragAmplitude = voiceAmplitude * (1.0 + voiceChaos * 0.5);

  // Fragment 1 - Pinches off from Cell 2
  float detach1 = smoothstep(0.4, 0.8, sin(uTime * 0.25));
  detach1 += voiceChaos * 0.6;  // Voice increases detachment distance
  vec2 fragPos1 = pos2 + vec2(
    cos(uTime * 0.3 + 1.0) * 0.08 * (1.0 + detach1 * breakawayStrength) * fragAmplitude,
    sin(uTime * 0.35 + 0.5) * 0.06 * (1.0 + detach1 * breakawayStrength) * fragAmplitude
  ) + fragJitter * 1.0;
  float fragSize1 = 0.025 * (0.8 + detach1 * 0.4) * sizeBoost;
  fragmentField += metaball(uv, fragPos1, fragSize1, 2.5);

  // Fragment 2 - Orbits then escapes
  float detach2 = smoothstep(0.5, 0.9, sin(uTime * 0.18 + 2.0));
  float orbitRadius2 = 0.22 + detach2 * 0.15 * breakawayStrength + voiceChaos * 0.12;
  vec2 fragPos2 = vec2(
    cos(uTime * 0.4 + 2.5) * orbitRadius2 * spreadBoost * fragAmplitude,
    sin(uTime * 0.45 + 2.0) * orbitRadius2 * 0.8 * spreadBoost * fragAmplitude
  ) + fragJitter * 1.2;
  fragmentField += metaball(uv, fragPos2, 0.022 * sizeBoost, 2.8);

  // Fragment 3 - Fast mover with voice-reactive reach
  float detach3 = smoothstep(0.3, 0.7, sin(uTime * 0.3 + 1.5));
  float reach3 = 1.0 + voiceChaos * 0.4;  // Voice extends reach, not speed
  vec2 fragPos3 = vec2(
    sin(uTime * 0.5 + 3.0) * (0.15 + detach3 * 0.2) * spreadBoost * fragAmplitude * reach3,
    cos(uTime * 0.55 + 2.5) * (0.12 + detach3 * 0.18) * spreadBoost * fragAmplitude * reach3
  ) + fragJitter * 1.5;
  fragmentField += metaball(uv, fragPos3, 0.018 * sizeBoost, 3.0);

  // Fragment 4 - Drifts outward
  float drift4 = sin(uTime * 0.12) * 0.5 + 0.5 + voiceChaos * 0.35;
  vec2 fragPos4 = vec2(
    cos(uTime * 0.2 + 4.0) * (0.25 + drift4 * 0.12) * spreadBoost * fragAmplitude,
    sin(uTime * 0.18 + 3.5) * (0.2 + drift4 * 0.1) * spreadBoost * fragAmplitude
  ) + fragJitter;
  fragmentField += metaball(uv, fragPos4, 0.02 * sizeBoost, 2.6);

  // Fragment 5 - Splits from Cell 1
  float split5 = smoothstep(0.2, 0.6, sin(uTime * 0.22 + 0.5));
  split5 += voiceChaos * 0.55;  // Voice increases split distance
  vec2 fragPos5 = pos1 + vec2(
    sin(uTime * 0.35) * 0.1 * (1.0 + split5 * breakawayStrength * 1.5) * fragAmplitude,
    cos(uTime * 0.28) * 0.08 * (1.0 + split5 * breakawayStrength * 1.5) * fragAmplitude
  ) + fragJitter * 0.8;
  fragmentField += metaball(uv, fragPos5, 0.024 * (0.7 + split5 * 0.5) * sizeBoost, 2.4);

  // Fragment 6 - Wanderer with voice-reactive amplitude
  float wanderAmplitude6 = 1.0 + voiceChaos * 0.8;  // Voice increases wander range
  vec2 fragPos6 = vec2(
    sin(uTime * 0.42 + 5.0) * cos(uTime * 0.15) * 0.28 * spreadBoost * fragAmplitude * wanderAmplitude6,
    cos(uTime * 0.38 + 4.5) * sin(uTime * 0.2) * 0.22 * spreadBoost * fragAmplitude * wanderAmplitude6
  ) + fragJitter * 1.8;
  fragmentField += metaball(uv, fragPos6, 0.016 * sizeBoost, 3.2);

  // Fragment 7 - Edge hover with voice-reactive vibration
  float hover7 = sin(uTime * 0.8) * 0.03 + voiceChaos * 0.06;  // Voice increases hover amplitude
  vec2 fragPos7 = vec2(
    cos(uTime * 0.1 + 6.0) * (0.32 + hover7) * spreadBoost * fragAmplitude,
    sin(uTime * 0.12 + 5.5) * (0.28 + hover7) * spreadBoost * fragAmplitude
  ) + fragJitter * 1.3;
  fragmentField += metaball(uv, fragPos7, 0.015 * sizeBoost, 3.5);

  // === COMBINE FIELDS WITH DIFFERENT THRESHOLDS ===
  // Threshold wobble during recording - creates flickering cell edges
  float thresholdWobble = noise(uv * 6.0 + uTime * 8.0) * voiceChaos * 0.08;

  // Main cells - lower threshold for smooth merging (wobbles when recording)
  float cellThreshold = 0.42 + thresholdWobble;
  float mainCells = smoothstep(cellThreshold - 0.12, cellThreshold + 0.08, cellField);

  // Fragments - higher threshold so they appear as distinct pieces
  float fragThreshold = 0.35 + thresholdWobble * 0.5;
  float fragments = smoothstep(fragThreshold - 0.08, fragThreshold + 0.06, fragmentField);

  // Blend cells and fragments, with fragments able to merge when close
  float combined = cellField + fragmentField * 0.7;  // Fragments contribute less to merging
  float cells = smoothstep(cellThreshold - 0.15, cellThreshold + 0.1, combined);

  // Add isolated fragments that don't merge (the "broken pieces" effect)
  float isolatedFrags = fragments * (1.0 - smoothstep(0.3, 0.5, cellField));
  cells = max(cells, isolatedFrags * 0.85);

  // Add subtle internal membrane texture (more turbulent when recording)
  float membraneSpeed = 0.2 + voiceChaos * 0.8;
  float membrane = fbm(uv * 8.0 + uTime * membraneSpeed, 3);
  cells *= 0.85 + membrane * (0.15 + voiceChaos * 0.1);

  // Add shimmer to fragments (faster shimmer when recording)
  float shimmerSpeed = 3.0 + voiceChaos * 8.0;
  float fragShimmer = sin(uTime * shimmerSpeed + length(uv) * 10.0) * 0.1 + 0.9;
  cells += isolatedFrags * (0.15 + voiceChaos * 0.1) * fragShimmer;

  // Apply glow boost - cells brighten with voice
  cells *= glowBoost;

  // === INTENSE CORE - The Watching Center ===
  // Drift varies by state: idle=wander, recording=tremor, thinking=subtle, complete=stable
  float coreDriftAmount = 0.05 * (1.0 - uIsRecording * 0.7);
  coreDriftAmount *= 1.0 - thinkingFactor * 0.6;  // Less drift when thinking
  coreDriftAmount *= 1.0 - completeFactor * 0.8;  // Nearly stable when complete

  // Thinking state: slow figure-8 drift pattern
  float thinkingDriftX = sin(uTime * 0.25) * 0.03 * thinkingFactor;
  float thinkingDriftY = sin(uTime * 0.35) * cos(uTime * 0.2) * 0.02 * thinkingFactor;

  // RECORDING: Core tremor - high-frequency vibration responsive to voice
  float coreTremorAmount = voiceChaos * 0.04;
  vec2 coreTremor = vec2(
    noise(vec2(uTime * 20.0, 0.0)) * coreTremorAmount,
    noise(vec2(uTime * 20.0, 50.0)) * coreTremorAmount
  );

  vec2 corePos = vec2(
    sin(uTime * 0.12) * coreDriftAmount + cos(uTime * 0.17) * coreDriftAmount * 0.4 + thinkingDriftX,
    cos(uTime * 0.14) * coreDriftAmount + sin(uTime * 0.09) * coreDriftAmount * 0.5 + thinkingDriftY
  ) + coreTremor;

  // Core distance from current position
  float coreDist = length(uv - corePos);

  // Pulse speed varies by state: recording=erratic, thinking=slower, transcribing=rhythmic
  float basePulseSpeed = 1.8;
  basePulseSpeed += voiceChaos * 3.0;           // Faster/erratic during recording
  basePulseSpeed += transcribingFactor * 2.0;  // Faster during transcribing
  basePulseSpeed -= thinkingFactor * 0.6;      // Slower during thinking
  float corePulse = 1.0 + sin(uTime * basePulseSpeed) * (0.12 + voiceChaos * 0.15);

  // Recording: erratic irregular pulse overlay
  corePulse += noise(vec2(uTime * 8.0, 0.0)) * voiceChaos * 0.1;

  // Thinking: deeper breathing pulse
  corePulse += sin(uTime * 1.2) * 0.08 * thinkingFactor;

  float coreSize = 0.07 * corePulse;

  // Size varies by state (recording: pulses larger with voice)
  coreSize *= 1.0 + uIsRecording * 0.25 + voiceChaos * 0.2;
  coreSize *= 1.0 + thinkingFactor * 0.3;      // Thinking: growing intensity
  coreSize *= 1.0 + completeFactor * 0.15;     // Complete: slightly larger

  // Sharp inner core - the "pupil"
  float coreInner = smoothstep(coreSize * 0.5, coreSize * 0.15, coreDist);

  // Bright corona around core (flickers during recording)
  float coronaFlicker = 1.0 + noise(vec2(uTime * 12.0, 25.0)) * voiceChaos * 0.3;
  float coreCorona = smoothstep(coreSize * 1.4, coreSize * 0.4, coreDist) * 0.6 * coronaFlicker;

  // Outer glow - awareness radius (pulses with voice)
  float glowPulse = 1.0 + voiceChaos * 0.4;
  float coreGlow = pow(smoothstep(coreSize * 2.5, coreSize * 0.6, coreDist), 2.0) * 0.35 * glowPulse;

  // Combined core effect
  float coreEffect = coreInner + coreCorona + coreGlow;

  // Recording intensification
  coreEffect *= 1.0 + uIsRecording * 0.2 + voiceChaos * 0.15;

  // === BREATHING ANIMATION ===
  float idleBreathFactor = 1.0 - uIntensity;  // Renamed to avoid conflict with state idleFactor
  float breathe = sin(uTime * 1.5) * 0.015 * idleBreathFactor;
  float recordingBoost = uIsRecording * 0.03;

  // === MAIN RING WITH GRADIENT ===
  // Ring contracts slightly during thinking, expands when complete
  float ringScale = 1.0 - thinkingFactor * 0.03 + completeFactor * 0.02;
  // Ring pulses more dramatically during recording
  float ringVoicePulse = voiceChaos * 0.03 * sin(uTime * 6.0);
  float baseRadius = (0.52 + breathe + recordingBoost + uIntensity * 0.04 + ringVoicePulse) * ringScale;
  float thickness = 0.022 + voiceChaos * 0.008;  // Thicker when loud

  // Distortion increases during recording for more organic feel
  float distortionAmount = 0.012 + voiceChaos * 0.025;
  float noiseSpeed = 0.4 + voiceChaos * 0.8;
  float noiseA = circularNoise(angle, 2.0, time * noiseSpeed, 5);
  float distort = noiseA * distortionAmount;

  float ring1Radius = baseRadius + distort;
  float mainRing = smoothstep(thickness, thickness * 0.3, abs(radius - ring1Radius));

  // Gradient around circumference - dark at top, lighter at bottom
  float gradientAngle = (angle + PI) / (2.0 * PI);  // 0-1 around circle
  float ringGradient = 0.02 + gradientAngle * 0.15;  // Darker ring for more contrast

  // TRANSCRIBING: Add rotating segmented effect
  float segmentCount = 3.0;
  float rotatingAngle = angle + transcribeRotation;
  float segments = smoothstep(0.4, 0.6, fract(rotatingAngle / (2.0 * PI) * segmentCount));
  float segmentedRing = mainRing * mix(1.0, 0.6 + segments * 0.4, transcribingFactor);

  // TRANSCRIBING: Rhythmic thickness pulse
  float pulsingThickness = thickness * (1.0 + transcribePulse * 0.3);
  float pulsingRing = smoothstep(pulsingThickness, pulsingThickness * 0.3, abs(radius - ring1Radius));
  segmentedRing = mix(segmentedRing, pulsingRing, transcribingFactor * 0.5);

  // Single clean ring with state effects
  float combinedRings = segmentedRing;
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
  // Layer 1: Rings - darker for more pop against background
  grayscale -= combinedRings * (0.6 - ringDarkness * 0.4);  // Darker rings for contrast
  grayscale += (glow1 + glow2) * 0.06;                       // Subtle ring glow

  // Layer 2: Cells - mid-tone, organic movement
  grayscale += cells * 0.3;                       // Cells are mid-bright
  grayscale += cellEdgeGlow * 0.15;               // Cell edges have subtle glow

  // Layer 3: Core - brightest, intense focal point against void
  float coreBoost = 0.6 + thinkingFactor * 0.15 + completeFactor * 0.1;  // More intense during thinking/complete
  grayscale += coreEffect * coreBoost;
  grayscale += coreInner * 0.45;                  // Inner core burns bright - warm white

  // Voice adds brightness across all layers
  grayscale += uIntensity * 0.1;

  // State-specific brightness adjustments
  grayscale *= completeBrightness;                // Overall brighter when complete
  grayscale += transcribePulse * 0.05;            // Subtle pulse during transcribing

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
  float breatheBrightness = 1.0 + sin(uTime * 1.5) * 0.025 * idleBreathFactor;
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

  // State management for smooth transitions
  const stageValue = useSharedValue(STAGE_VALUES[orbStage]);
  const stageProgress = useSharedValue(1);

  // Handle stage transitions with smooth animation
  useEffect(() => {
    const newStageValue = STAGE_VALUES[orbStage];
    if (newStageValue !== stageValue.value) {
      // Animate to new stage value
      stageValue.value = withTiming(newStageValue, {
        duration: TRANSITION_DURATIONS[orbStage],
        easing: Easing.inOut(Easing.cubic),
      });
      // Reset and animate progress
      stageProgress.value = 0;
      stageProgress.value = withTiming(1, {
        duration: TRANSITION_DURATIONS[orbStage],
        easing: Easing.out(Easing.cubic),
      });
    }
  }, [orbStage, stageValue, stageProgress]);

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
      uStage: stageValue.value,
      uStageProgress: stageProgress.value,
      uResolution: [size, size] as [number, number],
    };
  }, [clock, timeOffset, safeIntensity, isRecording, size, stageValue, stageProgress]);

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
    // Shadow to lift Orb off background
    shadowColor: '#1A1918',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
  },
});
