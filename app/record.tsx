import { useState, useMemo, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Pressable, Alert, ActivityIndicator, TextInput, KeyboardAvoidingView, Platform, ScrollView, Keyboard } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  interpolate,
} from 'react-native-reanimated';
import { Brand, Typography, Spacing, BorderRadius, Colors } from '@/constants/theme';
import Orb from '@/components/Orb';
import RecordToggle from '@/components/RecordToggle';
import SaveSuccessAnimation from '@/components/SaveSuccessAnimation';
import ListeningBadge from '@/components/ListeningBadge';
import MicrophonePermissionPrompt from '@/components/MicrophonePermissionPrompt';
import { useAudioRecording } from '@/hooks/useAudioRecording';
import { useMicrophonePermission } from '@/hooks/useMicrophonePermission';
import { supabase } from '@/lib/supabase';

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL;

export default function RecordScreen() {
  const router = useRouter();
  const [selectedCategory, setSelectedCategory] = useState('My Thoughts');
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
  const scrollViewRef = useRef<ScrollView>(null);

  // Visual separator for combining segments
  const SEPARATOR = '\n───────────────\n';

  // Shared value for orb intensity (updated from audio level)
  const intensity = useSharedValue(0);

  // Audio recording hook (batch transcription via Whisper)
  const {
    isRecording,
    isTranscribing,
    durationMillis,
    audioLevel,
    startRecording,
    stopRecording,
    cancelRecording,
  } = useAudioRecording({
    onTranscriptionComplete: (text) => {
      console.log('📝 Transcription complete:', text.substring(0, 100));
      if (text.trim()) {
        const newSegments = [...segments, text.trim()];
        setSegments(newSegments);
        setEditableText(newSegments.join(SEPARATOR));
      }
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
      Alert.alert('Error', error.message || 'Recording failed');
    },
  });

  // Check if we have any content
  const hasContent = segments.length > 0 || editableText.trim().length > 0;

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
  // Using height animation instead of scale to affect actual layout
  const animatedOrbStyle = useAnimatedStyle(() => {
    const size = interpolate(transitionProgress.value, [0, 1], [250, 100]);
    const height = interpolate(transitionProgress.value, [0, 1], [280, 120]);

    return {
      height,
      transform: [{ scale: size / 250 }],
    };
  });

  // Animated style for text box (fade in)
  const animatedTextStyle = useAnimatedStyle(() => {
    const opacity = interpolate(transitionProgress.value, [0.3, 1], [0, 1]);

    return {
      opacity,
    };
  });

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

  // Handle record button press
  const handleRecordPress = async () => {
    console.log('🎤 handleRecordPress called, isRecording:', isRecording, 'isTranscribing:', isTranscribing);

    if (isRecording) {
      // Stop recording - this will trigger transcription
      await stopRecording();
    } else if (!isTranscribing) {
      // Start recording - dismiss keyboard first
      Keyboard.dismiss();
      try {
        await startRecording();
      } catch (error: any) {
        console.error('❌ Failed to start recording:', error);
        Alert.alert('Recording Error', error.message || 'Failed to start recording');
      }
    }
    // If transcribing, ignore the press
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

  // Determine status text for badge
  const getStatusText = () => {
    if (isTranscribing) return 'Transcribing...';
    if (isRecording) return 'Recording...';
    return '';
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        {/* Header */}
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.closeButton}>
            <Ionicons name="close" size={28} color={Brand.text} />
          </Pressable>
          <Text style={styles.title}>New Entry</Text>
          {hasContent ? (
            <Pressable onPress={saveEntry} disabled={isSaving || isRecording || isTranscribing} style={styles.saveButton}>
              {isSaving ? (
                <ActivityIndicator size="small" color={Brand.text} />
              ) : (
                <Text style={[styles.saveButtonText, (isRecording || isTranscribing) && styles.saveButtonTextDisabled]}>Save</Text>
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

        {/* Scrollable content area */}
        <ScrollView
          ref={scrollViewRef}
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          keyboardDismissMode="interactive"
        >
          {/* Animated Orb - always rendered, animates between states */}
          <Animated.View style={[styles.orbAnimatedContainer, animatedOrbStyle]} pointerEvents="none">
            <Orb intensity={intensity} size={250} isRecording={isRecording} />
          </Animated.View>

          {/* Listening badge - shown while recording or transcribing */}
          <ListeningBadge
            visible={isRecording || isTranscribing}
            subtitle={getStatusText()}
          />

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
                editable={!isRecording && !isTranscribing}
                onFocus={() => {
                  // Scroll to show textbox when keyboard opens
                  setTimeout(() => {
                    scrollViewRef.current?.scrollToEnd({ animated: true });
                  }, 300);
                }}
              />
              {/* Action buttons below text */}
              {!isRecording && !isTranscribing && (
                <View style={styles.actionButtons}>
                  <Pressable
                    style={({ pressed }) => [styles.actionButton, pressed && styles.actionButtonPressed]}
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
            </Animated.View>
          )}
        </ScrollView>

        {/* Record Toggle - only show when permission granted */}
        {isGranted && (
          <View style={styles.footer}>
            <RecordToggle
              isRecording={isRecording}
              duration={durationMillis}
              onToggle={handleRecordPress}
              disabled={isTranscribing}
            />
            {isTranscribing && (
              <View style={styles.transcribingIndicator}>
                <ActivityIndicator size="small" color={Brand.textMuted} />
                <Text style={styles.transcribingText}>Processing audio...</Text>
              </View>
            )}
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Brand.background,
    zIndex: 1000,
    elevation: 1000,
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
  saveButtonTextDisabled: {
    color: Brand.textMuted,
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
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.lg,
    alignItems: 'center',
  },
  orbAnimatedContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  textAreaWrapper: {
    width: '100%',
  },
  editableText: {
    minHeight: 100,
    maxHeight: 200,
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
  promptContainer: {
    alignItems: 'center',
    paddingVertical: Spacing.lg,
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
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: Spacing.md,
    marginTop: Spacing.md,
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
  clearButton: {},
  clearButtonText: {
    color: '#EF4444',
  },
  footer: {
    alignItems: 'center',
    paddingTop: Spacing.md,
    paddingBottom: Spacing['3xl'],
    zIndex: 10,
  },
  transcribingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    marginTop: Spacing.md,
  },
  transcribingText: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.sm,
    color: Brand.textMuted,
  },
});
