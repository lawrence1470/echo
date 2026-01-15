import { Tabs, useRouter } from 'expo-router';
import { View, StyleSheet, Dimensions } from 'react-native';
import { Pressable } from 'react-native-gesture-handler';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import Svg, { Path, Circle, Line } from 'react-native-svg';
import Orb from '@/components/Orb';
import { Brand, Colors } from '@/constants/theme';
import { EntriesIcon, ProfileIcon, MicIcon } from '@/components/icons/TabIcons';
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
const TAB_ICON_SIZE = 26;
const SAFE_BOTTOM = 28; // Safe area for home indicator

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

// ============================================================================
// TERMINAL BAR SHAPE (SVG) - Wireframe geometric design
// ============================================================================

function TerminalBarShape() {
  const w = BAR_WIDTH;
  const h = BAR_HEIGHT + SAFE_BOTTOM;
  const cx = w / 2;
  const notchWidth = 38;
  const notchDepth = 32;
  const margin = 24;
  const bracketSize = 8;

  // Angular notch path with sharper angles
  const mainPath = `
    M ${margin + bracketSize} 0
    L ${cx - notchWidth} 0
    L ${cx - notchWidth + 6} ${notchDepth}
    L ${cx + notchWidth - 6} ${notchDepth}
    L ${cx + notchWidth} 0
    L ${w - margin - bracketSize} 0
  `;

  // Left bracket
  const leftBracket = `
    M ${margin + bracketSize} 0
    L ${margin} 0
    L ${margin} ${bracketSize}
  `;

  // Right bracket
  const rightBracket = `
    M ${w - margin - bracketSize} 0
    L ${w - margin} 0
    L ${w - margin} ${bracketSize}
  `;

  return (
    <Svg width={w} height={h} style={styles.barSvg}>
      {/* Main bar line */}
      <Path
        d={mainPath}
        stroke={Colors.gray[400]}
        strokeWidth={1}
        fill="none"
      />
      {/* Corner brackets */}
      <Path
        d={leftBracket}
        stroke={Colors.gray[500]}
        strokeWidth={1}
        fill="none"
      />
      <Path
        d={rightBracket}
        stroke={Colors.gray[500]}
        strokeWidth={1}
        fill="none"
      />
      {/* Notch corner accents */}
      <Circle cx={cx - notchWidth} cy={0} r={1.5} fill={Colors.gray[500]} />
      <Circle cx={cx + notchWidth} cy={0} r={1.5} fill={Colors.gray[500]} />
      {/* Bottom notch point accent */}
      <Circle cx={cx} cy={notchDepth + 2} r={1} fill={Colors.gray[600]} />
    </Svg>
  );
}

// ============================================================================
// TAB BUTTON - Fluid
// ============================================================================

interface TabButtonProps {
  Icon: React.ComponentType<{ size?: number; color?: string }>;
  label: string;
  isFocused: boolean;
  onPress: () => void;
  side: 'left' | 'right';
}

function TabButton({ Icon, label, isFocused, onPress, side }: TabButtonProps) {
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
      <Icon
        size={TAB_ICON_SIZE}
        color={isFocused ? Colors.white : Colors.gray[500]}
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
        <MicIcon size={22} color={Colors.gray[500]} />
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
      {/* Terminal bar */}
      <View style={styles.barContainer}>
        <TerminalBarShape />
      </View>

      {/* Tab buttons positioned over the bar */}
      <View style={styles.tabsContainer}>
        <TabButton
          Icon={EntriesIcon}
          label="Entries"
          isFocused={state.index === 0}
          onPress={() => handleTabPress(0)}
          side="left"
        />

        {/* Orb in center notch */}
        <FloatingOrb intensity={orbIntensity} />

        <TabButton
          Icon={ProfileIcon}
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
        sceneStyle: { zIndex: 0 },
      }}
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
    zIndex: 10,
    elevation: 10,
  },

  // Bar container - minimal terminal style
  barContainer: {
    width: BAR_WIDTH,
    height: BAR_HEIGHT + SAFE_BOTTOM,
  },

  barSvg: {
    position: 'absolute',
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
    width: 48,
    height: 48,
  },

  leftTab: {},

  rightTab: {},

  // Orb - sits in the notch
  orbButton: {
    width: ORB_SIZE,
    height: ORB_SIZE,
    borderRadius: ORB_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Brand.background,
    marginTop: -8,
    // Wireframe border
    borderWidth: 1,
    borderColor: Colors.gray[400],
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
