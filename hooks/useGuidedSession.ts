import { useState, useCallback, useRef, useEffect } from 'react';
import { Alert } from 'react-native';
import { GuidedPrompt, PromptQuestion, GuidedSessionResponse, GuidedSessionState } from '@/lib/prompts';

// Optional: expo-speech requires native module, gracefully degrade if not available
let Speech: typeof import('expo-speech') | null = null;
try {
  Speech = require('expo-speech');
} catch {
  console.warn('[useGuidedSession] expo-speech not available - rebuild dev client with: npx expo run:ios');
}
import { useAudioRecording } from './useAudioRecording';
import { supabase } from '@/lib/supabase';
import { Sentry } from '@/lib/sentry';

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL;

interface UseGuidedSessionOptions {
  promptId: string;
  onSessionComplete: (entryId: string) => void;
  onError: (error: Error) => void;
}

interface UseGuidedSessionReturn {
  state: GuidedSessionState;
  currentQuestion: PromptQuestion | null;
  isLastQuestion: boolean;
  progress: { current: number; total: number };

  // Actions
  startSession: () => Promise<void>;
  nextQuestion: () => Promise<void>;
  skipQuestion: () => void;
  finishSession: () => Promise<void>;
  cancelSession: () => void;

  // Recording
  isRecording: boolean;
  durationMillis: number;
  startRecording: () => Promise<void>;
  stopRecording: () => Promise<{ transcription: string }>;
}

