# Voice-Reactive Orb Implementation Plan

## Overview

This document compares our current expo-gl implementation with the VapiBlocks/Medium article approach and outlines a plan for improvements.

---

## Approach Comparison

### VapiBlocks/Medium Article Approach

**Tech Stack:**
- Three.js with react-three-fiber
- IcosahedronGeometry (3D morphing sphere)
- Simplex noise for procedural deformation
- MeshLambertMaterial with wireframe
- Spotlight + ambient lighting

**How It Works:**
```
1. Create icosahedron geometry with 8 subdivisions
2. Store original vertex positions
3. On each frame:
   - Get audio volume level
   - For each vertex:
     - Calculate noise based on (vertex position + time)
     - distance = offset + (volume * 4) + noise * amplitude * volume
     - Move vertex along normal by distance
4. Render with wireframe material
```

**Key Formula:**
```javascript
distance = offset + (volume * 4) + noise(vertex + time) * amp * volume
```

**Pros:**
- True 3D geometry with depth
- Organic vertex-based morphing
- Wireframe aesthetic
- Uses established 3D library

**Cons:**
- Three.js/R3F has version conflicts with Expo SDK 54
- More complex setup
- Higher GPU overhead
- Requires development build (not Expo Go compatible)

---

### Our Current Approach (expo-gl)

**Tech Stack:**
- expo-gl GLView (WebGL 1.0)
- Custom GLSL fragment shader
- 2D procedural ring with FBM noise
- Direct uniform updates via polling

**How It Works:**
```
1. Render full-screen quad
2. Fragment shader calculates:
   - Polar coordinates (radius, angle)
   - FBM noise for edge distortion
   - Ring with layered glow
   - Color based on distance from ring
3. Poll SharedValue intensity at 60fps
4. Update uniforms and render
```

**Pros:**
- Works in Expo Go (no dev build needed)
- Lightweight, performant
- Full control over visuals via GLSL
- No dependency conflicts

**Cons:**
- 2D only (no true depth)
- Less organic than 3D mesh morphing
- Manual shader programming required
- Limited to what fragment shaders can do

---

## Key Differences Summary

| Aspect | VapiBlocks (3D) | Our Approach (2D Shader) |
|--------|-----------------|--------------------------|
| Rendering | Three.js 3D mesh | expo-gl fragment shader |
| Geometry | Icosahedron vertices | Procedural ring |
| Morphing | Vertex displacement | Noise-based edge distortion |
| Depth | True 3D with lighting | Simulated with glow layers |
| Expo Go | Not compatible | Compatible |
| Complexity | Higher | Lower |
| Performance | More GPU intensive | Lightweight |

---

## Implementation Plan: Hybrid Improvements

Since we need Expo Go compatibility, we'll enhance our 2D shader approach to capture the best qualities of the 3D approach.

### Phase 1: Enhanced Organic Movement
**Goal:** Make the ring feel more alive and 3D-like

**Changes:**
1. **Multi-octave distortion** - More complex noise layering
2. **Radial breathing** - Ring radius pulses with audio
3. **Thickness variation** - Ring gets thicker when speaking
4. **Smoother interpolation** - Better spring physics for transitions

**Shader modifications:**
```glsl
// Breathing effect
float breathe = 0.02 * sin(uTime * 2.0) * (1.0 - uIntensity);
float baseRadius = 0.55 + breathe + uIntensity * 0.05;

// Dynamic thickness
float ringThickness = 0.015 + uIntensity * 0.02;
```

### Phase 2: Depth Simulation
**Goal:** Create illusion of 3D without actual 3D geometry

**Changes:**
1. **Inner shadow** - Dark gradient inside the ring
2. **Outer glow falloff** - Realistic light diffusion
3. **Subtle rotation** - Noise pattern slowly rotates
4. **Parallax layers** - Multiple ring layers at different "depths"

**Shader modifications:**
```glsl
// Multiple depth layers
float layer1 = ring(radius, 0.55, noise1);
float layer2 = ring(radius, 0.52, noise2) * 0.3; // inner ghost
float layer3 = ring(radius, 0.58, noise3) * 0.2; // outer ghost
```

### Phase 3: Advanced Audio Reactivity
**Goal:** More expressive voice response

**Changes:**
1. **Frequency bands** - React to low/mid/high frequencies differently
2. **Attack/decay** - Fast response, slow fade
3. **Intensity mapping** - Non-linear volume to visual mapping
4. **Idle animation** - Gentle movement when not speaking

**Audio hook modifications:**
```typescript
// Enhanced audio analysis
const lowFreq = analyzeFrequencyBand(0, 200);
const midFreq = analyzeFrequencyBand(200, 2000);
const highFreq = analyzeFrequencyBand(2000, 8000);
```

### Phase 4: Visual Polish
**Goal:** Premium, refined appearance

**Changes:**
1. **Anti-aliasing** - Smoother edges
2. **Color hints** - Subtle warm/cool shifts
3. **Particle accents** - Small dots around ring (optional)
4. **Recording indicator** - Visual state difference

---

## Implementation Complexity Assessment

| Feature | Difficulty | Impact | Priority |
|---------|------------|--------|----------|
| Breathing idle | Easy | Medium | High |
| Better glow falloff | Easy | High | High |
| Multi-layer depth | Medium | High | High |
| Frequency analysis | Medium | Medium | Medium |
| Particle effects | Hard | Medium | Low |
| Color hints | Easy | Low | Low |

---

## Recommended First Steps

1. **Quick Win: Idle Breathing**
   - Add gentle pulse when not recording
   - ~10 lines of shader code

2. **Quick Win: Better Glow**
   - Improve falloff curve
   - More realistic light behavior

3. **Medium: Depth Layers**
   - Add 2-3 ghost rings
   - Create parallax illusion

4. **Medium: Recording State**
   - Visual difference between idle/recording
   - Clear user feedback

---

## Alternative: React Native Skia

If we want to explore a different approach entirely:

**Pros:**
- GPU-accelerated
- Works with Expo Go
- Already in our dependencies (`@shopify/react-native-skia`)
- Can use GLSL-like shader language

**Cons:**
- Different API to learn
- Would need to rewrite orb component
- Less WebGL documentation available

**Recommendation:** Stick with expo-gl for now, but Skia is a viable alternative if we hit limitations.

---

## Sources

- [VapiBlocks 3D Orb Component](https://www.vapiblocks.com/components/3d-orb)
- [VapiBlocks GitHub](https://github.com/cameronking4/VapiBlocks)
- [Audio Reactive Shaders - Codrops](https://tympanus.net/codrops/2023/02/07/audio-reactive-shaders-with-three-js-and-shader-park/)
- [React Native Skia Orb](https://www.animatereactnative.com/post/orb-shader-animation-with-react-native-skia)
- [3D Audio Visualizer - Codrops](https://tympanus.net/codrops/2025/06/18/coding-a-3d-audio-visualizer-with-three-js-gsap-web-audio-api/)
