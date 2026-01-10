import React, { useState, useEffect, useMemo, useCallback, forwardRef, useImperativeHandle } from 'react';
import { View, Pressable, StyleSheet, ViewStyle } from 'react-native';
import { MotiView, MotiText, AnimatePresence } from 'moti';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  Easing,
  cancelAnimation,
} from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Colors, Brand, Typography, BorderRadius, Spacing } from '@/constants/theme';

type ButtonStatus = 'idle' | 'loading' | 'success';

export interface AnimatedButtonRef {
  trigger: () => Promise<void>;
}

interface AnimatedButtonProps {
  idleText: string;
  loadingText: string;
  successText: string;
  onPress: () => Promise<void>;
  disabled?: boolean;
  style?: ViewStyle;
  onSuccess?: () => void;
}

const SPRING_CONFIG = {
  type: 'spring' as const,
  damping: 30,
  stiffness: 500,
};

export const AnimatedButton = forwardRef<AnimatedButtonRef, AnimatedButtonProps>(
  function AnimatedButton(
    {
      idleText,
      loadingText,
      successText,
      onPress,
      disabled = false,
      style,
      onSuccess,
    },
    ref
  ) {
  const [status, setStatus] = useState<ButtonStatus>('idle');
  const rotation = useSharedValue(0);

  const text = useMemo(() => {
    switch (status) {
      case 'idle':
        return idleText;
      case 'loading':
        return loadingText;
      case 'success':
        return successText;
    }
  }, [status, idleText, loadingText, successText]);

  // Spinner rotation animation
  useEffect(() => {
    if (status === 'loading') {
      rotation.value = withRepeat(
        withTiming(360, { duration: 1000, easing: Easing.linear }),
        -1,
        false
      );
    } else {
      cancelAnimation(rotation);
      rotation.value = 0;
    }
  }, [status, rotation]);

  const spinnerStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  const executePress = useCallback(async () => {
    if (status !== 'idle') return;

    setStatus('loading');
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    try {
      await onPress();
      setStatus('success');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

      // Call onSuccess callback after a brief delay
      setTimeout(() => {
        onSuccess?.();
      }, 500);

      // Reset to idle after showing success
      setTimeout(() => {
        setStatus('idle');
      }, 2000);
    } catch {
      setStatus('idle');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  }, [status, onPress, onSuccess]);

  const handlePress = useCallback(async () => {
    if (disabled) return;
    await executePress();
  }, [disabled, executePress]);

  // Expose trigger method via ref
  useImperativeHandle(ref, () => ({
    trigger: executePress,
  }), [executePress]);

  const isIdle = status === 'idle';

  return (
    <View style={[styles.container, style]}>
      <Pressable
        onPress={handlePress}
        disabled={!isIdle || disabled}
        style={({ pressed }) => [
          styles.button,
          isIdle ? styles.buttonIdle : styles.buttonActive,
          pressed && isIdle && styles.buttonPressed,
          disabled && styles.buttonDisabled,
        ]}
      >
        <View style={styles.textContainer}>
          <AnimatePresence exitBeforeEnter>
            <MotiView
              key={text}
              from={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ type: 'timing', duration: 150 }}
              style={styles.textRow}
            >
              {text.split('').map((char, i) => (
                <MotiText
                  key={`${char}-${i}`}
                  from={{ opacity: 0, scale: 0.5 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{
                    ...SPRING_CONFIG,
                    delay: i * 20,
                  }}
                  style={[
                    styles.buttonText,
                    isIdle ? styles.textIdle : styles.textActive,
                  ]}
                >
                  {char === ' ' ? '\u00A0' : char}
                </MotiText>
              ))}
            </MotiView>
          </AnimatePresence>
        </View>
      </Pressable>

      {/* Status Indicator Badge */}
      <View style={styles.badgeContainer}>
        <AnimatePresence>
          {status !== 'idle' && (
            <MotiView
              from={{ opacity: 0, scale: 0, translateX: -8 }}
              animate={{ opacity: 1, scale: 1, translateX: 0 }}
              exit={{ opacity: 0, scale: 0, translateX: -8 }}
              transition={SPRING_CONFIG}
              style={[
                styles.badge,
                status === 'success' ? styles.badgeSuccess : styles.badgeLoading,
              ]}
            >
              <AnimatePresence exitBeforeEnter>
                {status === 'loading' && (
                  <MotiView
                    key="spinner"
                    from={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0, scale: 0 }}
                    transition={{ type: 'timing', duration: 150 }}
                    style={styles.spinnerContainer}
                  >
                    <Animated.View style={[styles.spinner, spinnerStyle]}>
                      <View style={styles.spinnerTrack} />
                      <View style={styles.spinnerHead} />
                    </Animated.View>
                  </MotiView>
                )}
                {status === 'success' && (
                  <MotiView
                    key="check"
                    from={{ opacity: 0, scale: 0 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0 }}
                    transition={SPRING_CONFIG}
                    style={styles.checkContainer}
                  >
                    <Feather name="check" size={14} color={Brand.buttonPrimaryText} />
                  </MotiView>
                )}
              </AnimatePresence>
            </MotiView>
          )}
        </AnimatePresence>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    position: 'relative',
  },
  button: {
    borderRadius: BorderRadius.full,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 140,
    minHeight: 48,
  },
  buttonIdle: {
    backgroundColor: Brand.buttonPrimary,
  },
  buttonActive: {
    backgroundColor: Colors.gray[200],
  },
  buttonPressed: {
    backgroundColor: Colors.gray[700],
  },
  buttonDisabled: {
    backgroundColor: Colors.gray[300],
  },
  textContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 24,
  },
  textRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    fontFamily: Typography.family.semibold,
    fontSize: Typography.size.base,
  },
  textIdle: {
    color: Brand.buttonPrimaryText,
  },
  textActive: {
    color: Colors.gray[600],
  },
  badgeContainer: {
    position: 'absolute',
    top: -4,
    right: -4,
    zIndex: 10,
  },
  badge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: Brand.background,
  },
  badgeLoading: {
    backgroundColor: Colors.gray[200],
  },
  badgeSuccess: {
    backgroundColor: Brand.buttonPrimary,
  },
  spinnerContainer: {
    width: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  spinner: {
    width: 14,
    height: 14,
    position: 'relative',
  },
  spinnerTrack: {
    position: 'absolute',
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: Colors.gray[300],
  },
  spinnerHead: {
    position: 'absolute',
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: 'transparent',
    borderTopColor: Colors.gray[600],
  },
  checkContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
