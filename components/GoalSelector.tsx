import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { Brand, Typography, Spacing, Colors, BorderRadius } from '@/constants/theme';
import { GoalKey, JOURNALING_GOALS } from '@/types/database';

interface GoalSelectorProps {
  selectedGoal: GoalKey | null;
  onSelectGoal: (goal: GoalKey) => void;
}

const GOAL_ORDER: GoalKey[] = ['quick', 'focused', 'deep'];

interface GoalCardProps {
  goalKey: GoalKey;
  isSelected: boolean;
  isRecommended: boolean;
  onPress: () => void;
}

function GoalCard({ goalKey, isSelected, isRecommended, onPress }: GoalCardProps) {
  const goal = JOURNALING_GOALS[goalKey];
  const titleTranslateX = useSharedValue(0);

  // Trigger wobble animation and haptic when selected
  useEffect(() => {
    if (isSelected) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      titleTranslateX.value = withSequence(
        withTiming(6, { duration: 100 }),   // shift right
        withTiming(-4, { duration: 100 }),  // bounce left
        withTiming(2, { duration: 80 }),    // small right
        withTiming(0, { duration: 80 })     // settle
      );
    }
  }, [isSelected]);

  const titleAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: titleTranslateX.value }],
  }));

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        isSelected && styles.cardSelected,
        pressed && styles.cardPressed,
      ]}
    >
      {/* Time badge with gradient */}
      <LinearGradient
        colors={isSelected
          ? [Colors.gray[400], Colors.gray[600]]
          : [Colors.gray[300], Colors.gray[400]]
        }
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.timeBadge}
      >
        <Text style={styles.timeValue}>{goal.minutesPerSession}</Text>
        <Text style={styles.timeUnit}>min</Text>
      </LinearGradient>

      {/* Content */}
      <View style={styles.content}>
        <View style={styles.topRow}>
          <Animated.Text style={[styles.name, isSelected && styles.nameSelected, titleAnimatedStyle]}>
            {goal.name}
          </Animated.Text>
          {isRecommended && (
            <Text style={styles.recommended}>Recommended</Text>
          )}
        </View>
        <Text style={styles.tagline} numberOfLines={1}>
          {goal.tagline}
        </Text>
      </View>

      {/* Check */}
      <View style={[styles.check, isSelected && styles.checkSelected]}>
        {isSelected && <Feather name="check" size={14} color={Colors.black} />}
      </View>
    </Pressable>
  );
}

export function GoalSelector({ selectedGoal, onSelectGoal }: GoalSelectorProps) {
  return (
    <View style={styles.container}>
      {GOAL_ORDER.map((goalKey) => (
        <GoalCard
          key={goalKey}
          goalKey={goalKey}
          isSelected={selectedGoal === goalKey}
          isRecommended={goalKey === 'focused'}
          onPress={() => onSelectGoal(goalKey)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.sm,
    width: '100%',
    alignSelf: 'stretch',
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 80,
    backgroundColor: Colors.gray[50],
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 12,
    width: '100%',
  },
  cardSelected: {
    backgroundColor: Colors.gray[100],
  },
  cardPressed: {
    transform: [{ scale: 0.98 }],
    opacity: 0.9,
  },

  // Time badge
  timeBadge: {
    width: 50,
    height: 50,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeValue: {
    fontFamily: Typography.mono.bold,
    fontSize: Typography.size.xl,
    color: Colors.black,
    lineHeight: Typography.size.xl * 1.2,
  },
  timeUnit: {
    fontFamily: Typography.mono.regular,
    fontSize: 9,
    color: Colors.black,
    opacity: 0.7,
    marginTop: -2,
  },

  // Content
  content: {
    flex: 1,
    marginLeft: 12,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  name: {
    fontFamily: Typography.family.semibold,
    fontSize: Typography.size.base,
    color: Brand.text,
  },
  nameSelected: {
    color: Colors.white,
  },
  recommended: {
    fontFamily: Typography.family.regular,
    fontSize: 10,
    color: Colors.gray[500],
  },
  tagline: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.sm,
    color: Brand.textMuted,
    marginTop: 2,
  },

  // Check
  check: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.gray[400],
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 10,
  },
  checkSelected: {
    backgroundColor: Colors.white,
    borderColor: Colors.white,
  },
});
