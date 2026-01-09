/*
    Inspiration: https://dribbble.com/shots/15066078-Add-button
    Adapted for floating island tab bar with B&W aesthetic
*/
import { Feather } from "@expo/vector-icons";
import { AnimatePresence, MotiView } from "moti";
import { useState, useCallback } from "react";
import { View, StyleSheet } from "react-native";
import { Pressable } from "react-native-gesture-handler";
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
      <MotiView
        from={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.8, opacity: 0 }}
        transition={{ type: "timing", duration: 150 }}
        style={styles.menuButton}
      >
        <Feather name={icon} size={18} color={Colors.gray[700]} />
      </MotiView>
    </Pressable>
  );
}

interface MoreButtonProps {
  size?: number;
}

export default function MoreButton({ size = 44 }: MoreButtonProps) {
  const [active, setActive] = useState(false);

  const handleToggle = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setActive((prev) => !prev);
  }, []);

  const handleMenuAction = useCallback((action: string) => {
    // Handle the action here
    console.log("Menu action:", action);
    setActive(false);
  }, []);

  return (
    <View style={styles.container}>
      {/* Expandable menu */}
      <AnimatePresence>
        {active && (
          <MotiView
            from={{ opacity: 0, translateY: 20, scale: 0.9 }}
            animate={{ opacity: 1, translateY: 0, scale: 1 }}
            exit={{ opacity: 0, translateY: 10, scale: 0.95 }}
            transition={{ type: "spring", damping: 20, stiffness: 300 }}
            style={styles.menu}
          >
            <MenuButton icon="credit-card" onPress={() => handleMenuAction("subscription")} />
            <MenuButton icon="settings" onPress={() => handleMenuAction("settings")} />
          </MotiView>
        )}
      </AnimatePresence>

      {/* Main toggle button - subtle styling */}
      <Pressable
        onPress={handleToggle}
        hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        accessibilityRole="button"
        accessibilityLabel={active ? "Close menu" : "Open more options"}
        accessibilityState={{ expanded: active }}
      >
        <MotiView
          animate={{
            backgroundColor: active ? Colors.gray[200] : Colors.gray[50],
            rotate: active ? "45deg" : "0deg",
          }}
          transition={{ type: "spring", damping: 15, stiffness: 400 }}
          style={[styles.toggleButton, { width: size, height: size, borderRadius: size / 2 }]}
        >
          <Feather name="plus" size={16} color={Colors.gray[400]} />
        </MotiView>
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
