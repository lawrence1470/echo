import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { RadarChart } from 'react-native-gifted-charts';
import { Brand, Typography, Spacing, Colors } from '@/constants/theme';
import { EmotionQuadrantData } from '@/hooks/useEmotionQuadrants';

interface ValenceArousalChartProps {
  data: EmotionQuadrantData | null;
  size?: number;
}

export function ValenceArousalChart({ data, size = 240 }: ValenceArousalChartProps) {
  // Convert quadrant data to chart values (0-100 scale)
  const getQuadrantValue = (key: keyof EmotionQuadrantData['quadrants']) => {
    if (!data?.quadrants?.[key]) return 0;
    return Math.round((data.quadrants[key]?.avg_confidence || 0) * 100);
  };

  const chartData = [
    getQuadrantValue('positive_energized'),  // Top: Joy, Excitement
    getQuadrantValue('positive_calm'),       // Right: Calm, Gratitude, Hope
    getQuadrantValue('negative_calm'),       // Bottom: Sadness
    getQuadrantValue('negative_energized'),  // Left: Anxiety, Anger, Stress
  ];

  // Option A: Cleaner, friendlier labels
  const labels = ['Joy', 'Peace', 'Sad', 'Stress'];

  // Check if we have any data to display
  const hasData = chartData.some(v => v > 0);

  if (!hasData) {
    return (
      <View style={[styles.container, { width: size, height: size }]}>
        <View style={styles.emptyState}>
          <Text style={styles.emptyText}>No emotion data yet</Text>
          <Text style={styles.emptySubtext}>Record entries to see your emotional patterns</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <RadarChart
        data={chartData}
        labels={labels}
        maxValue={100}
        chartSize={size}
        noOfSections={4}
        circular
        isAnimated
        animationDuration={600}
        // Option B: Lighter grid
        gridConfig={{
          stroke: Colors.gray[200],
          strokeWidth: 0.5,
          fill: 'transparent',
          opacity: 0.6,
          strokeDashArray: [4, 4],
        }}
        polygonConfig={{
          stroke: Colors.gray[700],
          strokeWidth: 2,
          fill: Colors.gray[100],
          opacity: 0.4,
        }}
        asterLinesConfig={{
          stroke: Colors.gray[200],
          strokeWidth: 0.5,
          strokeDashArray: [2, 2],
        }}
        labelConfig={{
          fontSize: 13,
          stroke: Colors.gray[800],
          fontFamily: Typography.family.semibold,
          fontWeight: '600',
        }}
        // Option C: Show data values
        showDataValuesAsLabels
        dataLabelConfig={{
          fontSize: 11,
          stroke: Colors.gray[600],
          fontFamily: Typography.family.medium,
        }}
      />

      {/* Option C: Value indicators below chart */}
      <View style={styles.valuesContainer}>
        <View style={styles.valueRow}>
          <ValuePill label="Joy" value={chartData[0]} />
          <ValuePill label="Peace" value={chartData[1]} />
        </View>
        <View style={styles.valueRow}>
          <ValuePill label="Stress" value={chartData[3]} />
          <ValuePill label="Sad" value={chartData[2]} />
        </View>
      </View>

      {/* Option D: Better legend explaining quadrants */}
      <View style={styles.legend}>
        <Text style={styles.legendTitle}>What each area means</Text>
        <View style={styles.legendGrid}>
          <View style={styles.legendItem}>
            <Text style={styles.legendEmoji}>😊</Text>
            <Text style={styles.legendLabel}>Joy</Text>
            <Text style={styles.legendDesc}>excitement, happiness</Text>
          </View>
          <View style={styles.legendItem}>
            <Text style={styles.legendEmoji}>😌</Text>
            <Text style={styles.legendLabel}>Peace</Text>
            <Text style={styles.legendDesc}>calm, gratitude, hope</Text>
          </View>
          <View style={styles.legendItem}>
            <Text style={styles.legendEmoji}>😰</Text>
            <Text style={styles.legendLabel}>Stress</Text>
            <Text style={styles.legendDesc}>anxiety, frustration</Text>
          </View>
          <View style={styles.legendItem}>
            <Text style={styles.legendEmoji}>😢</Text>
            <Text style={styles.legendLabel}>Sad</Text>
            <Text style={styles.legendDesc}>sadness, low energy</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

// Value pill component
function ValuePill({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.valuePill}>
      <Text style={styles.valuePillLabel}>{label}</Text>
      <Text style={styles.valuePillValue}>{value}%</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  emptyText: {
    fontFamily: Typography.family.medium,
    fontSize: Typography.size.base,
    color: Brand.textMuted,
    marginBottom: Spacing.xs,
  },
  emptySubtext: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.sm,
    color: Colors.gray[400],
    textAlign: 'center',
  },
  // Option C: Value indicators
  valuesContainer: {
    marginTop: Spacing.lg,
    gap: Spacing.sm,
  },
  valueRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: Spacing.md,
  },
  valuePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.gray[100],
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.md,
    borderRadius: 20,
    gap: Spacing.xs,
    minWidth: 100,
    justifyContent: 'center',
  },
  valuePillLabel: {
    fontFamily: Typography.family.medium,
    fontSize: Typography.size.sm,
    color: Colors.gray[600],
  },
  valuePillValue: {
    fontFamily: Typography.family.bold,
    fontSize: Typography.size.sm,
    color: Colors.gray[800],
  },
  // Option D: Better legend
  legend: {
    marginTop: Spacing.xl,
    width: '100%',
  },
  legendTitle: {
    fontFamily: Typography.family.medium,
    fontSize: Typography.size.xs,
    color: Colors.gray[400],
    textAlign: 'center',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: Spacing.md,
  },
  legendGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  legendItem: {
    alignItems: 'center',
    width: 80,
    padding: Spacing.sm,
  },
  legendEmoji: {
    fontSize: 20,
    marginBottom: 2,
  },
  legendLabel: {
    fontFamily: Typography.family.semibold,
    fontSize: Typography.size.sm,
    color: Colors.gray[800],
  },
  legendDesc: {
    fontFamily: Typography.family.regular,
    fontSize: 10,
    color: Colors.gray[500],
    textAlign: 'center',
  },
});
