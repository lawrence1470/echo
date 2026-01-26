import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Pressable,
} from 'react-native';
import Animated, {
  FadeIn,
  FadeOut,
  SlideInDown,
  SlideOutDown,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

import { Colors, Brand, Typography, Spacing, BorderRadius, Shadows } from '@/constants/theme';

interface QuickAction {
  id: string;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
}

interface QuickActionSheetProps {
  visible: boolean;
  onClose: () => void;
  actions: QuickAction[];
}

/**
 * QuickActionSheet - A bottom sheet modal for quick actions
 *
 * Triggered by tapping the MiniOrb in the header.
 * Provides quick access to Search, Settings, and other actions.
 */
export default function QuickActionSheet({
  visible,
  onClose,
  actions,
}: QuickActionSheetProps) {
  const handleActionPress = (action: QuickAction) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onClose();
    // Small delay to let the sheet close before navigation
    setTimeout(() => {
      action.onPress();
    }, 100);
  };

  const handleBackdropPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
    >
      {/* Backdrop */}
      <Pressable style={styles.backdrop} onPress={handleBackdropPress}>
        <Animated.View
          entering={FadeIn.duration(200)}
          exiting={FadeOut.duration(150)}
          style={styles.backdropOverlay}
        />
      </Pressable>

      {/* Sheet Content */}
      <Animated.View
        entering={SlideInDown.springify().damping(20).stiffness(200)}
        exiting={SlideOutDown.duration(200)}
        style={styles.sheetContainer}
      >
        {/* Handle */}
        <View style={styles.handleContainer}>
          <View style={styles.handle} />
        </View>

        {/* Actions */}
        <View style={styles.actionsContainer}>
          {actions.map((action, index) => (
            <TouchableOpacity
              key={action.id}
              onPress={() => handleActionPress(action)}
              activeOpacity={0.7}
              style={[
                styles.actionButton,
                index < actions.length - 1 && styles.actionButtonBorder,
              ]}
            >
              <View style={styles.actionIconContainer}>
                <Ionicons
                  name={action.icon}
                  size={22}
                  color={Brand.text}
                />
              </View>
              <Text style={styles.actionLabel}>{action.label}</Text>
              <Ionicons
                name="chevron-forward"
                size={18}
                color={Colors.gray[400]}
              />
            </TouchableOpacity>
          ))}
        </View>

        {/* Cancel Button */}
        <TouchableOpacity
          onPress={handleBackdropPress}
          activeOpacity={0.7}
          style={styles.cancelButton}
        >
          <Text style={styles.cancelText}>Cancel</Text>
        </TouchableOpacity>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdropOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
  },
  sheetContainer: {
    backgroundColor: Brand.card,
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    paddingBottom: Spacing.xl + 20, // Account for home indicator
    ...Shadows.lg,
  },
  handleContainer: {
    alignItems: 'center',
    paddingVertical: Spacing.sm,
  },
  handle: {
    width: 36,
    height: 4,
    backgroundColor: Colors.gray[300],
    borderRadius: BorderRadius.full,
  },
  actionsContainer: {
    paddingHorizontal: Spacing.md,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.sm,
  },
  actionButtonBorder: {
    borderBottomWidth: 1,
    borderBottomColor: Brand.divider,
  },
  actionIconContainer: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.gray[100],
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
  },
  actionLabel: {
    flex: 1,
    fontFamily: Typography.family.medium,
    fontSize: Typography.size.base,
    color: Brand.text,
  },
  cancelButton: {
    marginHorizontal: Spacing.md,
    marginTop: Spacing.md,
    paddingVertical: Spacing.md,
    backgroundColor: Colors.gray[100],
    borderRadius: BorderRadius.lg,
    alignItems: 'center',
  },
  cancelText: {
    fontFamily: Typography.family.semibold,
    fontSize: Typography.size.base,
    color: Brand.textMuted,
  },
});
