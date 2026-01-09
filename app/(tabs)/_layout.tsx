import { Tabs, useRouter } from 'expo-router';
import { View, StyleSheet, Dimensions } from 'react-native';
import { Pressable } from 'react-native-gesture-handler';
import { Feather } from '@expo/vector-icons';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import Svg, { Path } from 'react-native-svg';
import Orb from '@/components/Orb';
import { Brand, Colors, Spacing } from '@/constants/theme';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withSequence,
  withTiming,
  Easing,
  SharedValue,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useCallback } from 'react';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// ============================================================================
// DIMENSIONS - Fluid Notched Design
// ============================================================================

const BAR_WIDTH = SCREEN_WIDTH;
const BAR_HEIGHT = 56;
const NOTCH_RADIUS = 40;
const ORB_SIZE = 64;
const TAB_ICON_SIZE = 22;
const SAFE_BOTTOM = 28; // Safe area for home indicator

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

// ============================================================================
// FLUID BAR SHAPE (SVG)
// ============================================================================

function FluidBarShape() {
  // Create a smooth curved notch path - flat bottom, curves only at top
  const w = BAR_WIDTH;
  const h = BAR_HEIGHT + SAFE_BOTTOM;
  const r = 0; // no top corner radius - straight edges
  const nr = NOTCH_RADIUS;
  const cx = w / 2;

  // Smooth bezier curve for the notch
  const path = `
    M 0 0
    L ${cx - nr - 16} 0
    C ${cx - nr} 0, ${cx - nr + 4} 4, ${cx - nr + 12} 16
    Q ${cx} ${BAR_HEIGHT - 8}, ${cx + nr - 12} 16
    C ${cx + nr - 4} 4, ${cx + nr} 0, ${cx + nr + 16} 0
    L ${w} 0
    L ${w} ${h}
    L 0 ${h}
    Z
  `;

  return (
    <Svg width={w} height={h} style={styles.barSvg}>
      <Path d={path} fill={Colors.gray[50]} />
    </Svg>
  );
}

// ============================================================================
// TAB BUTTON - Fluid
// ============================================================================

interface TabButtonProps {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  isFocused: boolean;
  onPress: () => void;
  side: 'left' | 'right';
}

function TabButton({ icon, label, isFocused, onPress, side }: TabButtonProps) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.88, { damping: 15, stiffness: 400 });
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 15, stiffness: 400 });
  };

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress();
  };

  return (
    <AnimatedPressable
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={handlePress}
      style={[
        styles.tabButton,
        side === 'left' ? styles.leftTab : styles.rightTab,
        animatedStyle,
      ]}
      hitSlop={{ top: 16, bottom: 16, left: 20, right: 20 }}
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: isFocused }}
    >
      <Feather
        name={icon}
        size={TAB_ICON_SIZE}
        color={isFocused ? Colors.white : Colors.gray[500]}
      />
      {/* Animated underline */}
      <Animated.View
        style={[
          styles.activeIndicator,
          { opacity: isFocused ? 1 : 0 },
        ]}
      />
    </AnimatedPressable>
  );
}

// ============================================================================
// FLOATING ORB BUTTON
// ============================================================================

interface FloatingOrbProps {
  intensity: SharedValue<number>;
}

function FloatingOrb({ intensity }: FloatingOrbProps) {
  const router = useRouter();
  const scale = useSharedValue(1);
  const rotation = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: scale.value },
      { rotate: `${rotation.value}deg` },
    ],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.9, { damping: 12, stiffness: 400 });
    rotation.value = withSpring(-3, { damping: 12, stiffness: 400 });
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 12, stiffness: 400 });
    rotation.value = withSpring(0, { damping: 12, stiffness: 400 });
  };

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push('/record');
  };

  return (
    <AnimatedPressable
      style={[styles.orbButton, animatedStyle]}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={handlePress}
      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      accessibilityRole="button"
      accessibilityLabel="Record new entry"
    >
      {/* Orb shader */}
      <View style={styles.orbShader} pointerEvents="none">
        <Orb size={ORB_SIZE + 24} intensity={intensity} />
      </View>

      {/* Center mic button */}
      <View style={styles.micButton} pointerEvents="none">
        <Feather name="mic" size={22} color={Colors.gray[500]} />
      </View>
    </AnimatedPressable>
  );
}

