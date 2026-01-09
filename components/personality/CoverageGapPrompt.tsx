import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Colors, Typography, Spacing, BorderRadius, Brand, Shadows } from '@/constants/theme';
import { CoverageGap } from '@/types/database';

interface CoverageGapPromptProps {
  gaps: CoverageGap[];
  onPromptPress?: (gap: CoverageGap) => void;
}

export function CoverageGapPrompt({ gaps, onPromptPress }: CoverageGapPromptProps) {
  if (gaps.length === 0) return null;

  // Just show the first gap as a gentle prompt
  const primaryGap = gaps[0];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.sparkle}>✨</Text>
        <Text style={styles.title}>Expand Your Portrait</Text>
      </View>

      <Pressable
        style={({ pressed }) => [
          styles.promptCard,
          pressed && onPromptPress && styles.pressed,
        ]}
        onPress={() => onPromptPress?.(primaryGap)}
        disabled={!onPromptPress}
      >
        <Text style={styles.promptText}>{primaryGap.suggestion}</Text>
        <Text style={styles.promptSubtext}>
          This helps reveal more about your personality patterns
        </Text>
      </Pressable>

      {gaps.length > 1 && (
        <View style={styles.moreSuggestions}>
          <Text style={styles.moreText}>
            +{gaps.length - 1} more suggestion{gaps.length > 2 ? 's' : ''}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: Spacing.md,
    marginVertical: Spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    marginBottom: Spacing.sm,
  },
  sparkle: {
    fontSize: 16,
  },
  title: {
    fontFamily: Typography.family.semibold,
    fontSize: Typography.size.sm,
    color: Brand.text,
  },
  promptCard: {
    backgroundColor: Brand.card,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Brand.cardBorder,
    padding: Spacing.md,
    ...Shadows.sm,
  },
  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.99 }],
  },
  promptText: {
    fontFamily: Typography.family.medium,
    fontSize: Typography.size.base,
    color: Brand.text,
    marginBottom: Spacing.xs,
  },
  promptSubtext: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.xs,
    color: Brand.textMuted,
  },
  moreSuggestions: {
    marginTop: Spacing.sm,
    alignItems: 'center',
  },
  moreText: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.xs,
    color: Brand.textMuted,
  },
});
