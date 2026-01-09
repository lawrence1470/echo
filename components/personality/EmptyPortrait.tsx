import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors, Typography, Spacing, BorderRadius, Brand } from '@/constants/theme';

interface EmptyPortraitProps {
  currentEntries: number;
  minimumRequired: number;
}

export function EmptyPortrait({ currentEntries, minimumRequired }: EmptyPortraitProps) {
  const remaining = minimumRequired - currentEntries;
  const progress = Math.round((currentEntries / minimumRequired) * 100);

  return (
    <View style={styles.container}>
      <View style={styles.iconContainer}>
        <Text style={styles.icon}>🌱</Text>
      </View>

      <Text style={styles.title}>Your Portrait is Growing</Text>

      <Text style={styles.description}>
        We need a few more journal entries to start discovering your personality patterns.
      </Text>

      {/* Progress indicator */}
      <View style={styles.progressSection}>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${progress}%` }]} />
        </View>
        <Text style={styles.progressText}>
          {currentEntries} of {minimumRequired} entries
        </Text>
      </View>

      <View style={styles.callout}>
        <Text style={styles.calloutText}>
          {remaining === 1
            ? "Just 1 more entry to go!"
            : `${remaining} more entries to go`}
        </Text>
      </View>

      {/* Tips */}
      <View style={styles.tipsContainer}>
        <Text style={styles.tipsTitle}>Tips for better insights:</Text>
        <View style={styles.tip}>
          <Text style={styles.tipBullet}>•</Text>
          <Text style={styles.tipText}>Share how you feel about experiences</Text>
        </View>
        <View style={styles.tip}>
          <Text style={styles.tipBullet}>•</Text>
          <Text style={styles.tipText}>Describe your thoughts and reactions</Text>
        </View>
        <View style={styles.tip}>
          <Text style={styles.tipBullet}>•</Text>
          <Text style={styles.tipText}>Journal about different areas of life</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  iconContainer: {
    marginBottom: Spacing.lg,
  },
  icon: {
    fontSize: 64,
  },
  title: {
    fontFamily: Typography.family.bold,
    fontSize: Typography.size['2xl'],
    color: Brand.text,
    marginBottom: Spacing.sm,
    textAlign: 'center',
  },
  description: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.base,
    color: Brand.textSecondary,
    textAlign: 'center',
    marginBottom: Spacing.xl,
    lineHeight: Typography.size.base * Typography.leading.relaxed,
  },
  // Progress
  progressSection: {
    width: '100%',
    marginBottom: Spacing.lg,
  },
  progressTrack: {
    height: 8,
    backgroundColor: Colors.gray[200],
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: Spacing.xs,
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.gray[700],
    borderRadius: 4,
  },
  progressText: {
    fontFamily: Typography.family.medium,
    fontSize: Typography.size.sm,
    color: Brand.textMuted,
    textAlign: 'center',
  },
  // Callout
  callout: {
    backgroundColor: Colors.gray[100],
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    marginBottom: Spacing.xl,
  },
  calloutText: {
    fontFamily: Typography.family.semibold,
    fontSize: Typography.size.sm,
    color: Brand.text,
  },
  // Tips
  tipsContainer: {
    width: '100%',
    backgroundColor: Brand.card,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Brand.cardBorder,
    padding: Spacing.md,
  },
  tipsTitle: {
    fontFamily: Typography.family.semibold,
    fontSize: Typography.size.sm,
    color: Brand.text,
    marginBottom: Spacing.sm,
  },
  tip: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: Spacing.xs,
  },
  tipBullet: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.sm,
    color: Brand.textMuted,
    marginRight: Spacing.xs,
    lineHeight: Typography.size.sm * Typography.leading.relaxed,
  },
  tipText: {
    flex: 1,
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.sm,
    color: Brand.textSecondary,
    lineHeight: Typography.size.sm * Typography.leading.relaxed,
  },
});
