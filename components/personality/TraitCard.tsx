import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Colors, Typography, Spacing, BorderRadius, Brand } from '@/constants/theme';
import { ConfidenceDots } from './ConfidenceDots';
import { TraitPortrait, PersonalityTrait, TRAIT_INFO, getConfidenceLabel } from '@/types/database';

interface TraitCardProps {
  trait: PersonalityTrait;
  data: TraitPortrait;
  onPress?: () => void;
}

// Visual representation of trait score (-1 to 1)
function TraitBar({ score }: { score: number | null }) {
  if (score === null) {
    return (
      <View style={styles.barContainer}>
        <View style={styles.barTrack}>
          <View style={styles.barCenter} />
        </View>
      </View>
    );
  }

  // Convert -1 to 1 into 0% to 100% position
  const percentage = ((score + 1) / 2) * 100;
  const isHigh = score > 0.2;
  const isLow = score < -0.2;

  return (
    <View style={styles.barContainer}>
      <Text style={styles.barLabel}>Low</Text>
      <View style={styles.barTrack}>
        <View style={styles.barCenter} />
        <View
          style={[
            styles.barIndicator,
            {
              left: `${percentage}%`,
              backgroundColor: isHigh || isLow ? Colors.gray[700] : Colors.gray[400],
            },
          ]}
        />
      </View>
      <Text style={styles.barLabel}>High</Text>
    </View>
  );
}

export function TraitCard({ trait, data, onPress }: TraitCardProps) {
  const info = TRAIT_INFO[trait];
  const hasEnoughData = data.confidence >= 2;
  const confidenceLabel = getConfidenceLabel(data.confidence);

  return (
    <Pressable
      style={({ pressed }) => [
        styles.container,
        pressed && onPress && styles.pressed,
      ]}
      onPress={onPress}
      disabled={!onPress}
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.traitName}>{info.name}</Text>
        <View style={styles.confidence}>
          <ConfidenceDots level={data.confidence} size="sm" />
          <Text style={styles.confidenceLabel}>{confidenceLabel}</Text>
        </View>
      </View>

      {/* Score visualization */}
      <TraitBar score={data.score} />

      {/* Description */}
      {hasEnoughData && data.description ? (
        <Text style={styles.description}>{data.description}</Text>
      ) : (
        <Text style={styles.noData}>
          {data.signalCount === 0
            ? "No patterns detected yet"
            : `${data.signalCount} signal${data.signalCount === 1 ? '' : 's'} found - need more for insights`}
        </Text>
      )}

      {/* Variance warning */}
      {data.variance > 0.5 && data.signalCount >= 3 && (
        <View style={styles.varianceNote}>
          <Text style={styles.varianceText}>
            Your entries show mixed patterns for this trait
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Brand.card,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Brand.cardBorder,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
  },
  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.99 }],
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Spacing.md,
  },
  traitName: {
    fontFamily: Typography.family.semibold,
    fontSize: Typography.size.base,
    color: Brand.text,
    flex: 1,
  },
  confidence: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  confidenceLabel: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.xs,
    color: Brand.textMuted,
  },
  // Bar styles
  barContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  barLabel: {
    fontFamily: Typography.family.regular,
    fontSize: 10,
    color: Brand.textMuted,
    width: 28,
    textAlign: 'center',
  },
  barTrack: {
    flex: 1,
    height: 6,
    backgroundColor: Colors.gray[200],
    borderRadius: 3,
    position: 'relative',
  },
  barCenter: {
    position: 'absolute',
    left: '50%',
    top: 0,
    bottom: 0,
    width: 2,
    backgroundColor: Colors.gray[300],
    marginLeft: -1,
  },
  barIndicator: {
    position: 'absolute',
    width: 12,
    height: 12,
    borderRadius: 6,
    top: -3,
    marginLeft: -6,
    borderWidth: 2,
    borderColor: Colors.white,
  },
  // Description
  description: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.sm,
    color: Brand.textSecondary,
    lineHeight: Typography.size.sm * Typography.leading.relaxed,
  },
  noData: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.sm,
    color: Brand.textMuted,
    fontStyle: 'italic',
  },
  // Variance
  varianceNote: {
    marginTop: Spacing.sm,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.gray[200],
  },
  varianceText: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.xs,
    color: Brand.textMuted,
  },
});
