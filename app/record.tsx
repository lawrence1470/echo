import { useState, useMemo, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Pressable, Alert, ActivityIndicator, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  makeMutable,
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withDelay,
  interpolate,
} from 'react-native-reanimated';
import { Brand, Typography, Spacing, BorderRadius, Colors } from '@/constants/theme';
import Orb from '@/components/Orb';
import RecordToggle from '@/components/RecordToggle';
import SaveSuccessAnimation from '@/components/SaveSuccessAnimation';
import ListeningBadge from '@/components/ListeningBadge';
import MicrophonePermissionPrompt from '@/components/MicrophonePermissionPrompt';
import { useAudioMeter } from '@/hooks/useAudioMeter';
import { useMicrophonePermission } from '@/hooks/useMicrophonePermission';
import { supabase } from '@/lib/supabase';

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL;

export default function RecordScreen() {
  const router = useRouter();
  const [selectedCategory, setSelectedCategory] = useState('My Thoughts');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [savedStreak, setSavedStreak] = useState(0);

  // Microphone permission state
  const {
    status: permissionStatus,
    isGranted,
    isChecking,
    requestPermission,
    openSettings,
  } = useMicrophonePermission();

  // Track segments for multi-recording support
  const [segments, setSegments] = useState<string[]>([]);
  const [editableText, setEditableText] = useState('');

  // Chunked recording state (live transcript during recording)
  const [liveTranscript, setLiveTranscript] = useState('');

  // Visual separator for combining segments
  const SEPARATOR = '\n───────────────\n';

  // Check if we have any content (including live transcript during recording)
  const hasContent = segments.length > 0 || editableText.trim().length > 0 || liveTranscript.trim().length > 0;

  // Animation values for transition
  const transitionProgress = useSharedValue(0); // 0 = large orb, 1 = small orb + text
  const hadContentRef = useRef(false);

  // Trigger animation when transitioning from no-content to has-content
  useEffect(() => {
    if (hasContent && !hadContentRef.current) {
      // First transcription just arrived - animate!
      transitionProgress.value = withSpring(1, {
        damping: 20,
        stiffness: 300, // Snappy spring
      });
    } else if (!hasContent && hadContentRef.current) {
      // Content cleared - reset (instant)
      transitionProgress.value = 0;
    }
    hadContentRef.current = hasContent;
  }, [hasContent]);

  // Animated style for the orb container (handles size + position)
  const animatedOrbStyle = useAnimatedStyle(() => {
    const size = interpolate(transitionProgress.value, [0, 1], [250, 120]);
    const translateY = interpolate(transitionProgress.value, [0, 1], [0, -60]);

    return {
      transform: [{ translateY }, { scale: size / 250 }],
    };
  });

  // Animated style for text box (fade in)
  const animatedTextStyle = useAnimatedStyle(() => {
    const opacity = interpolate(transitionProgress.value, [0.3, 1], [0, 1]);

    return {
      opacity,
    };
  });

  // Shared value for audio intensity
  const intensity = useMemo(() => makeMutable(0), []);

  // Audio metering hook (for orb visualization + file recording)
  const { isRecording, durationMillis, startRecording, stopRecording } = useAudioMeter(intensity);

  // Chunked recording state
  const [isChunkedRecording, setIsChunkedRecording] = useState(false);
  const chunkIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isRecordingRef = useRef(false);
  const CHUNK_DURATION = 2500; // 2.5 seconds per chunk

  // Upload audio and get transcription from edge function (transcribe only, don't save)
  const uploadAndTranscribe = async (audioUri: string, durationMs: number) => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) throw new Error('Not authenticated');

    console.log('📁 Preparing file from:', audioUri);

    const formData = new FormData();
    formData.append('audio', {
      uri: audioUri,
      type: 'audio/mp4',
      name: 'recording.m4a',
    } as any);
    formData.append('duration_ms', durationMs.toString());
    formData.append('category', selectedCategory);
    formData.append('transcribe_only', 'true'); // Don't save to DB yet

    console.log('📤 Sending to edge function...');
    const result = await fetch(`${SUPABASE_URL}/functions/v1/transcribe-audio`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${session.access_token}`,
      },
      body: formData,
    });

    const data = await result.json();
    console.log('📥 Edge function response:', data);
    if (!result.ok) {
      throw new Error(data.error || 'Transcription failed');
    }

    return data.transcription as string;
  };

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
      return 1;
    }
  };

  // Process entry: generate title and analyze sentiment in one call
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
      };
    } catch (error) {
      console.log('⚠️ Process entry failed, using fallback:', error);
      return {
        title: 'Untitled Entry',
        sentiment: { score: 0, label: 'neutral', emotions: [] },
      };
    }
  };

  // Save the final entry to database
  const saveEntry = async () => {
    const textToSave = editableText.trim();
    if (!textToSave) {
      Alert.alert('Nothing to save', 'Please record or type something first.');
      return;
    }

    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      Alert.alert('Error', 'Not authenticated');
      return;
    }

    setIsSaving(true);
    try {
      // Get title and sentiment in one API call
      const { title, sentiment } = await processEntry(textToSave, session.access_token);
      console.log('📝 Generated title:', title);
      console.log('📊 Sentiment:', sentiment);

      // Save entry with title and sentiment data
      const { error } = await supabase.from('diary_entries').insert({
        user_id: session.user.id,
        transcription: textToSave,
        category: selectedCategory,
        title,
        sentiment_score: sentiment?.score ?? null,
        sentiment_label: sentiment?.label ?? null,
        sentiment_emotions: sentiment?.emotions ?? null,
        sentiment_analysis_method: 'openai',
        sentiment_analyzed_at: new Date().toISOString(),
      });

      if (error) throw error;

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
        .catch(err => console.log('⚠️ Insight generation failed:', err));

      // Show success animation
      setIsSaving(false);
      setShowSuccess(true);
    } catch (error: any) {
      console.log('❌ Save error:', error);
      Alert.alert('Error', error.message || 'Failed to save entry');
      setIsSaving(false);
    }
  };

  // Discard the last segment only
  const discardLastSegment = () => {
    if (segments.length === 0) return;

    const newSegments = segments.slice(0, -1);
    setSegments(newSegments);
    setEditableText(newSegments.join(SEPARATOR));
  };

  // Clear everything and start fresh
  const clearAll = () => {
    setSegments([]);
    setEditableText('');
  };

  // Process a single chunk: stop recording, transcribe, restart
  const processChunk = async () => {
    if (!isRecordingRef.current) return;

    try {
      console.log('📦 Processing chunk...');
      const uri = await stopRecording();

      if (uri && isRecordingRef.current) {
        // Transcribe in background while starting next chunk
        uploadAndTranscribe(uri, CHUNK_DURATION)
          .then((transcription) => {
            if (transcription && transcription.trim()) {
              console.log('✅ Chunk transcribed:', transcription.substring(0, 50) + '...');
              setLiveTranscript(prev => {
                const newText = prev + (prev ? ' ' : '') + transcription.trim();
                // Also update editable text
                const baseText = segments.length > 0 ? segments.join(SEPARATOR) + SEPARATOR : '';
                setEditableText(baseText + newText);
                return newText;
              });
            }
          })
          .catch((error) => {
            console.log('⚠️ Chunk transcription error:', error);
          });

        // Start next chunk if still recording
        if (isRecordingRef.current) {
          await startRecording();
        }
      }
    } catch (error) {
      console.log('⚠️ Chunk processing error:', error);
      // Try to continue recording
      if (isRecordingRef.current) {
        try {
          await startRecording();
        } catch (e) {
          console.log('❌ Failed to restart recording:', e);
        }
      }
    }
  };

  // Start chunked recording
  const startChunkedRecording = async () => {
    try {
      console.log('🎙️ Starting chunked recording...');
      isRecordingRef.current = true;
      setIsChunkedRecording(true);
      setLiveTranscript('');

      await startRecording();
      console.log('✅ Recording started');

      // Set up interval to process chunks
      chunkIntervalRef.current = setInterval(processChunk, CHUNK_DURATION);
    } catch (error: any) {
      console.log('❌ Start recording error:', error);
      isRecordingRef.current = false;
      setIsChunkedRecording(false);
      Alert.alert('Recording Error', error.message || 'Failed to start recording');
    }
  };

  // Stop chunked recording
  const stopChunkedRecording = async () => {
    console.log('🛑 Stopping chunked recording...');
    isRecordingRef.current = false;
    setIsChunkedRecording(false);

    // Clear the chunk interval
    if (chunkIntervalRef.current) {
      clearInterval(chunkIntervalRef.current);
      chunkIntervalRef.current = null;
    }

    // Stop and process final chunk
    const uri = await stopRecording();

    if (uri) {
      setIsProcessing(true);
      try {
        const transcription = await uploadAndTranscribe(uri, durationMillis);
        console.log('✅ Final chunk transcribed');

        // Combine all transcriptions into a segment
        const finalTranscript = liveTranscript + (liveTranscript && transcription ? ' ' : '') + (transcription || '');

        if (finalTranscript.trim()) {
          const newSegments = [...segments, finalTranscript.trim()];
          setSegments(newSegments);
          setEditableText(newSegments.join(SEPARATOR));
        }

        setLiveTranscript('');
      } catch (error: any) {
        console.log('⚠️ Final chunk error:', error);
        // Still save what we have
        if (liveTranscript.trim()) {
          const newSegments = [...segments, liveTranscript.trim()];
          setSegments(newSegments);
          setEditableText(newSegments.join(SEPARATOR));
        }
        setLiveTranscript('');
      } finally {
        setIsProcessing(false);
      }
    }
  };

  const handleRecordPress = async () => {
    console.log('🎤 handleRecordPress called, isRecording:', isRecording);

    if (isRecording || isChunkedRecording) {
      await stopChunkedRecording();
    } else {
      await startChunkedRecording();
    }
  };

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
      <View style={styles.keyboardView}>
        {/* Header */}
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.closeButton}>
            <Ionicons name="close" size={28} color={Brand.text} />
          </Pressable>
          <Text style={styles.title}>New Entry</Text>
          {hasContent ? (
            <Pressable onPress={saveEntry} disabled={isSaving} style={styles.saveButton}>
              {isSaving ? (
                <ActivityIndicator size="small" color={Brand.text} />
              ) : (
                <Text style={styles.saveButtonText}>Save</Text>
              )}
            </Pressable>
          ) : (
            <View style={styles.placeholder} />
          )}
        </View>

        {/* Category Selector */}
        <View style={styles.categoryContainer}>
          <Pressable
            style={({ pressed }) => [
              styles.categoryChip,
              pressed && styles.categoryChipPressed,
            ]}
          >
            <Ionicons name="journal-outline" size={18} color={Brand.text} />
            <Text style={styles.categoryText}>{selectedCategory}</Text>
            <Ionicons name="chevron-down" size={16} color={Brand.textMuted} />
          </Pressable>
        </View>

        {/* Content area */}
        <View style={styles.content} pointerEvents="box-none">
          {/* Animated Orb - always rendered, animates between states */}
          <Animated.View style={[styles.orbAnimatedContainer, animatedOrbStyle]} pointerEvents="none">
            <Orb intensity={intensity} size={250} isRecording={isRecording} />
          </Animated.View>

          {/* Listening badge - shown while recording */}
          <ListeningBadge
            visible={isRecording || isChunkedRecording}
            subtitle={liveTranscript ? 'Transcribing...' : undefined}
          />

          {/* Processing indicator - shown during transcription */}
          {isProcessing && (
            <View style={styles.processingContainer}>
              <ActivityIndicator size="large" color={Brand.text} />
              <Text style={styles.processingText}>Transcribing...</Text>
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
          {isGranted && !hasContent && !isRecording && !isProcessing && (
            <>
              <Text style={styles.prompt}>What's on your mind?</Text>
              <Text style={styles.subtitle}>Tap the button below to start recording</Text>
            </>
          )}

          {/* Text area - fades in when content exists */}
          {hasContent && (
            <Animated.View style={[styles.textAreaWrapper, animatedTextStyle]}>
              <TextInput
                style={styles.editableText}
                value={editableText}
                onChangeText={setEditableText}
                multiline
                placeholder="Your transcription will appear here..."
                placeholderTextColor={Brand.textMuted}
                textAlignVertical="top"
                scrollEnabled={true}
              />
            </Animated.View>
          )}
        </View>

        {/* Action buttons when we have content */}
        {hasContent && !isRecording && !isProcessing && (
          <View style={styles.actionButtons}>
            <Pressable
              style={({ pressed }) => [styles.actionButton, styles.discardButton, pressed && styles.actionButtonPressed]}
              onPress={discardLastSegment}
              disabled={segments.length === 0}
            >
              <Ionicons name="arrow-undo" size={18} color={segments.length > 0 ? Brand.text : Brand.textMuted} />
              <Text style={[styles.actionButtonText, segments.length === 0 && styles.actionButtonTextDisabled]}>Undo</Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [styles.actionButton, styles.clearButton, pressed && styles.actionButtonPressed]}
              onPress={() => {
                Alert.alert('Clear All?', 'This will remove all your text.', [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Clear', style: 'destructive', onPress: clearAll }
                ]);
              }}
            >
              <Ionicons name="trash-outline" size={18} color="#EF4444" />
              <Text style={[styles.actionButtonText, styles.clearButtonText]}>Clear</Text>
            </Pressable>
          </View>
        )}

        {/* Record Toggle - only show when permission granted */}
        {isGranted && (
          <View style={styles.footer}>
            <RecordToggle
              isRecording={isRecording}
              duration={durationMillis}
              onToggle={handleRecordPress}
              disabled={isProcessing}
            />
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
  keyboardView: {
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
  title: {
    fontFamily: Typography.family.semibold,
    fontSize: Typography.size.lg,
    color: Brand.text,
  },
  placeholder: {
    width: 44,
  },
  saveButton: {
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.md,
  },
  saveButtonText: {
    fontFamily: Typography.family.semibold,
    fontSize: Typography.size.base,
    color: Brand.text,
  },
  categoryContainer: {
    alignItems: 'center',
    paddingVertical: Spacing.md,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    backgroundColor: Brand.card,
    borderWidth: 1,
    borderColor: Brand.border,
    borderRadius: BorderRadius.full,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  categoryChipPressed: {
    backgroundColor: Colors.gray[100],
  },
  categoryText: {
    fontFamily: Typography.family.medium,
    fontSize: Typography.size.sm,
    color: Brand.text,
  },
  content: {
    flex: 1,
    paddingHorizontal: Spacing.lg,
    alignItems: 'center',
  },
  orbAnimatedContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.xl,
    marginBottom: Spacing.md,
  },
  textAreaWrapper: {
    flex: 1,
    maxHeight: 320,
    width: '100%',
  },
  editableText: {
    flex: 1,
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.base,
    color: Brand.text,
    lineHeight: 24,
    padding: Spacing.md,
    backgroundColor: Brand.card,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Brand.border,
  },
  processingTextSmall: {
    fontFamily: Typography.family.medium,
    fontSize: Typography.size.sm,
    color: Brand.textMuted,
  },
  prompt: {
    fontFamily: Typography.family.bold,
    fontSize: Typography.size['2xl'],
    color: Brand.text,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.base,
    color: Brand.textMuted,
    marginTop: Spacing.sm,
    textAlign: 'center',
  },
  processingContainer: {
    alignItems: 'center',
    gap: Spacing.md,
    marginVertical: Spacing.lg,
  },
  processingText: {
    fontFamily: Typography.family.medium,
    fontSize: Typography.size.lg,
    color: Brand.textMuted,
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.md,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.full,
    backgroundColor: Brand.card,
    borderWidth: 1,
    borderColor: Brand.border,
  },
  actionButtonPressed: {
    backgroundColor: Colors.gray[100],
  },
  actionButtonText: {
    fontFamily: Typography.family.medium,
    fontSize: Typography.size.sm,
    color: Brand.text,
  },
  actionButtonTextDisabled: {
    color: Brand.textMuted,
  },
  discardButton: {},
  clearButton: {},
  clearButtonText: {
    color: '#EF4444',
  },
  footer: {
    alignItems: 'center',
    paddingBottom: Spacing['3xl'],
  },
});
