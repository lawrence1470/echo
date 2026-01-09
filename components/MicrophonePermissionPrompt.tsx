import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Feather } from '@expo/vector-icons';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withSequence,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { Brand, Typography, Spacing, BorderRadius, Colors } from '@/constants/theme';

interface MicrophonePermissionPromptProps {
  status: 'undetermined' | 'denied';
  onRequestPermission: () => void;
  onOpenSettings: () => void;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export default function MicrophonePermissionPrompt({
  status,
  onRequestPermission,
  onOpenSettings,
}: MicrophonePermissionPromptProps) {
  const isDenied = status === 'denied';
  const buttonScale = useSharedValue(1);

  const animatedButtonStyle = useAnimatedStyle(() => ({
    transform: [{ scale: buttonScale.value }],
  }));

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    buttonScale.value = withSequence(
      withSpring(0.95, { damping: 15, stiffness: 400 }),
      withSpring(1, { damping: 15, stiffness: 300 })
    );

    if (isDenied) {
      onOpenSettings();
    } else {
      onRequestPermission();
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.iconContainer}>
        <Feather name="mic-off" size={40} color={Brand.textMuted} />
      </View>

      <Text style={styles.title}>
        {isDenied ? 'Microphone Access Denied' : 'Microphone Access Needed'}
      </Text>

      <Text style={styles.description}>
        {isDenied
          ? 'Please enable microphone access in Settings to record voice entries.'
          : 'To record voice diary entries, we need access to your microphone.'}
      </Text>

      <AnimatedPressable
        style={[styles.button, animatedButtonStyle]}
        onPress={handlePress}
      >
        <Feather
          name={isDenied ? 'settings' : 'mic'}
          size={18}
          color={Brand.background}
          style={styles.buttonIcon}
        />
        <Text style={styles.buttonText}>
          {isDenied ? 'Open Settings' : 'Allow Microphone'}
        </Text>
      </AnimatedPressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing['2xl'],
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.gray[100],
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.lg,
  },
  title: {
    fontFamily: Typography.family.semibold,
    fontSize: Typography.size.xl,
    color: Brand.text,
    textAlign: 'center',
    marginBottom: Spacing.sm,
  },
  description: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.base,
    color: Brand.textMuted,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: Spacing.xl,
    maxWidth: 280,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Brand.text,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.xl,
    borderRadius: BorderRadius.full,
  },
  buttonIcon: {
    marginRight: Spacing.sm,
  },
  buttonText: {
    fontFamily: Typography.family.semibold,
    fontSize: Typography.size.base,
    color: Brand.background,
  },
});
