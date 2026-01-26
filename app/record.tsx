import { useState, useRef, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, Pressable, Alert, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSharedValue, withSpring } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { Brand, Typography, Spacing, BorderRadius, Colors } from '@/constants/theme';
import Orb from '@/components/Orb';
import OrbResponse from '@/components/OrbResponse';
import LiveWaveform from '@/components/LiveWaveform';
import { OrbStage } from '@/components/OrbResponseLoader';
import { EntryTextEditor } from '@/components/EntryTextEditor';
import {
  SpeechInput,
  SpeechInputRecordButton,
  SpeechInputCancelButton,
  SpeechInputPreview,
} from '@/components/SpeechInput';
import {
  ScrubBar,
  ScrubBarTrack,
  ScrubBarProgress,
  ScrubBarTimeLabel,
} from '@/components/ScrubBar';
import SaveSuccessAnimation from '@/components/SaveSuccessAnimation';
import MicrophonePermissionPrompt from '@/components/MicrophonePermissionPrompt';
import { TakeawayValidator, Takeaway } from '@/components/TakeawayValidator';
import { useAudioRecording } from '@/hooks/useAudioRecording';
import { useMicrophonePermission } from '@/hooks/useMicrophonePermission';
import { useUserGoal } from '@/hooks/useUserGoal';
import { useConversationalSession } from '@/hooks/useConversationalSession';
import { supabase } from '@/lib/supabase';
import { Sentry } from '@/lib/sentry';

type ViewMode = 'orb' | 'text';

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL;

