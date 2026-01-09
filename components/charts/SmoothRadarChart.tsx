import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Path, Circle, G, Defs, RadialGradient, Stop } from 'react-native-svg';
import { Colors, Typography, Spacing, Brand } from '@/constants/theme';
import { EmotionQuadrantData } from '@/hooks/useEmotionQuadrants';

interface SmoothRadarChartProps {
  data: EmotionQuadrantData | null;
  size?: number;
}

interface Point {
  x: number;
  y: number;
}

// Generate smooth closed path using quadratic bezier curves
function createSmoothPath(points: Point[]): string {
  if (points.length < 3) return '';

  const n = points.length;
  let path = '';

  // Calculate midpoints between each pair of points
  const midpoints: Point[] = [];
  for (let i = 0; i < n; i++) {
    const next = (i + 1) % n;
    midpoints.push({
      x: (points[i].x + points[next].x) / 2,
      y: (points[i].y + points[next].y) / 2,
    });
  }

  // Start at first midpoint
  path = `M ${midpoints[0].x} ${midpoints[0].y}`;

  // Draw quadratic curves through each point
  for (let i = 0; i < n; i++) {
    const next = (i + 1) % n;
    path += ` Q ${points[next].x} ${points[next].y}, ${midpoints[next].x} ${midpoints[next].y}`;
  }

  path += ' Z';
  return path;
}

// Generate point on circle
function getPointOnCircle(cx: number, cy: number, radius: number, index: number, total: number): Point {
  // Start from top (-90deg) and go clockwise
  const angle = (index * 2 * Math.PI / total) - Math.PI / 2;
  return {
    x: cx + radius * Math.cos(angle),
    y: cy + radius * Math.sin(angle),
  };
}

