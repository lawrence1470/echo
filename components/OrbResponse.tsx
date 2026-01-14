import React from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import OrbResponseLoader, { OrbStage } from './OrbResponseLoader';
import TypewriterText from './TypewriterText';
import { Spacing } from '@/constants/theme';

interface OrbResponseProps {
  /** Current processing stage */
  stage: OrbStage;
  /** Response text to display when complete */
  responseText?: string | null;
  /** Callback when typewriter animation completes */
  onResponseComplete?: () => void;
}

export default function OrbResponse({
  stage,
  responseText,
  onResponseComplete,
}: OrbResponseProps) {
  const isLoading = stage === 'transcribing' || stage === 'thinking';
  const showResponse = stage === 'complete' && responseText;

  console.log('🎭 OrbResponse render:', {
    stage,
    hasResponseText: !!responseText,
    responseTextPreview: responseText?.substring(0, 30),
    isLoading,
    showResponse: !!showResponse,
  });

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
          entering={FadeIn.duration(300)}
          exiting={FadeOut.duration(200)}
          style={styles.responseContainer}
        >
          <TypewriterText
            text={responseText}
            wordDelayMs={80}
            onComplete={onResponseComplete}
            style={styles.responseText}
          />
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
    minHeight: 60,
    paddingHorizontal: Spacing.lg,
  },
  responseContainer: {
    alignItems: 'center',
  },
  responseText: {
    textAlign: 'center',
  },
});
