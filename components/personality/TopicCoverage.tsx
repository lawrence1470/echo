import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { Colors, Typography, Spacing, BorderRadius, Brand } from '@/constants/theme';
import { LifeTopic } from '@/types/database';

interface TopicCoverageProps {
  coveredTopics: LifeTopic[];
}

const TOPIC_DISPLAY: Record<LifeTopic, { label: string; emoji: string }> = {
  work: { label: 'Work', emoji: '💼' },
  relationships: { label: 'Relationships', emoji: '💕' },
  health: { label: 'Health', emoji: '🏃' },
  creativity: { label: 'Creativity', emoji: '🎨' },
  social: { label: 'Social', emoji: '👥' },
  personal_growth: { label: 'Growth', emoji: '🌱' },
  daily_life: { label: 'Daily Life', emoji: '☀️' },
  emotions: { label: 'Emotions', emoji: '💭' },
  family: { label: 'Family', emoji: '👨‍👩‍👧' },
  finances: { label: 'Finances', emoji: '💰' },
};

const ALL_TOPICS: LifeTopic[] = [
  'work', 'relationships', 'health', 'creativity', 'social',
  'personal_growth', 'daily_life', 'emotions', 'family', 'finances',
];

export function TopicCoverage({ coveredTopics }: TopicCoverageProps) {
  const coveragePercent = Math.round((coveredTopics.length / ALL_TOPICS.length) * 100);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Life Areas</Text>
        <Text style={styles.coverage}>{coveragePercent}% coverage</Text>
      </View>

      {/* Topic chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipContainer}
      >
        {ALL_TOPICS.map((topic) => {
          const isCovered = coveredTopics.includes(topic);
          const display = TOPIC_DISPLAY[topic];

          return (
            <View
              key={topic}
              style={[
                styles.chip,
                isCovered ? styles.chipCovered : styles.chipUncovered,
              ]}
            >
              <Text style={styles.chipEmoji}>{display.emoji}</Text>
              <Text
                style={[
                  styles.chipLabel,
                  isCovered ? styles.chipLabelCovered : styles.chipLabelUncovered,
                ]}
              >
                {display.label}
              </Text>
            </View>
          );
        })}
      </ScrollView>

      {/* Hint */}
      {coveredTopics.length < ALL_TOPICS.length && (
        <Text style={styles.hint}>
          Journal about more areas to build a richer portrait
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: Spacing.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    marginBottom: Spacing.sm,
  },
  title: {
    fontFamily: Typography.family.semibold,
    fontSize: Typography.size.base,
    color: Brand.text,
  },
  coverage: {
    fontFamily: Typography.family.medium,
    fontSize: Typography.size.sm,
    color: Brand.textMuted,
  },
  chipContainer: {
    paddingHorizontal: Spacing.md,
    gap: Spacing.xs,
    flexDirection: 'row',
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
    gap: 4,
  },
  chipCovered: {
    backgroundColor: Colors.gray[800],
  },
  chipUncovered: {
    backgroundColor: Colors.gray[100],
    borderWidth: 1,
    borderColor: Colors.gray[200],
  },
  chipEmoji: {
    fontSize: 14,
  },
  chipLabel: {
    fontFamily: Typography.family.medium,
    fontSize: Typography.size.xs,
  },
  chipLabelCovered: {
    color: Colors.white,
  },
  chipLabelUncovered: {
    color: Brand.textMuted,
  },
  hint: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.xs,
    color: Brand.textMuted,
    textAlign: 'center',
    marginTop: Spacing.sm,
    paddingHorizontal: Spacing.md,
  },
});
