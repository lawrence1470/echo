import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { Brand, Typography, Spacing, BorderRadius, Colors } from '@/constants/theme';
import { GuidedPrompt, getPromptIcon } from '@/lib/prompts';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

// Format topic name for display (e.g., "personal_growth" -> "personal growth")
function formatTopicName(topic: string): string {
  return topic.replace(/_/g, ' ');
}

interface PromptCardProps {
  prompt: GuidedPrompt;
  onPress: () => void;
  variant?: 'default' | 'compact';
}

export function PromptCard({ prompt, onPress, variant = 'default' }: PromptCardProps) {
  const scale = useSharedValue(1);
  const badgePulse = useSharedValue(1);
  const hasStartedPulse = useSharedValue(false);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  // Pulsing animation for NEW badge
  const badgeAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: badgePulse.value }],
  }));

  // Start pulse animation if newly unlocked (only once)
  if (prompt.is_newly_unlocked && !hasStartedPulse.value) {
    hasStartedPulse.value = true;
    badgePulse.value = withRepeat(
      withSequence(
        withTiming(1.1, { duration: 600 }),
        withTiming(1, { duration: 600 })
      ),
      3,
      false
    );
  }

  const handlePressIn = () => {
    scale.value = withSpring(0.98, { damping: 15, stiffness: 400 });
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 15, stiffness: 400 });
  };

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress();
  };

  const iconName = getPromptIcon(prompt.icon);
  const hasGapTopics = prompt.gap_topics && prompt.gap_topics.length > 0;
  const isNewlyUnlocked = prompt.is_newly_unlocked;

  if (variant === 'compact') {
    return (
      <AnimatedPressable
        style={[styles.cardCompact, animatedStyle]}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onPress={handlePress}
      >
        <View style={styles.iconContainerCompact}>
          <Ionicons name={iconName} size={20} color={Colors.gray[600]} />
        </View>
        <View style={styles.contentCompact}>
          <Text style={styles.titleCompact} numberOfLines={1}>
            {prompt.title}
          </Text>
          <Text style={styles.durationCompact}>{prompt.questions?.length || 0} questions</Text>
        </View>
        <Ionicons name="chevron-forward" size={16} color={Colors.gray[500]} />
      </AnimatedPressable>
    );
  }

  return (
    <AnimatedPressable
      style={[styles.card, animatedStyle]}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={handlePress}
    >
      <View style={styles.iconContainer}>
        <Ionicons name={iconName} size={20} color={Colors.gray[600]} />
        {isNewlyUnlocked && (
          <View style={styles.unlockBadge}>
            <Ionicons name="lock-open" size={10} color={Colors.gray[800]} />
          </View>
        )}
      </View>
      <View style={styles.content}>
        <View style={styles.titleRow}>
          <Text style={styles.title} numberOfLines={1}>{prompt.title}</Text>
          {isNewlyUnlocked && (
            <Animated.View style={[styles.newBadge, badgeAnimatedStyle]}>
              <Text style={styles.newBadgeText}>NEW</Text>
            </Animated.View>
          )}
        </View>
        <Text style={styles.description} numberOfLines={1}>
          {prompt.description}
        </Text>
        {hasGapTopics && (
          <View style={styles.gapContainer}>
            <Ionicons name="sparkles" size={12} color={Colors.gray[500]} />
            <Text style={styles.gapText}>
              Explore {formatTopicName(prompt.gap_topics![0])}
              {prompt.gap_topics!.length > 1 && ` +${prompt.gap_topics!.length - 1}`}
            </Text>
          </View>
        )}
      </View>
      <Ionicons name="chevron-forward" size={18} color={Colors.gray[500]} />
    </AnimatedPressable>
  );
}

interface FreeFlowCardProps {
  onPress: () => void;
}

export function FreeFlowCard({ onPress }: FreeFlowCardProps) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.98, { damping: 15, stiffness: 400 });
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 15, stiffness: 400 });
  };

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onPress();
  };

  return (
    <AnimatedPressable
      style={[styles.freeFlowCard, animatedStyle]}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={handlePress}
    >
      <View style={styles.freeFlowIcon}>
        <Ionicons name="mic" size={28} color={Brand.text} />
      </View>
      <View style={styles.freeFlowContent}>
        <Text style={styles.freeFlowTitle}>Free Flow</Text>
        <Text style={styles.freeFlowDescription}>
          Just talk about whatever's on your mind. No guidance.
        </Text>
      </View>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  // Default Card - matches skeleton card layout
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Brand.card,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Brand.border,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.gray[100],
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
    position: 'relative',
  },
  unlockBadge: {
    position: 'absolute',
    bottom: -4,
    right: -4,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: Colors.gray[300],
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Brand.card,
  },
  content: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  title: {
    fontFamily: Typography.family.medium,
    fontSize: Typography.size.base,
    color: Brand.text,
    marginBottom: 2,
    flexShrink: 1,
  },
  newBadge: {
    backgroundColor: Colors.gray[200],
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  newBadgeText: {
    fontFamily: Typography.mono.bold,
    fontSize: 9,
    color: Colors.gray[700],
    letterSpacing: 0.5,
  },
  description: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.sm,
    color: Brand.textSecondary,
  },
  gapContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  gapText: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.xs,
    color: Colors.gray[500],
  },

  // Compact Card
  cardCompact: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Brand.card,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Brand.border,
    padding: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  iconContainerCompact: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.sm,
    backgroundColor: Colors.gray[100],
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.sm,
  },
  contentCompact: {
    flex: 1,
  },
  titleCompact: {
    fontFamily: Typography.family.medium,
    fontSize: Typography.size.base,
    color: Brand.text,
  },
  durationCompact: {
    fontFamily: Typography.mono.regular,
    fontSize: Typography.size.xs,
    color: Colors.gray[500],
  },

  // Free Flow Card
  freeFlowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.gray[100],
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.gray[200],
    borderStyle: 'dashed',
    padding: Spacing.md,
    marginTop: Spacing.md,
  },
  freeFlowIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Brand.card,
    borderWidth: 1,
    borderColor: Brand.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
  },
  freeFlowContent: {
    flex: 1,
  },
  freeFlowTitle: {
    fontFamily: Typography.header.semibold,
    fontSize: Typography.size.lg,
    color: Brand.text,
    marginBottom: 2,
  },
  freeFlowDescription: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.sm,
    color: Brand.textMuted,
    lineHeight: Typography.size.sm * Typography.leading.normal,
  },
});
