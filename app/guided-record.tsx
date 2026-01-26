import { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, Pressable, Alert, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSharedValue, withSpring } from 'react-native-reanimated';
import Animated, { FadeIn, FadeInDown, FadeOut, LinearTransition } from 'react-native-reanimated';
import { Brand, Typography, Spacing, BorderRadius, Colors } from '@/constants/theme';
import Orb from '@/components/Orb';
import OrbResponse from '@/components/OrbResponse';
import { OrbStage } from '@/components/OrbResponseLoader';
import {
  SpeechInput,
  SpeechInputRecordButton,
  SpeechInputCancelButton,
  SpeechInputPreview,
} from '@/components/SpeechInput';
import SaveSuccessAnimation from '@/components/SaveSuccessAnimation';
import MicrophonePermissionPrompt from '@/components/MicrophonePermissionPrompt';
import { useMicrophonePermission } from '@/hooks/useMicrophonePermission';
import { useGuidedSession } from '@/hooks/useGuidedSession';
import { Sentry } from '@/lib/sentry';

export default function GuidedRecordScreen() {
  const router = useRouter();
  const { promptId } = useLocalSearchParams<{ promptId: string }>();

  const [showSuccess, setShowSuccess] = useState(false);
  const [savedEntryId, setSavedEntryId] = useState<string | null>(null);
  const [orbStage, setOrbStage] = useState<OrbStage>('idle');

  // Microphone permission state
  const {
    status: permissionStatus,
    isGranted,
    isChecking,
    requestPermission,
    openSettings,
  } = useMicrophonePermission();

  // Shared value for orb intensity
  const intensity = useSharedValue(0);

  // Guided session hook
  const {
    state,
    currentQuestion,
    isLastQuestion,
    progress,
    startSession,
    nextQuestion,
    skipQuestion,
    finishSession,
    cancelSession,
    isRecording,
    durationMillis,
    startRecording,
    stopRecording,
  } = useGuidedSession({
    promptId: promptId || '',
    onSessionComplete: (entryId) => {
      console.log('Guided session complete, entry:', entryId);
      setSavedEntryId(entryId);
      setShowSuccess(true);
    },
    onError: (error) => {
      console.error('Guided session error:', error);
      Sentry.captureException(error, {
        tags: { screen: 'guided-record', feature: 'guided-session' },
      });
      Alert.alert('Error', error.message || 'Something went wrong');
    },
  });

  // Update orb stage based on session status
  useEffect(() => {
    switch (state.status) {
      case 'speaking':
        setOrbStage('thinking'); // Show "thinking" animation while Orb speaks
        break;
      case 'listening':
        setOrbStage('idle');
        break;
      case 'processing':
        setOrbStage('transcribing');
        break;
      case 'complete':
        setOrbStage('complete');
        break;
      default:
        setOrbStage('idle');
    }
  }, [state.status]);

  // Start the session when prompt loads and permission is granted
  useEffect(() => {
    if (state.prompt && isGranted && state.status === 'speaking' && !state.isOrbSpeaking) {
      // Prompt loaded, ready to start
      startSession();
    }
  }, [state.prompt, isGranted, state.status, state.isOrbSpeaking, startSession]);

  // Handle manual recording toggle
  const handleRecordPress = useCallback(async () => {
    if (isRecording) {
      // Stop recording and move to next question
      intensity.value = withSpring(0, { damping: 20, stiffness: 150 });
      await stopRecording();

      // If it's the last question, finish; otherwise go to next
      if (isLastQuestion) {
        await finishSession();
      } else {
        await nextQuestion();
      }
    } else {
      // Start recording
      intensity.value = withSpring(0.3, { damping: 20, stiffness: 150 });
      await startRecording();
    }
  }, [isRecording, stopRecording, startRecording, nextQuestion, finishSession, isLastQuestion, intensity]);

  // Handle skip question
  const handleSkip = useCallback(() => {
    intensity.value = withSpring(0, { damping: 20, stiffness: 150 });
    if (isLastQuestion) {
      finishSession();
    } else {
      skipQuestion();
    }
  }, [skipQuestion, finishSession, isLastQuestion, intensity]);

  // Handle cancel/exit
  const handleClose = useCallback(() => {
    cancelSession();
    router.back();
  }, [cancelSession, router]);

  // Show success animation
  if (showSuccess) {
    return (
      <SaveSuccessAnimation
        onComplete={() => router.replace('/(tabs)')}
        delay={1500}
        streak={0}
      />
    );
  }

  // Loading state
  if (state.status === 'loading') {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Brand.text} />
          <Text style={styles.loadingText}>Loading prompt...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.mainContent}>
        {/* Header */}
        <View style={styles.header}>
          <Pressable onPress={handleClose} style={styles.closeButton}>
            <Ionicons name="close" size={28} color={Brand.text} />
          </Pressable>

          {/* Progress indicator */}
          <Animated.View
            entering={FadeIn}
            style={styles.progressContainer}
          >
            <Text style={styles.progressText}>
              {progress.current} of {progress.total}
            </Text>
            <View style={styles.progressBar}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${(progress.current / progress.total) * 100}%` }
                ]}
              />
            </View>
          </Animated.View>

          {/* Skip button */}
          <Pressable onPress={handleSkip} style={styles.skipButton}>
            <Text style={styles.skipText}>
              {isLastQuestion ? 'Finish' : 'Skip'}
            </Text>
          </Pressable>
        </View>

        {/* Main content area */}
        <View style={styles.contentArea}>
          {/* Orb - always visible */}
          <View style={styles.orbContainer} pointerEvents="none">
            <Orb
              intensity={intensity}
              size={220}
              isRecording={isRecording}
            />
          </View>

          {/* Current question display */}
          {currentQuestion && (
            <Animated.View
              entering={FadeInDown.duration(400).springify()}
              layout={LinearTransition.springify()}
              style={styles.questionContainer}
            >
              <Text style={styles.questionText}>
                {currentQuestion.question}
              </Text>
            </Animated.View>
          )}

          {/* Status indicator */}
          {state.isOrbSpeaking && (
            <Animated.View
              entering={FadeIn}
              exiting={FadeOut}
              style={styles.statusContainer}
            >
              <View style={styles.speakingIndicator}>
                <View style={[styles.speakingDot, styles.speakingDot1]} />
                <View style={[styles.speakingDot, styles.speakingDot2]} />
                <View style={[styles.speakingDot, styles.speakingDot3]} />
              </View>
              <Text style={styles.statusText}>Orb is speaking...</Text>
            </Animated.View>
          )}

          {/* Orb Response for processing states */}
          {isGranted && !state.isOrbSpeaking && (
            <OrbResponse
              stage={orbStage}
              responseText={null}
              onResponseComplete={() => {}}
            />
          )}

          {/* Recording duration */}
          {isRecording && (
            <Animated.View
              entering={FadeIn}
              style={styles.durationContainer}
            >
              <View style={styles.recordingDot} />
              <Text style={styles.durationText}>
                {formatDuration(durationMillis)}
              </Text>
            </Animated.View>
          )}

          {/* Microphone permission prompt */}
          {!isGranted && !isChecking && (
            <MicrophonePermissionPrompt
              status={permissionStatus === 'denied' ? 'denied' : 'undetermined'}
              onRequestPermission={requestPermission}
              onOpenSettings={openSettings}
            />
          )}

          {/* Prompt for user to respond */}
          {isGranted && state.status === 'listening' && !isRecording && !state.isOrbSpeaking && (
            <Animated.View
              entering={FadeIn.delay(300)}
              style={styles.promptContainer}
            >
              <Text style={styles.prompt}>Your turn to respond</Text>
              <Text style={styles.subtitle}>Tap the button below to start recording</Text>
            </Animated.View>
          )}
        </View>

        {/* Speech Input - only show when permission granted and not speaking */}
        {isGranted && !state.isOrbSpeaking && state.status !== 'processing' && (
          <View style={styles.footer}>
            <SpeechInput
              isRecording={isRecording}
              isTranscribing={state.status === 'processing'}
              durationMillis={durationMillis}
              onStart={handleRecordPress}
              onStop={handleRecordPress}
              onCancel={() => {
                intensity.value = withSpring(0, { damping: 20, stiffness: 150 });
              }}
            >
              <SpeechInputPreview />
              <View style={styles.buttonRow}>
                <SpeechInputCancelButton />
                <SpeechInputRecordButton />
              </View>
            </SpeechInput>
          </View>
        )}

        {/* Show processing indicator when finishing */}
        {state.status === 'processing' && (
          <View style={styles.footer}>
            <View style={styles.processingContainer}>
              <ActivityIndicator size="small" color={Brand.text} />
              <Text style={styles.processingText}>Saving your entry...</Text>
            </View>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

// Helper to format duration
function formatDuration(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Brand.background,
  },
  mainContent: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
  },
  loadingText: {
    fontFamily: Typography.family.medium,
    fontSize: Typography.size.base,
    color: Brand.textSecondary,
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },
  closeButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressContainer: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
  },
  progressText: {
    fontFamily: Typography.mono.regular,
    fontSize: Typography.size.sm,
    color: Colors.gray[500],
    marginBottom: Spacing.xs,
  },
  progressBar: {
    width: 120,
    height: 3,
    backgroundColor: Colors.gray[200],
    borderRadius: BorderRadius.full,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.gray[600],
    borderRadius: BorderRadius.full,
  },
  skipButton: {
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.md,
  },
  skipText: {
    fontFamily: Typography.family.medium,
    fontSize: Typography.size.base,
    color: Brand.textMuted,
  },

  // Content area
  contentArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.lg,
  },
  orbContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.lg,
  },

  // Question display
  questionContainer: {
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  questionText: {
    fontFamily: Typography.header.semibold,
    fontSize: Typography.size.xl,
    color: Brand.text,
    textAlign: 'center',
    lineHeight: Typography.size.xl * Typography.leading.relaxed,
  },

  // Status indicators
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginTop: Spacing.md,
  },
  speakingIndicator: {
    flexDirection: 'row',
    gap: 4,
  },
  speakingDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.gray[500],
  },
  speakingDot1: {
    opacity: 0.4,
  },
  speakingDot2: {
    opacity: 0.6,
  },
  speakingDot3: {
    opacity: 0.8,
  },
  statusText: {
    fontFamily: Typography.family.medium,
    fontSize: Typography.size.sm,
    color: Colors.gray[500],
  },

  // Recording duration
  durationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    marginTop: Spacing.md,
  },
  recordingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.error,
  },
  durationText: {
    fontFamily: Typography.mono.regular,
    fontSize: Typography.size.lg,
    color: Brand.text,
  },

  // Prompt
  promptContainer: {
    alignItems: 'center',
    paddingVertical: Spacing.lg,
  },
  prompt: {
    fontFamily: Typography.header.bold,
    fontSize: Typography.size.lg,
    color: Brand.text,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.sm,
    color: Brand.textMuted,
    marginTop: Spacing.xs,
    textAlign: 'center',
  },

  // Footer
  footer: {
    alignItems: 'center',
    paddingTop: Spacing.md,
    paddingBottom: Spacing['3xl'],
    zIndex: 10,
  },
  buttonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.lg,
  },
  processingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.lg,
  },
  processingText: {
    fontFamily: Typography.family.medium,
    fontSize: Typography.size.base,
    color: Brand.textSecondary,
  },
});
