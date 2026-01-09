import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Colors, Spacing } from '@/constants/theme';

interface ConfidenceDotsProps {
  level: number; // 0-5
  size?: 'sm' | 'md' | 'lg';
  maxDots?: number;
}

const DOT_SIZES = {
  sm: 6,
  md: 8,
  lg: 10,
};

const GAP_SIZES = {
  sm: 3,
  md: 4,
  lg: 5,
};

export function ConfidenceDots({ level, size = 'md', maxDots = 5 }: ConfidenceDotsProps) {
  const dotSize = DOT_SIZES[size];
  const gap = GAP_SIZES[size];

  return (
    <View style={[styles.container, { gap }]}>
      {Array.from({ length: maxDots }).map((_, index) => (
        <View
          key={index}
          style={[
            styles.dot,
            {
              width: dotSize,
              height: dotSize,
              borderRadius: dotSize / 2,
              backgroundColor: index < level ? Colors.gray[700] : Colors.gray[200],
            },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dot: {
    // Dynamic styles applied inline
  },
});
