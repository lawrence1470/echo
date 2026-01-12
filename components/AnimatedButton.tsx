import React, { useState, useEffect, useMemo, useCallback, forwardRef, useImperativeHandle } from 'react';
import { View, Pressable, StyleSheet, ViewStyle, Text } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSpring,
  Easing,
  cancelAnimation,
  FadeIn,
  FadeOut,
  ZoomIn,
  ZoomOut,
  interpolateColor,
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
  icon?: keyof typeof Feather.glyphMap;
  /** Skip loading/success states for instant navigation */
  instant?: boolean;
}

const AnimatedText = Animated.createAnimatedComponent(Text);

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
      icon,
      instant = false,
    },
    ref
  ) {
  const [status, setStatus] = useState<ButtonStatus>('idle');
  const [displayText, setDisplayText] = useState(idleText);
  const rotation = useSharedValue(0);
  const textOpacity = useSharedValue(1);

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

  // Handle text changes with fade animation
  useEffect(() => {
    textOpacity.value = withTiming(0, { duration: 100 }, () => {
      // This runs on UI thread, we need to update state on JS thread
    });

    const timeout = setTimeout(() => {
      setDisplayText(text);
      textOpacity.value = withTiming(1, { duration: 150 });
    }, 100);

    return () => clearTimeout(timeout);
  }, [text, textOpacity]);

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

  const textAnimatedStyle = useAnimatedStyle(() => ({
    opacity: textOpacity.value,
  }));

  const executePress = useCallback(async () => {
    if (status !== 'idle') return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    // Instant mode: skip loading/success states for smooth navigation
    if (instant) {
      try {
        await onPress();
        onSuccess?.();
      } catch {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      }
      return;
    }

    setStatus('loading');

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
  }, [status, onPress, onSuccess, instant]);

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
          <Animated.View style={[styles.textRow, textAnimatedStyle]}>
            {displayText.split('').map((char, i) => (
              <Text
                key={`${char}-${i}`}
                style={[
                  styles.buttonText,
                  isIdle ? styles.textIdle : styles.textActive,
                ]}
              >
                {char === ' ' ? '\u00A0' : char}
              </Text>
            ))}
            {icon && (
              <Feather
                name={icon}
                size={18}
                color={isIdle ? Brand.buttonPrimaryText : Colors.gray[600]}
                style={styles.iconStyle}
              />
            )}
          </Animated.View>
        </View>
      </Pressable>

      {/* Status Indicator Badge */}
      <View style={styles.badgeContainer}>
        {status !== 'idle' && (
          <Animated.View
            entering={ZoomIn.springify().damping(30).stiffness(500)}
            exiting={ZoomOut.springify().damping(30).stiffness(500)}
            style={[
              styles.badge,
              status === 'success' ? styles.badgeSuccess : styles.badgeLoading,
            ]}
          >
            {status === 'loading' && (
              <Animated.View
                entering={FadeIn.duration(150)}
                exiting={FadeOut.duration(150)}
                style={styles.spinnerContainer}
              >
                <Animated.View style={[styles.spinner, spinnerStyle]}>
                  <View style={styles.spinnerTrack} />
                  <View style={styles.spinnerHead} />
                </Animated.View>
              </Animated.View>
            )}
            {status === 'success' && (
              <Animated.View
                entering={ZoomIn.springify().damping(30).stiffness(500)}
                exiting={ZoomOut.duration(150)}
                style={styles.checkContainer}
              >
                <Feather name="check" size={14} color={Brand.buttonPrimaryText} />
              </Animated.View>
            )}
          </Animated.View>
        )}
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
  iconStyle: {
    marginLeft: Spacing.xs,
  },
});