// ============================================================================
// FLUID TAB BAR
// ============================================================================

function FluidTabBar({ state, navigation }: BottomTabBarProps) {
  const orbIntensity = useSharedValue(0);
  const prevIndexRef = useRef(state.index);

  // Pulse orb on tab change
  useEffect(() => {
    if (prevIndexRef.current !== state.index) {
      orbIntensity.value = withSequence(
        withTiming(0.6, { duration: 100, easing: Easing.out(Easing.cubic) }),
        withTiming(0, { duration: 400, easing: Easing.inOut(Easing.cubic) })
      );
      prevIndexRef.current = state.index;
    }
  }, [state.index]);

  const handleTabPress = useCallback((routeIndex: number) => {
    const event = navigation.emit({
      type: 'tabPress',
      target: state.routes[routeIndex].key,
      canPreventDefault: true,
    });
    if (!event.defaultPrevented) {
      navigation.navigate(state.routes[routeIndex].name);
    }
  }, [navigation, state.routes]);

  return (
    <View style={styles.wrapper} pointerEvents="box-none" accessibilityRole="tablist">
      {/* Fluid bar background */}
      <View style={styles.barContainer}>
        <FluidBarShape />

        {/* Border overlay for depth */}
        <View style={styles.barBorder} />
      </View>

      {/* Tab buttons positioned over the bar */}
      <View style={styles.tabsContainer}>
        <TabButton
          icon="book-open"
          label="Entries"
          isFocused={state.index === 0}
          onPress={() => handleTabPress(0)}
          side="left"
        />

        {/* Orb in center notch */}
        <FloatingOrb intensity={orbIntensity} />

        <TabButton
          icon="user"
          label="Profile"
          isFocused={state.index === 1}
          onPress={() => handleTabPress(1)}
          side="right"
        />
      </View>
    </View>
  );
}

// ============================================================================
// MAIN LAYOUT
// ============================================================================

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
      }}
      sceneContainerStyle={{ zIndex: 0 }}
      tabBar={(props) => <FluidTabBar {...props} />}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="profile" />
      <Tabs.Screen
        name="spacer"
        options={{
          href: null,
        }}
      />
    </Tabs>
  );
}

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 999,
    elevation: 999,
  },

  // Bar container - connects to bottom
  barContainer: {
    width: BAR_WIDTH,
    height: BAR_HEIGHT + SAFE_BOTTOM,
    // Shadow only on top
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 12,
  },

  barSvg: {
    position: 'absolute',
  },

  barBorder: {
    position: 'absolute',
    width: BAR_WIDTH,
    height: 1,
    top: 0,
    backgroundColor: Colors.gray[200],
    opacity: 0.2,
  },

  // Tabs overlay - icons centered in top portion
  tabsContainer: {
    position: 'absolute',
    width: BAR_WIDTH,
    height: BAR_HEIGHT,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: 56,
    paddingTop: 12,
  },

  // Tab button
  tabButton: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 56,
    height: 44,
  },

  leftTab: {},

  rightTab: {},

  activeIndicator: {
    position: 'absolute',
    bottom: 4,
    width: 18,
    height: 2,
    borderRadius: 1,
    backgroundColor: Colors.white,
  },

  // Orb - sits in the notch
  orbButton: {
    width: ORB_SIZE,
    height: ORB_SIZE,
    borderRadius: ORB_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Brand.background,
    marginTop: -16,
    // Border
    borderWidth: 2,
    borderColor: Colors.gray[200],
    // Shadow
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 14,
    overflow: 'hidden',
  },

  orbShader: {
    position: 'absolute',
    width: ORB_SIZE + 20,
    height: ORB_SIZE + 20,
    alignItems: 'center',
    justifyContent: 'center',
  },

  micButton: {
    position: 'absolute',
    width: ORB_SIZE - 16,
    height: ORB_SIZE - 16,
    borderRadius: (ORB_SIZE - 16) / 2,
    backgroundColor: Brand.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
