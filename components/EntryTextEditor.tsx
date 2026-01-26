import React, { useEffect, useRef } from 'react';
import {
  View,
  TextInput,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
} from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { Brand, Typography, Spacing, Colors } from '@/constants/theme';

interface EntryTextEditorProps {
  /** Current transcription text */
  value: string;
  /** Callback when text changes */
  onChangeText: (text: string) => void;
  /** Whether input should be editable (disabled during recording) */
  editable?: boolean;
  /** Placeholder text */
  placeholder?: string;
  /** Whether currently recording (for visual indicator) */
  isRecording?: boolean;
  /** Current recording duration in ms */
  durationMillis?: number;
}

const formatDuration = (ms: number) => {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
};

export function EntryTextEditor({
  value,
  onChangeText,
  editable = true,
  placeholder = "Your thoughts will appear here as you speak...",
  isRecording = false,
  durationMillis = 0,
}: EntryTextEditorProps) {
  const inputRef = useRef<TextInput>(null);
  const scrollViewRef = useRef<ScrollView>(null);

  // Auto-scroll to bottom when new content is added during recording
  useEffect(() => {
    if (isRecording && value) {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }
  }, [value, isRecording]);

  return (
    <Animated.View
      entering={FadeIn.duration(200)}
      exiting={FadeOut.duration(150)}
      style={styles.container}
    >
      {/* Recording indicator */}
      {isRecording && (
        <View style={styles.recordingIndicator}>
          <View style={styles.recordingDot} />
          <Text style={styles.recordingText}>Recording {formatDuration(durationMillis)}</Text>
        </View>
      )}

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardAvoid}
        keyboardVerticalOffset={140}
      >
        <ScrollView
          ref={scrollViewRef}
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={true}
        >
          <TextInput
            ref={inputRef}
            style={styles.textInput}
            value={value}
            onChangeText={onChangeText}
            placeholder={placeholder}
            placeholderTextColor={Colors.gray[400]}
            multiline
            editable={editable && !isRecording}
            textAlignVertical="top"
            scrollEnabled={false}
            autoCorrect={true}
            autoCapitalize="sentences"
          />
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Word count */}
      {value.trim().length > 0 && (
        <View style={styles.wordCountContainer}>
          <Text style={styles.wordCount}>
            {value.split(/\s+/).filter(Boolean).length} words
          </Text>
        </View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
  },
  recordingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.sm,
    gap: Spacing.xs,
  },
  recordingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.error,
  },
  recordingText: {
    fontFamily: Typography.family.medium,
    fontSize: Typography.size.sm,
    color: Colors.error,
  },
  keyboardAvoid: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xl,
  },
  textInput: {
    flex: 1,
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.lg,
    color: Brand.text,
    lineHeight: 28,
    minHeight: 200,
  },
  wordCountContainer: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.sm,
  },
  wordCount: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.sm,
    color: Brand.textMuted,
    textAlign: 'right',
  },
});
