import React from 'react';
import { StyleSheet } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import ShimmeringText from './ShimmeringText';
import { Colors, Typography } from '@/constants/theme';

export type OrbStage = 'idle' | 'transcribing' | 'thinking' | 'complete';

interface OrbResponseLoaderProps {
  /** Current processing stage */
  stage: OrbStage;
}

const STAGE_LABELS: Record<OrbStage, string> = {
  idle: '',
  transcribing: 'Transcribing...',
  thinking: 'Orb is thinking...',
  complete: '',
};

/**
 * OrbResponseLoader - Shows loading states with shimmering text effect.
 * Displays "Transcribing..." or "Orb is thinking..." with animated shimmer.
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
      entering={FadeIn.duration(200)}
      exiting={FadeOut.duration(150)}
    >
      <ShimmeringText
        text={label}
        fontSize={Typography.size.base}
        color={Colors.gray[500]}
        shimmerColor="#FFFFFF"
        duration={1200}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 40,
  },
});
