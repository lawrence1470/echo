import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Path, G, Circle, Line } from 'react-native-svg';
import { Colors, Typography, Spacing, Brand } from '@/constants/theme';

// Plutchik's 8 primary emotions - MONOCHROMIA grayscale palette
const EMOTIONS = [
  { key: 'joy', label: 'Joy', color: Colors.gray[600] },           // #ADADAD - secondary
  { key: 'trust', label: 'Trust', color: Colors.gray[700] },       // #D4D4D4 - body
  { key: 'fear', label: 'Fear', color: Colors.gray[400] },         // #6B6B6B - placeholder
  { key: 'surprise', label: 'Surprise', color: Colors.gray[500] }, // #8C8C8C - muted
  { key: 'sadness', label: 'Sadness', color: Colors.gray[300] },   // #4A4A4A - disabled
  { key: 'disgust', label: 'Disgust', color: Colors.gray[500] },   // #8C8C8C - muted
  { key: 'anger', label: 'Anger', color: Colors.gray[200] },       // #2E2E2E - night-rider
  { key: 'anticipation', label: 'Anticipation', color: Colors.gray[600] }, // #ADADAD - secondary
];

export interface EmotionDistribution {
  [key: string]: number; // emotion key -> percentage (0-100)
}

interface PlutchikWheelProps {
  data: EmotionDistribution | null;
  size?: number;
  title?: string;
}

// Generate petal path for SVG
function generatePetalPath(
  centerX: number,
  centerY: number,
  innerRadius: number,
  outerRadius: number,
  startAngle: number,
  endAngle: number
): string {
  const startRad = (startAngle * Math.PI) / 180;
  const endRad = (endAngle * Math.PI) / 180;

  // Calculate points
  const innerStartX = centerX + innerRadius * Math.cos(startRad);
  const innerStartY = centerY + innerRadius * Math.sin(startRad);
  const outerStartX = centerX + outerRadius * Math.cos(startRad);
  const outerStartY = centerY + outerRadius * Math.sin(startRad);
  const innerEndX = centerX + innerRadius * Math.cos(endRad);
  const innerEndY = centerY + innerRadius * Math.sin(endRad);
  const outerEndX = centerX + outerRadius * Math.cos(endRad);
  const outerEndY = centerY + outerRadius * Math.sin(endRad);

  // Create arc path
  const largeArcFlag = 0;
  return `
    M ${innerStartX} ${innerStartY}
    L ${outerStartX} ${outerStartY}
    A ${outerRadius} ${outerRadius} 0 ${largeArcFlag} 1 ${outerEndX} ${outerEndY}
    L ${innerEndX} ${innerEndY}
    A ${innerRadius} ${innerRadius} 0 ${largeArcFlag} 0 ${innerStartX} ${innerStartY}
    Z
  `;
}