export default function RecordScreen() {
  const router = useRouter();
  const [selectedCategory] = useState('My Thoughts');
  const [isSaving, setIsSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [savedStreak, setSavedStreak] = useState(0);

  // Takeaway validation state
  const [showValidator, setShowValidator] = useState(false);
  const [takeaways, setTakeaways] = useState<Takeaway[]>([]);
  const [pendingEntryId, setPendingEntryId] = useState<string | null>(null);

  // Microphone permission state
  const {
    status: permissionStatus,
    isGranted,
    isChecking,
    requestPermission,
    openSettings,
  } = useMicrophonePermission();

  // User's journaling goal for session duration target
  const { goal } = useUserGoal();
  const targetDurationMs = (goal?.minutesPerSession ?? 5) * 60 * 1000;

  // Track accumulated session time across multiple recordings
  const [accumulatedTime, setAccumulatedTime] = useState(0);
  const recordingStartTimeRef = useRef<number | null>(null);

  // Track transcription text
  const [transcription, setTranscription] = useState('');

  // View mode toggle (orb view vs text editor view)
  const [viewMode, setViewMode] = useState<ViewMode>('orb');

  // Conversational session state for follow-up questions
  const conversationalSession = useConversationalSession();
  const [orbStage, setOrbStage] = useState<OrbStage>('idle');
  const [orbResponse, setOrbResponse] = useState<string | null>(null);
  const [responseAnimated, setResponseAnimated] = useState(false);

  // Shared value for orb intensity (updated from audio level)
  const intensity = useSharedValue(0);

  // Audio recording hook (batch transcription via Whisper)
  const {
    isRecording,
    isTranscribing,
    isThinking,
    durationMillis,
    startRecording,
    stopRecording,
    cancelRecording,
  } = useAudioRecording({
    onTranscriptionComplete: (text) => {
      console.log('📝 Transcription complete:', text.substring(0, 100));
      if (text.trim()) {
        // Append new transcription with separator if we already have content
        setTranscription(prev => prev ? `${prev}\n\n${text.trim()}` : text.trim());
        // Add to conversational session for context
        conversationalSession.addTranscription(text.trim());
      }
    },
    onFollowUpReceived: (question) => {
      console.log('🗣️ Follow-up question:', question);
      setOrbResponse(question);
      conversationalSession.setFollowUp(question);
    },
    onStageChange: (stage) => {
      console.log('🔄 Stage change:', stage);
      // Map recording state to OrbStage
      // Note: 'idle' is handled in handleStopRecording to avoid stale closure
      if (stage === 'transcribing') {
        setOrbStage('transcribing');
      } else if (stage === 'thinking') {
        setOrbStage('thinking');
      }
      // Don't set 'idle' here - handleStopRecording handles final state
    },
    onAudioLevel: (level) => {
      // Use spring for smooth, natural movement that handles rapid updates well
      intensity.value = withSpring(level, {
        damping: 20,
        stiffness: 150,
        mass: 0.5,
      });
    },
    onError: (error) => {
      console.error('❌ Recording/Transcription error:', error);
      Sentry.captureException(error, {
        tags: { screen: 'record', feature: 'recording' },
      });
      setOrbStage('idle');
      Alert.alert('Error', error.message || 'Recording failed');
    },
  });

  // Track when recording starts/stops to accumulate time
  useEffect(() => {
    if (isRecording) {
      // Recording started - save start time
      recordingStartTimeRef.current = Date.now();
    } else if (recordingStartTimeRef.current !== null) {
      // Recording stopped - add duration to accumulated time
      const recordingDuration = Date.now() - recordingStartTimeRef.current;
      setAccumulatedTime(prev => prev + recordingDuration);
      recordingStartTimeRef.current = null;
    }
  }, [isRecording]);

  // Calculate total session time (accumulated + current recording)
  const totalSessionTime = accumulatedTime + (isRecording ? durationMillis : 0);

  // Check if we have any content
  const hasContent = transcription.trim().length > 0;

  // Calculate session progress (0-1) for follow-up generation
  const sessionProgress = Math.min(totalSessionTime / targetDurationMs, 1);

  // Handle stop recording with follow-up generation
  const handleStopRecording = useCallback(async () => {
    // Clear previous orb response before new recording cycle
    setOrbResponse(null);

    // Generate follow-up if user hasn't reached their goal yet
    const shouldGenerateFollowUp = sessionProgress < 1;
    console.log('🎤 Stopping recording, generateFollowUp:', shouldGenerateFollowUp);

    const result = await stopRecording({
      generateFollowUp: shouldGenerateFollowUp,
      sessionProgress,
      previousTranscriptions: conversationalSession.getRecentTranscriptions(3),
    });

    console.log('📥 Stop recording result:', {
      hasTranscription: !!result.transcription,
      hasFollowUp: !!result.followUp,
      followUpPreview: result.followUp?.substring(0, 50),
    });

    // Set final stage and response based on result
    // Using result directly instead of relying only on callback
    if (result.followUp) {
      setResponseAnimated(false); // Reset animation flag for new response
      setOrbResponse(result.followUp);
      setOrbStage('complete');
      console.log('✅ Set orbStage to complete with response');
    } else if (result.transcription && result.transcription.trim().length < 10 && shouldGenerateFollowUp) {
      // Transcription too short for follow-up - show friendly prompt
      setResponseAnimated(false); // Reset animation flag for new response
      setOrbResponse("Tell me more—I'd love to dig deeper with you.");
      setOrbStage('complete');
      console.log('💬 Transcription too short, showing prompt to say more');
    } else {
      setOrbStage('idle');
      console.log('⚪ Set orbStage to idle (no follow-up)');
    }

    return result;
  }, [stopRecording, sessionProgress, conversationalSession]);

  // Handle orb response animation complete
  const handleResponseComplete = useCallback(() => {
    console.log('✨ Orb response animation complete');
    setResponseAnimated(true);
    // Keep the response visible until next recording starts
  }, []);

  // Calculate streak from diary entries
  const calculateStreak = async (userId: string): Promise<number> => {
    try {
      const { data: entries } = await supabase
        .from('diary_entries')
        .select('created_at')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (!entries || entries.length === 0) return 1; // First entry = streak of 1

      // Get unique dates with entries
      const datesWithEntries = new Set<string>();
      entries.forEach((entry) => {
        if (!entry.created_at) return;
        const date = new Date(entry.created_at);
        const dateId = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
        datesWithEntries.add(dateId);
      });

      // Count consecutive days backwards from today
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      let streak = 0;
      let currentDate = new Date(today);

      while (true) {
        const dateId = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(currentDate.getDate()).padStart(2, '0')}`;
        if (datesWithEntries.has(dateId)) {
          streak++;
          currentDate.setDate(currentDate.getDate() - 1);
        } else {
          break;
        }
      }

      return streak;
    } catch (error) {
      console.log('⚠️ Streak calculation failed:', error);
      Sentry.captureException(error, {
        tags: { feature: 'streak', action: 'calculate' },
        level: 'warning',
      });
      return 1;
    }
  };

  // Process entry: generate title, analyze sentiment, and extract takeaways
  const processEntry = async (text: string, accessToken: string) => {
    try {
      const response = await fetch(`${SUPABASE_URL}/functions/v1/process-entry`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ transcription: text }),
      });

      const data = await response.json();
      console.log('📊 Process entry result:', data);
      return {
        title: data.title || 'Untitled Entry',
        sentiment: data.sentiment || { score: 0, label: 'neutral', emotions: [] },
        takeaways: data.takeaways || [],
      };
    } catch (error) {
      console.log('⚠️ Process entry failed, using fallback:', error);
      Sentry.captureException(error, {
        tags: { feature: 'entry', action: 'process' },
        level: 'warning',
        extra: { textLength: text.length },
      });
      return {
        title: 'Untitled Entry',
        sentiment: { score: 0, label: 'neutral', emotions: [] },
        takeaways: [],
      };
    }
  };

  // Save the final entry to database
  const saveEntry = async () => {
    const textToSave = transcription.trim();
    if (!textToSave) {
      Alert.alert('Nothing to save', 'Please record something first.');
      return;
    }

    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      Alert.alert('Error', 'Not authenticated');
      return;
    }

    setIsSaving(true);
    try {
      // Get title, sentiment, and takeaways in one API call
      const { title, sentiment, takeaways: extractedTakeaways } = await processEntry(textToSave, session.access_token);
      console.log('📝 Generated title:', title);
      console.log('📊 Sentiment:', sentiment);
      console.log('📋 Takeaways:', extractedTakeaways.length);

      // Save entry with title and sentiment data
      const { data: insertedEntry, error } = await supabase.from('diary_entries').insert({
        user_id: session.user.id,
        transcription: textToSave,
        category: selectedCategory,
        title,
        sentiment_score: sentiment?.score ?? null,
        sentiment_label: sentiment?.label ?? null,
        sentiment_emotions: sentiment?.emotions ?? null,
        sentiment_analysis_method: 'grok',
        sentiment_analyzed_at: new Date().toISOString(),
      }).select('id').single();

      if (error) throw error;

      console.log('✅ Entry saved with ID:', insertedEntry.id);

      // Generate embedding for semantic search in background (don't await)
      fetch(`${SUPABASE_URL}/functions/v1/generate-embedding`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text: textToSave,
          entryId: insertedEntry.id,
        }),
      }).then(res => res.json())
        .then(data => console.log('🔍 Embedding generated:', data.success))
        .catch(err => {
          console.log('⚠️ Embedding generation failed:', err);
          Sentry.captureException(err, {
            tags: { feature: 'search', action: 'generate_embedding' },
            level: 'warning',
          });
        });

      // Calculate streak after saving
      const streak = await calculateStreak(session.user.id);
      console.log('🔥 Current streak:', streak);
      setSavedStreak(streak);

      // Regenerate weekly insight in background (don't await)
      fetch(`${SUPABASE_URL}/functions/v1/generate-insight`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          'Content-Type': 'application/json',
        },
      }).then(res => res.json())
        .then(data => console.log('💡 Insight updated:', data.insight?.substring(0, 50)))
        .catch(err => {
          console.log('⚠️ Insight generation failed:', err);
          Sentry.captureException(err, {
            tags: { feature: 'insight', action: 'generate' },
            level: 'warning',
          });
        });

      setIsSaving(false);

      // If we have takeaways, show the validator for user confirmation
      if (extractedTakeaways.length > 0) {
        setTakeaways(extractedTakeaways);
        setPendingEntryId(insertedEntry.id);
        setShowValidator(true);
      } else {
        // No takeaways to validate, show success directly
        setShowSuccess(true);
      }
    } catch (error: any) {
      console.log('❌ Save error:', error);
      Sentry.captureException(error, {
        tags: { screen: 'record', action: 'save_entry' },
        extra: { transcriptionLength: textToSave.length, category: selectedCategory },
      });
      Alert.alert('Error', error.message || 'Failed to save entry');
      setIsSaving(false);
    }
  };

  // Save validated takeaways to Mem0 and commitments table
  const saveValidatedTakeaways = async () => {
    if (!pendingEntryId) return;

    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      Alert.alert('Error', 'Not authenticated');
      return;
    }

    setIsSaving(true);
    try {
      const response = await fetch(`${SUPABASE_URL}/functions/v1/save-validated-takeaways`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          entry_id: pendingEntryId,
          takeaways,
        }),
      });

      const result = await response.json();
      console.log('💾 Save validated takeaways result:', result);

      if (!result.success) {
        throw new Error(result.error || 'Failed to save takeaways');
      }

      console.log(`✅ Saved ${result.memories_saved} memories, ${result.commitments_saved} commitments`);

      // Clear validator state and show success
      setShowValidator(false);
      setTakeaways([]);
      setPendingEntryId(null);
      setIsSaving(false);
      setShowSuccess(true);
    } catch (error: any) {
      console.log('❌ Save takeaways error:', error);
      Sentry.captureException(error, {
        tags: { screen: 'record', action: 'save_takeaways' },
        extra: { entryId: pendingEntryId, takeawayCount: takeaways.length },
      });
      Alert.alert('Error', error.message || 'Failed to save takeaways');
      setIsSaving(false);
    }
  };

  // Show takeaway validator screen
  if (showValidator) {
    return (
      <SafeAreaView style={styles.container}>
        <TakeawayValidator
          takeaways={takeaways}
          onTakeawaysChange={setTakeaways}
          onSave={saveValidatedTakeaways}
          isSaving={isSaving}
        />
      </SafeAreaView>
    );
  }

  // Show success animation fullscreen
  if (showSuccess) {
    return (
      <SaveSuccessAnimation
        onComplete={() => router.back()}
        delay={1500}
        streak={savedStreak}
      />
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.mainContent}>
        {/* Header */}
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.closeButton}>
            <Ionicons name="close" size={28} color={Brand.text} />
          </Pressable>

          {/* Category chip in header */}
          <Pressable
            style={({ pressed }) => [
              styles.categoryChip,
              pressed && styles.categoryChipPressed,
            ]}
          >
            <Ionicons name="journal-outline" size={16} color={Brand.text} />
            <Text style={styles.categoryText}>{selectedCategory}</Text>
            <Ionicons name="chevron-down" size={14} color={Brand.textMuted} />
          </Pressable>

          {/* Right side: View toggle + Save */}
          <View style={styles.headerActions}>
            {/* View toggle button - always visible */}
            <Pressable
              onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setViewMode(viewMode === 'orb' ? 'text' : 'orb');
                }}
              style={[
                styles.viewToggleButton,
                (isRecording || isTranscribing) && styles.viewToggleButtonDisabled,
              ]}
              disabled={isRecording || isTranscribing}
            >
              <Ionicons
                name={viewMode === 'orb' ? 'document-text-outline' : 'radio-button-on-outline'}
                size={22}
                color={(isRecording || isTranscribing) ? Brand.textMuted : Brand.text}
              />
            </Pressable>

            {hasContent ? (
              <Pressable
                onPress={saveEntry}
                disabled={isSaving || isRecording || isTranscribing}
                style={[styles.saveButton, (isRecording || isTranscribing) && styles.saveButtonDisabled]}
              >
                {isSaving ? (
                  <ActivityIndicator size="small" color={Brand.buttonPrimaryText} />
                ) : (
                  <Text style={[styles.saveButtonText, (isRecording || isTranscribing) && styles.saveButtonTextDisabled]}>Save</Text>
                )}
              </Pressable>
            ) : (
              <View style={styles.placeholder} />
            )}
          </View>
        </View>

        {/* Main content area */}
        <View style={styles.contentArea}>
          {viewMode === 'orb' ? (
            <>
              {/* Orb - always visible, interactive for drag/pull */}
              <View style={styles.orbContainer} pointerEvents="box-none">
                <Orb intensity={intensity} size={320} isRecording={isRecording} orbStage={orbStage} />
              </View>

              {/* Live Waveform - audio visualization below orb */}
              <LiveWaveform
                intensity={intensity}
                active={isRecording}
                processing={isTranscribing || isThinking}
                height={24}
                barColor={Colors.gray[500]}
                style={styles.waveform}
              />

              {/* Orb Response - shows transcribing/thinking states and follow-up questions */}
              {isGranted && (
                <OrbResponse
                  stage={orbStage}
                  responseText={orbResponse}
                  onResponseComplete={handleResponseComplete}
                  skipAnimation={responseAnimated}
                />
              )}

              {/* ScrubBar - shows session progress toward goal */}
              {isGranted && (
                <View style={styles.scrubBarContainer}>
                  <ScrubBar duration={targetDurationMs} value={totalSessionTime}>
                    <ScrubBarTrack>
                      <ScrubBarProgress />
                    </ScrubBarTrack>
                    <View style={styles.scrubBarLabels}>
                      <ScrubBarTimeLabel type="current" />
                      <ScrubBarTimeLabel type="duration" />
                    </View>
                  </ScrubBar>
                </View>
              )}

              {/* Microphone permission prompt - shown when permission not granted */}
              {!isGranted && !isChecking && (
                <MicrophonePermissionPrompt
                  status={permissionStatus === 'denied' ? 'denied' : 'undetermined'}
                  onRequestPermission={requestPermission}
                  onOpenSettings={openSettings}
                />
              )}

              {/* Prompt text - only when no content and not recording and permission granted */}
              {isGranted && !hasContent && !isRecording && !isTranscribing && (
                <View style={styles.promptContainer}>
                  <Text style={styles.prompt}>What's on your mind?</Text>
                  <Text style={styles.subtitle}>Tap the button below to start recording</Text>
                </View>
              )}
            </>
          ) : (
            /* Text Editor View */
            <EntryTextEditor
              value={transcription}
              onChangeText={setTranscription}
              editable={!isRecording && !isTranscribing}
              placeholder="Start speaking to add your thoughts, or type here..."
              isRecording={isRecording}
              durationMillis={durationMillis}
            />
          )}
        </View>

        {/* Speech Input - only show when permission granted */}
        {isGranted && (
          <View style={styles.footer}>
            <SpeechInput
              isRecording={isRecording}
              isTranscribing={isTranscribing || isThinking}
              durationMillis={durationMillis}
              onStart={startRecording}
              onStop={handleStopRecording}
              onCancel={cancelRecording}
            >
              <SpeechInputPreview />
              <View style={styles.buttonRow}>
                <SpeechInputCancelButton />
                <SpeechInputRecordButton />
              </View>
            </SpeechInput>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Brand.background,
  },
  mainContent: {
    flex: 1,
  },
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
  placeholder: {
    width: 44,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  viewToggleButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewToggleButtonDisabled: {
    opacity: 0.4,
  },
  saveButton: {
    backgroundColor: Brand.buttonPrimary,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.full,
  },
  saveButtonDisabled: {
    backgroundColor: Colors.gray[300],
  },
  saveButtonText: {
    fontFamily: Typography.family.semibold,
    fontSize: Typography.size.sm,
    color: Brand.buttonPrimaryText,
  },
  saveButtonTextDisabled: {
    color: Colors.gray[500],
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Brand.card,
    borderWidth: 1,
    borderColor: Brand.border,
    borderRadius: BorderRadius.full,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 6,
  },
  categoryChipPressed: {
    backgroundColor: Colors.gray[100],
  },
  categoryText: {
    fontFamily: Typography.family.medium,
    fontSize: Typography.size.sm,
    color: Brand.text,
  },
  contentArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.lg,
  },
  orbContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.xs,
  },
  waveform: {
    marginTop: -Spacing.xl,
    width: 100,
    alignSelf: 'center',
  },
  scrubBarContainer: {
    width: '100%',
    paddingHorizontal: Spacing.xl,
    marginTop: Spacing.xl,
    marginBottom: Spacing.lg,
  },
  scrubBarLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: Spacing.xs,
  },
  promptContainer: {
    alignItems: 'center',
    paddingVertical: Spacing.lg,
  },
  prompt: {
    fontFamily: Typography.header.bold,
    fontSize: Typography.size['2xl'],
    color: Colors.gray[900], // anti-flash-white for emphasis
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.base,
    color: Brand.textMuted,
    marginTop: Spacing.sm,
    textAlign: 'center',
  },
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
});
