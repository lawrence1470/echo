import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors, Typography, Spacing, BorderRadius, Brand } from '@/constants/theme';

interface ValuesSectionProps {
  values: string[];
  copingPatterns: string[];
}

export function ValuesSection({ values, copingPatterns }: ValuesSectionProps) {
  const hasValues = values.length > 0;
  const hasCoping = copingPatterns.length > 0;

  if (!hasValues && !hasCoping) {
    return null;
  }

  return (
    <View style={styles.container}>
      {/* Values */}
      {hasValues && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionEmoji}>💎</Text>
            <Text style={styles.sectionTitle}>Core Values</Text>
          </View>
          <Text style={styles.sectionSubtitle}>What matters most in your entries</Text>
          <View style={styles.tagContainer}>
            {values.map((value, index) => (
              <View key={index} style={styles.tag}>
                <Text style={styles.tagText}>{value}</Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* Coping Patterns */}
      {hasCoping && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionEmoji}>🛡️</Text>
            <Text style={styles.sectionTitle}>Coping Patterns</Text>
          </View>
          <Text style={styles.sectionSubtitle}>How you handle challenges</Text>
          <View style={styles.tagContainer}>
            {copingPatterns.map((pattern, index) => (
              <View key={index} style={[styles.tag, styles.copingTag]}>
                <Text style={[styles.tagText, styles.copingTagText]}>{pattern}</Text>
              </View>
            ))}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: Spacing.md,
    marginTop: Spacing.md,
    gap: Spacing.lg,
  },
  section: {
    // Section container
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    marginBottom: 2,
  },
  sectionEmoji: {
    fontSize: 16,
  },
  sectionTitle: {
    fontFamily: Typography.family.semibold,
    fontSize: Typography.size.base,
    color: Brand.text,
  },
  sectionSubtitle: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.xs,
    color: Brand.textMuted,
    marginBottom: Spacing.sm,
  },
  tagContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  tag: {
    backgroundColor: Colors.gray[800],
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
  },
  tagText: {
    fontFamily: Typography.family.medium,
    fontSize: Typography.size.xs,
    color: Colors.white,
  },
  copingTag: {
    backgroundColor: Colors.gray[100],
    borderWidth: 1,
    borderColor: Colors.gray[200],
  },
  copingTagText: {
    color: Brand.textSecondary,
  },
});