export function useGuidedSession({
  promptId,
  onSessionComplete,
  onError,
}: UseGuidedSessionOptions): UseGuidedSessionReturn {
  const [state, setState] = useState<GuidedSessionState>({
    promptId,
    prompt: null,
    currentQuestionIndex: 0,
    responses: [],
    isRecording: false,
    isOrbSpeaking: false,
    sessionStartedAt: new Date(),
    status: 'loading',
  });

  const stateRef = useRef(state);
  stateRef.current = state;

  // Track all transcriptions for the session
  const transcriptionsRef = useRef<string[]>([]);

  // Audio recording hook
  const {
    isRecording,
    isTranscribing,
    durationMillis,
    startRecording: startAudioRecording,
    stopRecording: stopAudioRecording,
    cancelRecording,
  } = useAudioRecording({
    onTranscriptionComplete: (text) => {
      console.log('Guided session transcription:', text.substring(0, 50));
      if (text.trim()) {
        transcriptionsRef.current.push(text.trim());
      }
    },
    onError: (error) => {
      console.error('Guided session recording error:', error);
      onError(error);
    },
  });

  // Computed values
  const currentQuestion = state.prompt?.questions[state.currentQuestionIndex] || null;
  const isLastQuestion = state.prompt
    ? state.currentQuestionIndex >= state.prompt.questions.length - 1
    : false;
  const progress = {
    current: state.currentQuestionIndex + 1,
    total: state.prompt?.questions.length || 0,
  };

  // Load prompt on mount
  useEffect(() => {
    loadPrompt();
  }, [promptId]);

  const loadPrompt = async () => {
    try {
      setState((s) => ({ ...s, status: 'loading' }));

      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error('Not authenticated');
      }

      const { data: prompt, error } = await supabase
        .from('guided_prompts')
        .select('*')
        .eq('id', promptId)
        .single();

      if (error || !prompt) {
        throw new Error('Prompt not found');
      }

      setState((s) => ({
        ...s,
        prompt: prompt as GuidedPrompt,
        status: 'speaking',
      }));

      console.log('Loaded guided prompt:', prompt.title);
    } catch (error) {
      console.error('Error loading prompt:', error);
      Sentry.captureException(error, {
        tags: { feature: 'guided-session', action: 'load_prompt' },
        extra: { promptId },
      });
      onError(error instanceof Error ? error : new Error('Failed to load prompt'));
    }
  };

  // Text-to-Speech for questions
  const speakQuestion = useCallback(async (question: string): Promise<void> => {
    return new Promise((resolve, reject) => {
      setState((s) => ({ ...s, isOrbSpeaking: true, status: 'speaking' }));

      // If Speech is not available, skip TTS and resolve immediately
      if (!Speech) {
        setState((s) => ({ ...s, isOrbSpeaking: false, status: 'listening' }));
        resolve();
        return;
      }

      Speech.speak(question, {
        language: 'en-US',
        pitch: 1.0,
        rate: 0.9, // Slightly slower for clarity
        onDone: () => {
          setState((s) => ({ ...s, isOrbSpeaking: false, status: 'listening' }));
          resolve();
        },
        onError: (err) => {
          console.error('TTS error:', err);
          setState((s) => ({ ...s, isOrbSpeaking: false, status: 'listening' }));
          // Don't reject - continue even if TTS fails
          resolve();
        },
        onStopped: () => {
          setState((s) => ({ ...s, isOrbSpeaking: false }));
          resolve();
        },
      });
    });
  }, []);

  // Start the guided session
  const startSession = useCallback(async () => {
    const { prompt, currentQuestionIndex } = stateRef.current;
    if (!prompt) return;

    const question = prompt.questions[currentQuestionIndex];
    if (!question) return;

    try {
      // Speak the first question
      await speakQuestion(question.question);

      // Wait a brief moment then start recording
      setTimeout(async () => {
        try {
          await startAudioRecording();
          setState((s) => ({ ...s, isRecording: true }));
        } catch (error) {
          console.error('Failed to start recording:', error);
          onError(error instanceof Error ? error : new Error('Failed to start recording'));
        }
      }, 500);
    } catch (error) {
      console.error('Failed to start session:', error);
      onError(error instanceof Error ? error : new Error('Failed to start session'));
    }
  }, [speakQuestion, startAudioRecording, onError]);

  // Start recording for current question
  const startRecording = useCallback(async () => {
    await startAudioRecording();
    setState((s) => ({ ...s, isRecording: true }));
  }, [startAudioRecording]);

  // Stop recording and process
  const stopRecording = useCallback(async () => {
    setState((s) => ({ ...s, isRecording: false, status: 'processing' }));

    const result = await stopAudioRecording({
      generateFollowUp: false,
    });

    // Save response
    const response: GuidedSessionResponse = {
      questionIndex: stateRef.current.currentQuestionIndex,
      audioUri: '', // We don't store audio for guided sessions
      transcription: result.transcription,
      duration: durationMillis,
    };

    setState((s) => ({
      ...s,
      responses: [...s.responses, response],
    }));

    return { transcription: result.transcription };
  }, [stopAudioRecording, durationMillis]);

  // Move to next question
  const nextQuestion = useCallback(async () => {
    const { prompt, currentQuestionIndex, isRecording } = stateRef.current;
    if (!prompt) return;

    // Stop recording if still active
    if (isRecording) {
      await stopRecording();
    }

    const nextIndex = currentQuestionIndex + 1;

    // Check if session is complete
    if (nextIndex >= prompt.questions.length) {
      await finishSession();
      return;
    }

    // Move to next question
    setState((s) => ({
      ...s,
      currentQuestionIndex: nextIndex,
      status: 'speaking',
    }));

    // Speak next question
    const nextQuestionData = prompt.questions[nextIndex];
    if (nextQuestionData) {
      await speakQuestion(nextQuestionData.question);

      // Auto-start recording after question
      setTimeout(async () => {
        try {
          await startAudioRecording();
          setState((s) => ({ ...s, isRecording: true }));
        } catch (error) {
          console.error('Failed to start recording for next question:', error);
        }
      }, 500);
    }
  }, [speakQuestion, stopRecording, startAudioRecording]);

  // Skip current question
  const skipQuestion = useCallback(() => {
    // Cancel any ongoing recording
    if (isRecording) {
      cancelRecording();
    }

    nextQuestion();
  }, [isRecording, cancelRecording, nextQuestion]);

  // Finish the session and save entry
  const finishSession = useCallback(async () => {
    const { prompt, responses } = stateRef.current;
    if (!prompt) return;

    setState((s) => ({ ...s, status: 'processing' }));

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error('Not authenticated');
      }

      // Combine all transcriptions
      const allTranscriptions = transcriptionsRef.current.join('\n\n');

      if (!allTranscriptions.trim()) {
        Alert.alert(
          'No Content',
          'You haven\'t recorded anything yet. Would you like to continue?',
          [
            { text: 'Continue', onPress: () => setState((s) => ({ ...s, status: 'listening' })) },
            { text: 'Exit', onPress: () => cancelSession() },
          ]
        );
        return;
      }

      // Process the entry (get title, sentiment)
      const processResponse = await fetch(`${SUPABASE_URL}/functions/v1/process-entry`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ transcription: allTranscriptions }),
      });

      const processData = await processResponse.json();
      const title = processData.title || prompt.title;
      const sentiment = processData.sentiment || { score: 0, label: 'neutral', emotions: [] };

      // Save the entry
      const { data: entry, error: insertError } = await supabase
        .from('diary_entries')
        .insert({
          user_id: session.user.id,
          transcription: allTranscriptions,
          title,
          sentiment_score: sentiment.score,
          sentiment_label: sentiment.label,
          sentiment_emotions: sentiment.emotions,
          sentiment_analysis_method: 'grok',
          sentiment_analyzed_at: new Date().toISOString(),
          prompt_id: prompt.id,
          is_guided: true,
        })
        .select('id')
        .single();

      if (insertError || !entry) {
        throw new Error('Failed to save entry');
      }

      // Mark prompt as completed
      await supabase.from('completed_prompts').insert({
        user_id: session.user.id,
        prompt_id: prompt.id,
        entry_id: entry.id,
      });

      // Regenerate insight in background
      fetch(`${SUPABASE_URL}/functions/v1/generate-insight`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          'Content-Type': 'application/json',
        },
      }).catch(console.warn);

      setState((s) => ({ ...s, status: 'complete' }));
      console.log('Guided session complete, entry saved:', entry.id);

      onSessionComplete(entry.id);
    } catch (error) {
      console.error('Error finishing guided session:', error);
      Sentry.captureException(error, {
        tags: { feature: 'guided-session', action: 'finish_session' },
        extra: { promptId: prompt?.id, responseCount: responses.length },
      });
      onError(error instanceof Error ? error : new Error('Failed to save entry'));
    }
  }, [onSessionComplete, onError]);

  // Cancel the session
  const cancelSession = useCallback(() => {
    // Stop any ongoing speech
    Speech?.stop();

    // Cancel recording
    if (isRecording) {
      cancelRecording();
    }

    // Clear transcriptions
    transcriptionsRef.current = [];
  }, [isRecording, cancelRecording]);

  return {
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
  };
}