export function PlutchikWheel({ data, size = 280, title = "This Month's Emotions" }: PlutchikWheelProps) {
  const center = size / 2;
  const maxRadius = size * 0.38;
  const minRadius = size * 0.12;

  const hasData = data && Object.values(data).some(v => v > 0);

  if (!hasData) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>{title}</Text>
        <View style={styles.emptyState}>
          <Text style={styles.emptyText}>No emotion data yet</Text>
          <Text style={styles.emptySubtext}>Record entries to see your emotional patterns</Text>
        </View>
      </View>
    );
  }

  // Get emotions with data, sorted by percentage
  const activeEmotions = EMOTIONS
    .map(e => ({ ...e, percentage: data?.[e.key] || 0 }))
    .filter(e => e.percentage > 0)
    .sort((a, b) => b.percentage - a.percentage);

  // Calculate radius for each petal based on percentage
  const getRadius = (emotionKey: string) => {
    const percentage = data?.[emotionKey] || 0;
    return minRadius + (maxRadius - minRadius) * (percentage / 100);
  };

  const anglePerPetal = 360 / EMOTIONS.length;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>

      <View style={styles.chartRow}>
        {/* Wheel */}
        <View style={styles.wheelContainer}>
          <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
            {/* Subtle grid lines */}
            {[0.33, 0.66, 1].map((scale, i) => (
              <Circle
                key={i}
                cx={center}
                cy={center}
                r={minRadius + (maxRadius - minRadius) * scale}
                fill="none"
                stroke={Colors.gray[100]}
                strokeWidth={1}
                strokeDasharray={i === 2 ? "0" : "2,4"}
              />
            ))}

            {/* Radial lines */}
            {EMOTIONS.map((_, index) => {
              const angle = (index * anglePerPetal - 90) * Math.PI / 180;
              const x2 = center + maxRadius * Math.cos(angle);
              const y2 = center + maxRadius * Math.sin(angle);
              return (
                <Line
                  key={index}
                  x1={center}
                  y1={center}
                  x2={x2}
                  y2={y2}
                  stroke={Colors.gray[100]}
                  strokeWidth={1}
                />
              );
            })}

            {/* Emotion petals */}
            <G>
              {EMOTIONS.map((emotion, index) => {
                const startAngle = index * anglePerPetal - 90;
                const endAngle = startAngle + anglePerPetal;
                const radius = getRadius(emotion.key);
                const hasValue = (data?.[emotion.key] || 0) > 0;

                return (
                  <Path
                    key={emotion.key}
                    d={generatePetalPath(center, center, minRadius, radius, startAngle, endAngle)}
                    fill={hasValue ? Brand.text : Colors.gray[100]}
                    opacity={hasValue ? 0.15 + (data?.[emotion.key] || 0) * 0.007 : 0.3}
                    stroke={hasValue ? Brand.text : Colors.gray[200]}
                    strokeWidth={1}
                  />
                );
              })}
            </G>

            {/* Center circle */}
            <Circle
              cx={center}
              cy={center}
              r={minRadius - 2}
              fill={Colors.white}
              stroke={Colors.gray[200]}
              strokeWidth={1}
            />
          </Svg>
        </View>

        {/* Stats list */}
        <View style={styles.statsList}>
          {activeEmotions.slice(0, 5).map((emotion, index) => (
            <View key={emotion.key} style={styles.statItem}>
              <View style={styles.statRank}>
                <Text style={styles.statRankText}>{index + 1}</Text>
              </View>
              <View style={styles.statContent}>
                <Text style={styles.statLabel}>{emotion.label}</Text>
                <View style={styles.statBarContainer}>
                  <View
                    style={[
                      styles.statBar,
                      { width: `${Math.min(emotion.percentage, 100)}%` }
                    ]}
                  />
                </View>
              </View>
              <Text style={styles.statValue}>{Math.round(emotion.percentage)}%</Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  title: {
    fontFamily: Typography.family.semibold,
    fontSize: Typography.size.lg,
    color: Brand.text,
    marginBottom: Spacing.lg,
    textAlign: 'center',
  },
  chartRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
  },
  wheelContainer: {
    flexShrink: 0,
  },
  statsList: {
    flex: 1,
    gap: Spacing.sm,
    maxWidth: 140,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  statRank: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: Colors.gray[100],
    alignItems: 'center',
    justifyContent: 'center',
  },
  statRankText: {
    fontFamily: Typography.family.medium,
    fontSize: 10,
    color: Colors.gray[500],
  },
  statContent: {
    flex: 1,
    gap: 2,
  },
  statLabel: {
    fontFamily: Typography.family.medium,
    fontSize: Typography.size.xs,
    color: Brand.text,
  },
  statBarContainer: {
    height: 3,
    backgroundColor: Colors.gray[100],
    borderRadius: 1.5,
    overflow: 'hidden',
  },
  statBar: {
    height: '100%',
    backgroundColor: Brand.text,
    borderRadius: 1.5,
  },
  statValue: {
    fontFamily: Typography.family.medium,
    fontSize: Typography.size.xs,
    color: Colors.gray[500],
    width: 32,
    textAlign: 'right',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.xl,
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
    paddingHorizontal: Spacing.lg,
  },
});
