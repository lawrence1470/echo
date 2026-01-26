import { Tabs, useRouter } from 'expo-router';
import { View, Text, StyleSheet, Platform, Pressable } from 'react-native';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Typography } from '@/constants/theme';
import * as Haptics from 'expo-haptics';
import { useCallback } from 'react';

// ============================================================================
// DIMENSIONS
// ============================================================================

const TAB_ICON_SIZE = 24;
const SAFE_BOTTOM = Platform.OS === 'ios' ? 34 : 16;

// ============================================================================
// TAB BUTTON
// ============================================================================

interface TabButtonProps {
  icon: keyof typeof Ionicons.glyphMap;
  iconFilled: keyof typeof Ionicons.glyphMap;
  label: string;
  isFocused: boolean;
  onPress: () => void;
}

function TabButton({ icon, iconFilled, label, isFocused, onPress }: TabButtonProps) {
  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress();
  };

  return (
    <Pressable
      onPress={handlePress}
      style={styles.tabButton}
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: isFocused }}
    >
      {/* Active indicator line */}
      <View style={[styles.indicator, isFocused && styles.indicatorActive]} />

      <Ionicons
        name={isFocused ? iconFilled : icon}
        size={TAB_ICON_SIZE}
        color={isFocused ? Colors.white : Colors.gray[500]}
      />
      <Text style={[
        styles.tabLabel,
        { color: isFocused ? Colors.white : Colors.gray[500] }
      ]}>
        {label}
      </Text>
    </Pressable>
  );
}

// ============================================================================
// TAB BAR
// ============================================================================

function SimpleTabBar({ state, navigation }: BottomTabBarProps) {
  const router = useRouter();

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

  const handleRecordPress = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push('/prompt-selection');
  }, [router]);

  const handleSettingsPress = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push('/settings');
  }, [router]);

  return (
    <View style={styles.wrapper} pointerEvents="box-none" accessibilityRole="tablist">
      <View style={styles.barContainer}>
        <TabButton
          icon="document-text-outline"
          iconFilled="document-text"
          label="Entries"
          isFocused={state.index === 0}
          onPress={() => handleTabPress(0)}
        />
        <TabButton
          icon="mic-outline"
          iconFilled="mic"
          label="Record"
          isFocused={false}
          onPress={handleRecordPress}
        />
        <TabButton
          icon="settings-outline"
          iconFilled="settings"
          label="Settings"
          isFocused={false}
          onPress={handleSettingsPress}
        />
        <TabButton
          icon="person-outline"
          iconFilled="person"
          label="Profile"
          isFocused={state.index === 1}
          onPress={() => handleTabPress(1)}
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
      tabBar={(props) => <SimpleTabBar {...props} />}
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
    zIndex: 10,
    elevation: 10,
  },

  barContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: Colors.gray[900],
    paddingTop: 16,
    paddingBottom: SAFE_BOTTOM + 8,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },

  tabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },

  indicator: {
    width: 24,
    height: 4,
    borderRadius: 4,
    backgroundColor: 'transparent',
    marginBottom: 6,
  },

  indicatorActive: {
    backgroundColor: Colors.white,
  },

  tabLabel: {
    fontFamily: Typography.family.medium,
    fontSize: 10,
  },
});
