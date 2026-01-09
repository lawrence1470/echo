# Sound-Reactive Orb Animation Research

## Executive Summary

Your current approach of using **expo-audio metering + Reanimated SharedValue + Skia shader** is **highly performant and recommended** for basic sound-reactive animations. This is a well-validated pattern in the React Native community as of 2024.

However, if you want more complex audio reactions (frequency-based, spectrum analysis), you should consider **react-native-audio-api** for FFT capabilities.

---

## Current Approach Validation ✅

### What You're Using
- **expo-audio**: `useAudioRecorder` + `useAudioRecorderState` for real-time metering
- **Reanimated**: SharedValue for bridging audio data to UI thread
- **Skia**: GPU-accelerated shader with `uIntensity` uniform

### Why This Works Well

1. **Direct Integration Path**: [React Native Skia supports Reanimated SharedValues natively](https://shopify.github.io/react-native-skia/docs/animations/animations/) - no need for `createAnimatedComponent` or `useAnimatedProps`

2. **Performance**:
   - Runs entirely on UI thread (no JS bridge)
   - GPU-accelerated rendering via Skia
   - [Reanimated 3+ worklets eliminate bridge overhead](https://viewlytics.ai/blog/react-native-advanced-animations-guide)
   - [2024 benchmarks show 60 FPS with 3000 animated elements](https://medium.com/@islamrustamov/how-react-native-improved-from-2023-to-2025-animation-stress-testing-and-a-little-bit-of-flutter-edd44297b815)

3. **Proven Pattern**: The exact approach is documented in [Animate React Native's Orb Shader Animation tutorial](https://www.animatereactnative.com/post/orb-shader-animation-with-react-native-skia):
   > "You can pass `intensity` as a metering shared value obtained from the Expo Audio API's microphone input. This setup allows the orb to react to your voice in real time — glowing and pulsing as you speak into the microphone."

---

## Performance Considerations

### Polling Interval (50ms)

**Current setting: 50ms** - Your implementation uses this interval in `useAudioRecorderState`.

#### Research Findings:
- [Expo's fix for rapid polling errors](https://github.com/expo/expo/pull/37290) shows that **200ms was too aggressive** on Android, causing `getMaxAmplitude` errors
- [Default interval in expo-av is 500ms](https://docs.expo.dev/versions/latest/sdk/audio-av/)
- **Recommendation**: 50ms may be on the edge - consider **100-200ms** for stability while maintaining smooth animation

#### Best Practices:
- ✅ **100-200ms**: Smooth animation (5-10 updates/sec), stable on all devices
- ⚠️ **50ms**: Very smooth (20 updates/sec), may cause issues on older Android devices
- ❌ **<50ms**: Likely to cause native errors on Android

### Memory and CPU
- expo-audio metering is lightweight (single dB value, not full waveform)
- Reanimated SharedValue updates are efficient (UI thread only)
- Skia shader uniforms have minimal overhead

**Verdict**: Your current architecture is optimal for simple amplitude-based reactions.

---

## Alternative Libraries

### 1. react-native-audio-api (Software Mansion)

**When to Choose**: You want **frequency analysis (FFT)** for more sophisticated audio reactions.

#### Capabilities:
- Full [Web Audio API](https://docs.swmansion.com/react-native-audio-api/docs/) implementation
- [AnalyserNode for FFT](https://docs.swmansion.com/react-native-audio-api/docs/analysis/analyser-node/): frequency spectrum, time-domain data
- Configurable FFT size (32-32768, power of 2)
- `getByteFrequencyData()` for 0-255 frequency bins
- `smoothingTimeConstant` for temporal smoothing (0-1)

#### Performance:
- Written in C++ for speed
- Uses native APIs (AVFoundation, CoreAudio, Oboe)
- [Described as "total game changer"](https://docs.swmansion.com/react-native-audio-api/) for audio apps requiring <10ms latency

#### Trade-offs:
- ❌ Requires **dev build** (not compatible with Expo Go)
- ❌ More complex setup than expo-audio
- ✅ Enables frequency-based animations (bass, mids, highs react differently)
- ✅ Industry-standard Web Audio API

#### Example Use Case:
```javascript
// Instead of single intensity value, you could:
// - Make orb pulse to bass frequencies
// - Add color shifts based on mid/high frequencies
// - Create multiple orbs reacting to different frequency ranges
```

### 2. react-native-live-audio-fft

**When to Choose**: You want FFT visualization without Web Audio API.

- [Provides live PCM stream → FFT frequency histogram](https://github.com/flyskywhy/react-native-live-audio-fft)
- Supports iOS and Android
- Simpler than react-native-audio-api but less flexible

### 3. @siteed/expo-audio-studio

**When to Choose**: You want comprehensive audio processing with Expo.

- [Built on Reanimated + Skia](https://www.npmjs.com/package/@siteed/expo-audio-studio)
- Recording, analysis, visualization, streaming
- Works with Expo (iOS, Android, Web)
- May be overkill for your use case

---

## Enhancement Ideas

### 1. Frequency-Based Reactions (Requires FFT)

If you switch to `react-native-audio-api`:

```typescript
// Get frequency data
const analyser = new AnalyserNode(audioContext, { fftSize: 512 });
const frequencyData = new Uint8Array(analyser.frequencyBinCount);
analyser.getByteFrequencyData(frequencyData);

// Map frequency ranges to different orb properties
const bass = frequencyData.slice(0, 10).reduce((a, b) => a + b) / 10;      // 0-200Hz
const mids = frequencyData.slice(10, 50).reduce((a, b) => a + b) / 40;    // 200-1kHz
const highs = frequencyData.slice(50, 100).reduce((a, b) => a + b) / 50;  // 1kHz+

// Pass multiple uniforms to shader
<Orb
  intensity={bass}
  colorShift={mids}
  sparkle={highs}
/>
```

### 2. Smoothing & Damping

Add temporal smoothing to prevent jarring transitions:

```typescript
// In your metering component
const smoothedIntensity = useDerivedValue(() => {
  return withSpring(rawIntensity.value, {
    damping: 15,
    stiffness: 150,
  });
});
```

### 3. Dynamic Range Compression

Improve sensitivity by compressing the dB range:

```typescript
// Current: -50dB to -10dB → 0 to 1
// Enhanced: Apply curve for better visual range
const intensity = Math.pow((dbValue + 50) / 40, 0.7); // Power curve
```

---

## Recommendation Matrix

| Requirement | Recommended Approach | Library |
|-------------|---------------------|---------|
| **Basic amplitude reaction** (what you have) | ✅ **Keep current setup** | expo-audio + Reanimated + Skia |
| **Smooth, stable animation** | Increase polling to 100-200ms | expo-audio |
| **Frequency-based reactions** | Switch to FFT approach | react-native-audio-api |
| **Multiple orbs, different frequencies** | FFT with frequency binning | react-native-audio-api |
| **Spectrum visualizer** | Full FFT visualization | react-native-audio-api or react-native-live-audio-fft |
| **Expo Go compatibility** | Stick with expo-audio | expo-audio |
| **Production app, advanced audio** | Migrate to react-native-audio-api | react-native-audio-api |

---

## Implementation Recommendations

### Short-Term (Keep Current Approach)
1. ✅ Your architecture is solid - expo-audio → SharedValue → Skia is best practice
2. ⚠️ Consider increasing polling interval from 50ms to **100-150ms** for Android stability
3. ✅ Add temporal smoothing with `withSpring()` or `withTiming()` for smoother transitions
4. ✅ Experiment with non-linear mapping (power curves) for better visual dynamics

### Long-Term (If You Want Advanced Features)
1. Evaluate if frequency-based reactions add value to UX
2. If yes, migrate to `react-native-audio-api` for FFT capabilities
3. Create separate orb parameters for bass/mids/highs
4. Consider visualizing frequency spectrum alongside the orb

---

## Code Quality Check

### Your Current Implementation ✅
```typescript
// Metering → SharedValue (UI thread)
intensity.value = normalizedDb; // Efficient, correct

// Skia shader with uniform
<Shader source={shader}>
  <Uniform name="uIntensity" value={intensity} /> // Direct SharedValue support
</Shader>
```

**This is the recommended pattern.** No changes needed for basic amplitude reactions.

---

## Sources

### Official Documentation
- [expo-audio API Reference](https://docs.expo.dev/versions/latest/sdk/audio/)
- [React Native Skia Animations](https://shopify.github.io/react-native-skia/docs/animations/animations/)
- [React Native Audio API (Software Mansion)](https://docs.swmansion.com/react-native-audio-api/docs/)
- [React Native Reanimated Performance](https://docs.swmansion.com/react-native-reanimated/docs/guides/performance/)

### Tutorials & Examples
- [Orb Shader Animation with React Native Skia](https://www.animatereactnative.com/post/orb-shader-animation-with-react-native-skia)
- [See Your Sound - React Native Audio API Guide](https://docs.swmansion.com/react-native-audio-api/docs/guides/see-your-sound/)
- [Building a Live Audio Waveform in React Native](https://dev.to/toshiya_matsumoto_ac94abe/building-your-own-live-audio-waveform-in-react-native-4e49)

### Performance Research
- [Advanced React Native Animation Techniques Guide for 2025](https://viewlytics.ai/blog/react-native-advanced-animations-guide)
- [How React Native improved from 2023 to 2025](https://medium.com/@islamrustamov/how-react-native-improved-from-2023-to-2025-animation-stress-testing-and-a-little-bit-of-flutter-edd44297b815)
- [State of React Native 2024: Graphics and animations](https://results.stateofreactnative.com/en-US/animations/)

### Libraries
- [react-native-audio-api on npm](https://www.npmjs.com/package/react-native-audio-api)
- [react-native-live-audio-fft on GitHub](https://github.com/flyskywhy/react-native-live-audio-fft)
- [@siteed/expo-audio-studio on npm](https://www.npmjs.com/package/@siteed/expo-audio-studio)
- [expo-audio on npm](https://www.npmjs.com/package/expo-audio)

### Issues & Bug Reports
- [expo-audio: Fixed useAudioRecorderState not reacting to interval change](https://github.com/expo/expo/pull/34864)
- [expo-audio: getMaxAmplitude error fix with delay before polling](https://github.com/expo/expo/pull/37290)
- [React Native Skia: Audio visualizer shader discussion](https://github.com/Shopify/react-native-skia/discussions/1264)

---

## Final Verdict

**Your current approach is excellent for amplitude-based sound reactivity.** The expo-audio + Reanimated + Skia stack is:
- ✅ **Performant** (UI thread, GPU-accelerated)
- ✅ **Proven** (documented best practice)
- ✅ **Simple** (minimal dependencies)
- ✅ **Expo-compatible** (no dev build required)

**Only migrate to react-native-audio-api if you need:**
- Frequency-specific reactions (bass vs treble)
- Multiple animated elements responding to different frequency ranges
- Advanced audio visualization (spectrum analyzer, waveforms)

For your voice diary use case with a single orb, **stick with what you have** and focus on:
1. Tuning the polling interval (100-150ms recommended)
2. Adding smoothing/damping for polished feel
3. Experimenting with non-linear intensity mapping
