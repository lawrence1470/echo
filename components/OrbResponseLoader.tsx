import React from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import ShimmeringText from './ShimmeringText';
import { Colors, Typography, Spacing } from '@/constants/theme';

export type OrbStage = 'idle' | 'transcribing' | 'thinking' | 'complete';

interface OrbResponseLoaderProps {
  /** Current processing stage */
  stage: OrbStage;
}

const STAGE_LABELS: Record<OrbStage, string> = {
  idle: '',
  transcribing: 'Listening...',
  thinking: 'Processing...',
  complete: '',
};

/**
 * OrbResponseLoader - Shows loading states with shimmering text effect.
 * Displays "Listening..." or "Processing..." with animated shimmer.
 * Uses the NOIR design system with warm monochrome colors.
 */
export default function OrbResponseLoader({ stage }: OrbResponseLoaderProps) {
  const isLoading = stage === 'transcribing' || stage === 'thinking';

  if (!isLoading) {
    return null;
  }

  const label = STAGE_LABELS[stage];

  return (
    <Animated.View
      style={styles.container}
      entering={FadeIn.duration(300)}
      exiting={FadeOut.duration(200)}
    >
      <View style={styles.labelContainer}>
        <ShimmeringText
          text={label}
          fontSize={Typography.size.sm}
          color={Colors.mono.ash}
          shimmerColor={Colors.mono.charcoal}
          duration={1600}
          fontWeight="medium"
        />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 32,
    paddingVertical: Spacing.xs,
  },
  labelContainer: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: 12,
    backgroundColor: Colors.mono.warmWhite,
    borderWidth: 1,
    borderColor: Colors.mono.sand,
  },
});
