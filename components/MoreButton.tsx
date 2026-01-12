/*
    Inspiration: https://dribbble.com/shots/15066078-Add-button
    Adapted for floating island tab bar with B&W aesthetic
*/
import { Feather } from "@expo/vector-icons";
import { useState, useCallback } from "react";
import { View, StyleSheet } from "react-native";
import { Pressable } from "react-native-gesture-handler";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  FadeIn,
  FadeOut,
  ZoomIn,
  ZoomOut,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { Colors, Brand } from "@/constants/theme";

interface MenuButtonProps {
  icon: keyof typeof Feather.glyphMap;
  onPress: () => void;
}

function MenuButton({ icon, onPress }: MenuButtonProps) {
  const handlePress = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress();
  }, [onPress]);

  return (
    <Pressable onPress={handlePress} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
      <Animated.View
        entering={ZoomIn.duration(150)}
        exiting={ZoomOut.duration(150)}
        style={styles.menuButton}
      >
        <Feather name={icon} size={18} color={Colors.gray[700]} />
      </Animated.View>
    </Pressable>
  );
}

interface MoreButtonProps {
  size?: number;
}

export default function MoreButton({ size = 44 }: MoreButtonProps) {
  const [active, setActive] = useState(false);

  // Animated values for the toggle button
  const rotation = useSharedValue(0);
  const backgroundColor = useSharedValue(0); // 0 = gray[50], 1 = gray[200]

  const handleToggle = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setActive((prev) => {
      const newActive = !prev;
      rotation.value = withSpring(newActive ? 45 : 0, { damping: 15, stiffness: 400 });
      backgroundColor.value = withSpring(newActive ? 1 : 0, { damping: 15, stiffness: 400 });
      return newActive;
    });
  }, [rotation, backgroundColor]);

  const handleMenuAction = useCallback((action: string) => {
    // Handle the action here
    console.log("Menu action:", action);
    setActive(false);
    rotation.value = withSpring(0, { damping: 15, stiffness: 400 });
    backgroundColor.value = withSpring(0, { damping: 15, stiffness: 400 });
  }, [rotation, backgroundColor]);

  const toggleButtonStyle = useAnimatedStyle(() => {
    // Interpolate between gray[50] (#171717) and gray[200] (#2E2E2E)
    const bgR = Math.round(23 + (46 - 23) * backgroundColor.value);
    const bgG = Math.round(23 + (46 - 23) * backgroundColor.value);
    const bgB = Math.round(23 + (46 - 23) * backgroundColor.value);

    return {
      backgroundColor: `rgb(${bgR}, ${bgG}, ${bgB})`,
      transform: [{ rotate: `${rotation.value}deg` }],
    };
  });

  return (
    <View style={styles.container}>
      {/* Expandable menu */}
      {active && (
        <Animated.View
          entering={FadeIn.springify().damping(20).stiffness(300)}
          exiting={FadeOut.duration(150)}
          style={styles.menu}
        >
          <MenuButton icon="credit-card" onPress={() => handleMenuAction("subscription")} />
          <MenuButton icon="settings" onPress={() => handleMenuAction("settings")} />
        </Animated.View>
      )}

      {/* Main toggle button - subtle styling */}
      <Pressable
        onPress={handleToggle}
        hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        accessibilityRole="button"
        accessibilityLabel={active ? "Close menu" : "Open more options"}
        accessibilityState={{ expanded: active }}
      >
        <Animated.View
          style={[
            styles.toggleButton,
            { width: size, height: size, borderRadius: size / 2 },
            toggleButtonStyle,
          ]}
        >
          <Feather name="plus" size={16} color={Colors.gray[400]} />
        </Animated.View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
  },
  menu: {
    position: "absolute",
    bottom: 44,
    backgroundColor: Brand.background,
    borderRadius: 24,
    paddingVertical: 8,
    paddingHorizontal: 4,
    alignItems: "center",
    gap: 4,
    // Shadow
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
    // Border
    borderWidth: 1,
    borderColor: Colors.gray[100],
  },
  menuButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.gray[50],
  },
  toggleButton: {
    alignItems: "center",
    justifyContent: "center",
  },
});
