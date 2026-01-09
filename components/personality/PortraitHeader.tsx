import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors, Typography, Spacing, BorderRadius, Brand } from '@/constants/theme';
import { PersonalityPortrait } from '@/types/database';

interface PortraitHeaderProps {
  portrait: PersonalityPortrait;
}

export function PortraitHeader({ portrait }: PortraitHeaderProps) {
  const { total_entries_analyzed, topics_covered, top_values } = portrait;

  // Calculate overall confidence level
  const traitConfidences = [
    portrait.traits.openness.confidence,
    portrait.traits.conscientiousness.confidence,
    portrait.traits.extraversion.confidence,
    portrait.traits.agreeableness.confidence,
    portrait.traits.neuroticism.confidence,
  ];
  const avgConfidence = traitConfidences.reduce((a, b) => a + b, 0) / traitConfidences.length;
  const portraitMaturity = avgConfidence >= 4 ? 'Established' : avgConfidence >= 2 ? 'Emerging' : 'Early';

  return (
    <View style={styles.container}>
      {/* Title */}
      <View style={styles.titleSection}>
        <Text style={styles.title}>Your Portrait</Text>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{portraitMaturity}</Text>
        </View>
      </View>

      {/* Subtitle */}
      <Text style={styles.subtitle}>
        Patterns discovered from your journal entries
      </Text>

      {/* Stats row */}
      <View style={styles.statsRow}>
        <StatItem
          value={total_entries_analyzed.toString()}
          label="Entries"
        />
        <View style={styles.statDivider} />
        <StatItem
          value={topics_covered.length.toString()}
          label="Topics"
        />
        <View style={styles.statDivider} />
        <StatItem
          value={top_values.length.toString()}
          label="Values"
        />
      </View>

      {/* Disclaimer */}
      <View style={styles.disclaimer}>
        <Text style={styles.disclaimerText}>
          These patterns are based on your journal entries and may not capture your complete personality.
          They become more accurate as you journal about different areas of life.
        </Text>
      </View>
    </View>
  );
}

function StatItem({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.statItem}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  titleSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  title: {
    fontFamily: Typography.family.bold,
    fontSize: Typography.size['2xl'],
    color: Brand.text,
  },
  badge: {
    backgroundColor: Colors.gray[100],
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.full,
  },
  badgeText: {
    fontFamily: Typography.family.medium,
    fontSize: 10,
    color: Brand.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  subtitle: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.sm,
    color: Brand.textSecondary,
    marginBottom: Spacing.lg,
  },
  // Stats
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Brand.card,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Brand.cardBorder,
    paddingVertical: Spacing.md,
    marginBottom: Spacing.md,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontFamily: Typography.family.bold,
    fontSize: Typography.size.xl,
    color: Brand.text,
  },
  statLabel: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.xs,
    color: Brand.textMuted,
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 30,
    backgroundColor: Colors.gray[200],
  },
  // Disclaimer
  disclaimer: {
    backgroundColor: Colors.gray[50],
    borderRadius: BorderRadius.md,
    padding: Spacing.sm,
  },
  disclaimerText: {
    fontFamily: Typography.family.regular,
    fontSize: 11,
    color: Brand.textMuted,
    textAlign: 'center',
    lineHeight: 11 * 1.5,
  },
});
