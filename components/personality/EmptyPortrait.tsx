import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Rect, Defs, LinearGradient, Stop } from 'react-native-svg';
import { Colors, Typography, Spacing, BorderRadius, Brand } from '@/constants/theme';
import { MatrixGrid } from '@/components/MatrixGrid';

interface EmptyPortraitProps {
  currentEntries: number;
  minimumRequired: number;
}

function SegmentedProgress({ progress }: { progress: number }) {
  const segmentCount = 10;
  const segmentWidth = 16;
  const segmentHeight = 10;
  const segmentGap = 4;
  const totalWidth = segmentCount * (segmentWidth + segmentGap) - segmentGap;
  const filledSegments = Math.round((progress / 100) * segmentCount);

  return (
    <View style={styles.progressBar}>
      <Svg width={totalWidth} height={segmentHeight}>
        <Defs>
          <LinearGradient id="segment-on" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor={Colors.gray[800]} stopOpacity={1} />
            <Stop offset="100%" stopColor={Colors.gray[700]} stopOpacity={0.8} />
          </LinearGradient>
        </Defs>
        {Array.from({ length: segmentCount }).map((_, i) => {
          const isOn = i < filledSegments;
          return (
            <Rect
              key={i}
              x={i * (segmentWidth + segmentGap)}
              y={0}
              width={segmentWidth}
              height={segmentHeight}
              rx={2}
              fill={isOn ? 'url(#segment-on)' : Colors.gray[200]}
              opacity={isOn ? 1 : 0.2}
            />
          );
        })}
      </Svg>
    </View>
  );
}

export function EmptyPortrait({ currentEntries, minimumRequired }: EmptyPortraitProps) {
  const remaining = minimumRequired - currentEntries;
  const progress = Math.round((currentEntries / minimumRequired) * 100);

  return (
    <View style={styles.container}>
      <View style={styles.matrixContainer}>
        <MatrixGrid />
      </View>

      <Text style={styles.title}>Your Portrait is Growing</Text>

      <Text style={styles.description}>
        We need a few more journal entries to start discovering your personality patterns.
      </Text>

      <View style={styles.progressSection}>
        <SegmentedProgress progress={progress} />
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
  matrixContainer: {
    marginBottom: Spacing.xl,
    alignItems: 'center',
  },
  title: {
    fontFamily: Typography.header.bold,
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
  progressSection: {
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  progressBar: {
    marginBottom: Spacing.xs,
  },
  progressText: {
    fontFamily: Typography.family.medium,
    fontSize: Typography.size.sm,
    color: Brand.textMuted,
    textAlign: 'center',
  },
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
});
