# Hermes Crash Fix Plan

## Error Summary
```
Exception Type:  EXC_BAD_ACCESS (SIGSEGV)
Exception Subtype: KERN_INVALID_ADDRESS at 0xffff00010dd2cfa8
Thread 10 Crashed (JavaScript thread):
0  hermes  GCScope::getHandleCountDbg()
1  hermes  GCScope::newPinnedHermesValue()
8  hermes  JSObject::getNamedDescriptorUnsafe()
```

## Root Cause

**Threading violation** between Hermes GC and Skia/Reanimated worklets. The `Orb.tsx` component has nested `useDerivedValue` calls that read from SharedValues on every frame via `useClock()`, creating race conditions with Hermes garbage collection.

### Problematic Pattern in Orb.tsx (lines 281-300)
```typescript
// PROBLEM: Nested useDerivedValue reading from prop SharedValue
const intensityValue = useDerivedValue(() => {
  return intensity?.value ?? 0;  // Cross-thread access risk
}, [intensity]);

const uniforms = useDerivedValue(() => {
  return {
    uTime: time.value,
    uIntensity: intensityValue.value,  // Chained derived value
    ...
  };
}, [...]);
```

---

## Fix Priority

### 1. Upgrade react-native-skia (HIGH)
```bash
npm install @shopify/react-native-skia@^2.3.0
```
Version 2.3.0 fixes race conditions in `RNSkView::getScaledWidth()`.

### 2. Refactor Orb.tsx (HIGH)

Replace nested `useDerivedValue` with direct access:

```typescript
export default function Orb({ intensity, size = 250, isRecording = false }: OrbProps) {
  const clock = useClock();

  // Create stable fallback for optional intensity prop
  const fallbackIntensity = useSharedValue(0);
  const safeIntensity = intensity ?? fallbackIntensity;

  // Single useDerivedValue with worklet directive
  const uniforms = useDerivedValue(() => {
    'worklet';
    return {
      uTime: clock.value / 1000,
      uIntensity: safeIntensity.value,
      uIsRecording: isRecording ? 1 : 0,
      uResolution: [size, size] as [number, number],
    };
  }, [clock, safeIntensity, isRecording, size]);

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
```

**Key Changes:**
- Remove intermediate `useDerivedValue` wrappers
- Add `'worklet'` directive
- Create stable fallback SharedValue
- Direct `.value` access in single derived value

### 3. Remove jsEngine Config (HIGH)

**Recommendation: Remove `jsEngine: "jsc"`**

The crash shows Hermes frames, meaning JSC config isn't taking effect. Hermes is:
- Default and optimized for RN 0.81
- The crash is fixable through code changes
- JSC may introduce different issues

```typescript
// app.config.ts - DELETE this line (around line 92)
// jsEngine: "jsc",
```

---

## Version Compatibility

| Package | Current | Recommended |
|---------|---------|-------------|
| @shopify/react-native-skia | 2.2.12 | **2.3.0+** |
| react-native-reanimated | 4.1.1 | 4.1.1 (OK) |
| expo-gl | 16.0.9 | 16.0.9 (OK) |

---

## Threading Safety Rules

### DO:
- Pass SharedValues directly to Skia props
- Use single `useDerivedValue` for uniforms
- Add `'worklet'` directive to callbacks
- Use stable references (don't conditionally create SharedValues)

### DON'T:
- Nest `useDerivedValue` calls reading from other derived values
- Read `.value` in regular React render
- Create SharedValues conditionally
- Mix Skia animation hooks with Reanimated in same component

---

## Testing Strategy

### Phase 1: Local
1. Apply Orb.tsx refactor
2. Run on iOS Simulator
3. Test recording flow 20+ times
4. Check Xcode console for crashes

### Phase 2: Device
```bash
npm run build:dev
# Install on physical device with Xcode attached
```

### Phase 3: TestFlight
```bash
npm run build:preview
npm run submit:preview
# Monitor Sentry for 48 hours
```

---

## Implementation Checklist

- [ ] Upgrade `@shopify/react-native-skia` to 2.3.0+
- [ ] Refactor `Orb.tsx` - remove nested useDerivedValue
- [ ] Add `'worklet'` directive to uniforms callback
- [ ] Create stable fallback SharedValue for intensity prop
- [ ] Remove `jsEngine: "jsc"` from app.config.ts
- [ ] Test on iOS Simulator (20+ recording cycles)
- [ ] Test on physical device
- [ ] Deploy to TestFlight and monitor

---

## References

- [Shopify/react-native-skia#3430](https://github.com/Shopify/react-native-skia/issues/3430) - Race condition fix in 2.3.0
- [software-mansion/react-native-reanimated#6965](https://github.com/software-mansion/react-native-reanimated/issues/6965) - EXC_BAD_ACCESS with Fabric
- [facebook/hermes#1572](https://github.com/facebook/hermes/issues/1572) - Multi-threading issues
- [Skia + Reanimated Integration](https://shopify.github.io/react-native-skia/docs/animations/hooks/)
