import * as React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Typography, Spacing, BorderRadius, Colors } from '@/constants/theme';

type StreakChipProps = {
  streak: number;
};

export function StreakChip({ streak }: StreakChipProps) {
  const label = streak === 0
    ? 'Start!'
    : streak === 1
      ? '1 day'
      : `${streak} days`;

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.gray[200],
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
  },
  label: {
    fontFamily: Typography.family.medium,
    fontSize: Typography.size.xs,
    color: Colors.white,
  },
});