export function SmoothRadarChart({ data, size = 280 }: SmoothRadarChartProps) {
  const padding = 50;
  const svgSize = size + padding * 2;
  const center = svgSize / 2;
  const maxRadius = size * 0.38;

  // Labels in order: top, right, bottom, left
  const quadrants = [
    { key: 'positive_energized', label: 'Joy', emoji: '😊' },
    { key: 'positive_calm', label: 'Peace', emoji: '😌' },
    { key: 'negative_calm', label: 'Sad', emoji: '😢' },
    { key: 'negative_energized', label: 'Stress', emoji: '😰' },
  ];

  // Get quadrant value (0-100)
  const getQuadrantValue = (key: string) => {
    if (!data?.quadrants?.[key as keyof typeof data.quadrants]) return 0;
    const quadrant = data.quadrants[key as keyof typeof data.quadrants];
    return Math.round((quadrant?.avg_confidence || 0) * 100);
  };

  const values = quadrants.map(q => getQuadrantValue(q.key));
  const hasData = values.some(v => v > 0);

  // Generate data points
  const dataPoints = useMemo(() => {
    return values.map((value, i) => {
      // Minimum 20% radius for visibility
      const normalizedValue = Math.max(value / 100, 0.20);
      const radius = normalizedValue * maxRadius;
      return getPointOnCircle(center, center, radius, i, 4);
    });
  }, [values, center, maxRadius]);

  // Generate smooth path
  const smoothPath = useMemo(() => {
    if (!hasData) return '';
    return createSmoothPath(dataPoints);
  }, [dataPoints, hasData]);

  // Grid circles at 25%, 50%, 75%, 100%
  const gridLevels = [0.25, 0.5, 0.75, 1];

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
      <Svg width={svgSize} height={svgSize} viewBox={`0 0 ${svgSize} ${svgSize}`}>
        <Defs>
          <RadialGradient id="fillGradient" cx="50%" cy="50%" rx="50%" ry="50%">
            <Stop offset="0%" stopColor={Colors.gray[400]} stopOpacity="0.1" />
            <Stop offset="100%" stopColor={Colors.gray[600]} stopOpacity="0.25" />
          </RadialGradient>
        </Defs>

        {/* Grid circles */}
        <G>
          {gridLevels.map((scale, i) => (
            <Circle
              key={i}
              cx={center}
              cy={center}
              r={maxRadius * scale}
              fill="none"
              stroke={Colors.gray[200]}
              strokeWidth={1}
              strokeDasharray={i < 3 ? "6 4" : "0"}
              opacity={0.7}
            />
          ))}
        </G>

        {/* Axis lines */}
        <G>
          {quadrants.map((_, i) => {
            const outer = getPointOnCircle(center, center, maxRadius, i, 4);
            return (
              <Path
                key={i}
                d={`M ${center} ${center} L ${outer.x} ${outer.y}`}
                stroke={Colors.gray[200]}
                strokeWidth={1}
                strokeDasharray="4 4"
                opacity={0.5}
              />
            );
          })}
        </G>

        {/* Data shape with smooth curves */}
        <Path
          d={smoothPath}
          fill="url(#fillGradient)"
          stroke={Colors.gray[700]}
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Data point markers */}
        {dataPoints.map((point, i) => (
          <Circle
            key={i}
            cx={point.x}
            cy={point.y}
            r={6}
            fill={Colors.white}
            stroke={Colors.gray[700]}
            strokeWidth={2}
          />
        ))}
      </Svg>

      {/* External labels positioned around chart */}
      <View style={[styles.labelContainer, { width: svgSize, height: svgSize }]}>
        {/* Top - Joy */}
        <View style={[styles.label, { top: 5, left: svgSize / 2 - 25 }]}>
          <Text style={styles.labelEmoji}>{quadrants[0].emoji}</Text>
          <Text style={styles.labelText}>{quadrants[0].label}</Text>
          <Text style={styles.labelValue}>{values[0]}%</Text>
        </View>

        {/* Right - Peace */}
        <View style={[styles.label, { top: svgSize / 2 - 30, right: 5 }]}>
          <Text style={styles.labelEmoji}>{quadrants[1].emoji}</Text>
          <Text style={styles.labelText}>{quadrants[1].label}</Text>
          <Text style={styles.labelValue}>{values[1]}%</Text>
        </View>

        {/* Bottom - Sad */}
        <View style={[styles.label, { bottom: 5, left: svgSize / 2 - 20 }]}>
          <Text style={styles.labelEmoji}>{quadrants[2].emoji}</Text>
          <Text style={styles.labelText}>{quadrants[2].label}</Text>
          <Text style={styles.labelValue}>{values[2]}%</Text>
        </View>

        {/* Left - Stress */}
        <View style={[styles.label, { top: svgSize / 2 - 30, left: 5 }]}>
          <Text style={styles.labelEmoji}>{quadrants[3].emoji}</Text>
          <Text style={styles.labelText}>{quadrants[3].label}</Text>
          <Text style={styles.labelValue}>{values[3]}%</Text>
        </View>
      </View>

      {/* Legend */}
      <View style={styles.legend}>
        <Text style={styles.legendTitle}>Emotional Balance</Text>
        <View style={styles.legendGrid}>
          <View style={styles.legendRow}>
            <LegendItem emoji="😊" label="Joy" desc="excitement, happiness" />
            <LegendItem emoji="😌" label="Peace" desc="calm, gratitude" />
          </View>
          <View style={styles.legendRow}>
            <LegendItem emoji="😰" label="Stress" desc="anxiety, frustration" />
            <LegendItem emoji="😢" label="Sad" desc="sadness, low energy" />
          </View>
        </View>
      </View>
    </View>
  );
}

function LegendItem({ emoji, label, desc }: { emoji: string; label: string; desc: string }) {
  return (
    <View style={styles.legendItem}>
      <Text style={styles.legendItemEmoji}>{emoji}</Text>
      <View>
        <Text style={styles.legendItemLabel}>{label}</Text>
        <Text style={styles.legendItemDesc}>{desc}</Text>
      </View>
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
  // Label positioning
  labelContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  label: {
    position: 'absolute',
    alignItems: 'center',
  },
  labelEmoji: {
    fontSize: 20,
  },
  labelText: {
    fontFamily: Typography.family.semibold,
    fontSize: 13,
    color: Colors.gray[800],
  },
  labelValue: {
    fontFamily: Typography.family.medium,
    fontSize: 11,
    color: Colors.gray[500],
  },
  // Legend
  legend: {
    marginTop: Spacing.md,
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
    gap: Spacing.sm,
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: Spacing.xl,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    minWidth: 130,
  },
  legendItemEmoji: {
    fontSize: 22,
  },
  legendItemLabel: {
    fontFamily: Typography.family.semibold,
    fontSize: Typography.size.sm,
    color: Colors.gray[800],
  },
  legendItemDesc: {
    fontFamily: Typography.family.regular,
    fontSize: 10,
    color: Colors.gray[500],
  },
});
