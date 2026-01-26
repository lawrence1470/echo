import React, { useEffect, useRef } from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import OrbResponseLoader, { OrbStage } from './OrbResponseLoader';
import TypewriterText from './TypewriterText';
import { Spacing, Colors, BorderRadius } from '@/constants/theme';

interface OrbResponseProps {
  /** Current processing stage */
  stage: OrbStage;
  /** Response text to display when complete */
  responseText?: string | null;
  /** Callback when typewriter animation completes */
  onResponseComplete?: () => void;
  /** Skip typewriter animation (for when returning to view after animation already ran) */
  skipAnimation?: boolean;
}

export default function OrbResponse({
  stage,
  responseText,
  onResponseComplete,
  skipAnimation = false,
}: OrbResponseProps) {
  const isLoading = stage === 'transcribing' || stage === 'thinking';
  const showResponse = stage === 'complete' && responseText;
  const prevStageRef = useRef<OrbStage>(stage);

  // Haptic feedback for stage transitions
  useEffect(() => {
    const prevStage = prevStageRef.current;

    // Subtle buzz when thinking starts
    if (stage === 'thinking' && prevStage !== 'thinking') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }

    // Gentle tap when response appears
    if (stage === 'complete' && prevStage !== 'complete' && responseText) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }

    prevStageRef.current = stage;
  }, [stage, responseText]);

  // Don't render anything if idle and no response
  if (stage === 'idle' && !responseText) {
    return null;
  }

  return (
    <View style={styles.container}>
      {/* Loading states */}
      {isLoading && <OrbResponseLoader stage={stage} />}

      {/* Response with typewriter effect */}
      {showResponse && (
        <Animated.View
          entering={FadeIn.duration(400)}
          exiting={FadeOut.duration(250)}
          style={styles.responseContainer}
        >
          <View style={styles.responseCard}>
            <TypewriterText
              text={responseText}
              wordDelayMs={50}
              onComplete={onResponseComplete}
              style={styles.responseText}
              skipAnimation={skipAnimation}
            />
          </View>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    paddingHorizontal: Spacing.lg,
  },
  responseContainer: {
    alignItems: 'center',
    width: '100%',
  },
  responseCard: {
    backgroundColor: Colors.mono.warmWhite,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.mono.sand,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    maxWidth: 320,
  },
  responseText: {
    textAlign: 'center',
  },
});
