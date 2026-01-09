import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, ActivityIndicator } from 'react-native';
import { Colors, Typography, Spacing, BorderRadius, Brand } from '@/constants/theme';
import { AccuracyRating, PersonalityPortrait } from '@/types/database';
import { supabase } from '@/lib/supabase';

interface PortraitFeedbackProps {
  portrait: PersonalityPortrait;
  onFeedbackSubmitted: (rating: AccuracyRating) => void;
}

const RATING_OPTIONS: { value: AccuracyRating; label: string }[] = [
  { value: 'yes', label: 'Yes' },
  { value: 'somewhat', label: 'Somewhat' },
  { value: 'no', label: 'Not really' },
];

/**
 * Check if portrait is mature enough to ask for feedback
 * Requirements: 10+ entries AND at least one trait with confidence >= 3
 */
function isPortraitMature(portrait: PersonalityPortrait): boolean {
  if (portrait.total_entries_analyzed < 10) return false;

  const maxConfidence = Math.max(
    portrait.traits.openness.confidence,
    portrait.traits.conscientiousness.confidence,
    portrait.traits.extraversion.confidence,
    portrait.traits.agreeableness.confidence,
    portrait.traits.neuroticism.confidence
  );

  return maxConfidence >= 3;
}

export function PortraitFeedback({ portrait, onFeedbackSubmitted }: PortraitFeedbackProps) {
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Don't show if feedback already given
  if (portrait.feedback_given_at) {
    return null;
  }

  // Don't show if portrait isn't mature enough
  if (!isPortraitMature(portrait)) {
    return null;
  }

  const handleRating = async (rating: AccuracyRating) => {
    setSubmitting(true);
    setError(null);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error('Not authenticated');
      }

      const { error: updateError } = await supabase
        .from('personality_portraits')
        .update({
          user_accuracy_rating: rating,
          feedback_given_at: new Date().toISOString(),
        })
        .eq('user_id', session.user.id);

      if (updateError) {
        throw updateError;
      }

      setSubmitted(true);
      onFeedbackSubmitted(rating);
    } catch (err) {
      console.error('Feedback submission error:', err);
      setError('Failed to submit feedback');
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <View style={styles.container}>
        <View style={styles.thankYouCard}>
          <Text style={styles.thankYouText}>Thanks for your feedback!</Text>
          <Text style={styles.thankYouSubtext}>
            This helps us improve your portrait over time.
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Does this portrait feel accurate?</Text>

        <View style={styles.buttonsRow}>
          {RATING_OPTIONS.map((option) => (
            <Pressable
              key={option.value}
              style={({ pressed }) => [
                styles.ratingButton,
                pressed && styles.ratingButtonPressed,
              ]}
              onPress={() => handleRating(option.value)}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator size="small" color={Colors.gray[600]} />
              ) : (
                <Text style={styles.ratingButtonText}>{option.label}</Text>
              )}
            </Pressable>
          ))}
        </View>

        <Text style={styles.helperText}>
          Your feedback helps improve this feature
        </Text>

        {error && <Text style={styles.errorText}>{error}</Text>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.lg,
  },
  card: {
    backgroundColor: Brand.card,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Brand.cardBorder,
    padding: Spacing.lg,
    alignItems: 'center',
  },
  title: {
    fontFamily: Typography.family.semibold,
    fontSize: Typography.size.base,
    color: Brand.text,
    textAlign: 'center',
    marginBottom: Spacing.md,
  },
  buttonsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  ratingButton: {
    flex: 1,
    backgroundColor: Colors.gray[100],
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
  },
  ratingButtonPressed: {
    backgroundColor: Colors.gray[200],
  },
  ratingButtonText: {
    fontFamily: Typography.family.medium,
    fontSize: Typography.size.sm,
    color: Brand.text,
  },
  helperText: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.xs,
    color: Brand.textMuted,
    textAlign: 'center',
  },
  errorText: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.xs,
    color: Colors.red?.[500] || '#ef4444',
    textAlign: 'center',
    marginTop: Spacing.sm,
  },
  thankYouCard: {
    backgroundColor: Colors.gray[50],
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    alignItems: 'center',
  },
  thankYouText: {
    fontFamily: Typography.family.semibold,
    fontSize: Typography.size.base,
    color: Brand.text,
    marginBottom: Spacing.xs,
  },
  thankYouSubtext: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.sm,
    color: Brand.textMuted,
    textAlign: 'center',
  },
});
