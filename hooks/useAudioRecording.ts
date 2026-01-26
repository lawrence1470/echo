import { useState, useRef, useCallback, useEffect } from 'react';
import { Platform } from 'react-native';
import {
  useAudioRecorder,
  AudioModule,
  RecordingPresets,
  setAudioModeAsync,
  useAudioRecorderState,
} from 'expo-audio';
import { supabase } from '@/lib/supabase';
import { Sentry } from '@/lib/sentry';

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL;

// Audio processing constants for voice isolation
const NOISE_FLOOR_DB = -45; // dB level below which we consider background noise
const VOICE_THRESHOLD_DB = -35; // dB level above which we're confident it's voice
const SMOOTHING_FACTOR = 0.3; // Lower = smoother, higher = more responsive
const MIN_LEVEL = 0; // Minimum output level
const MAX_LEVEL = 1; // Maximum output level

// Recording options with metering enabled
const RECORDING_OPTIONS_WITH_METERING = {
  ...RecordingPresets.HIGH_QUALITY,
  isMeteringEnabled: true,
};

// React Native FormData file type
interface FormDataFile {
  uri: string;
  type: string;
  name: string;
}

type RecordingState = 'idle' | 'recording' | 'transcribing' | 'thinking';

interface AudioRecordingConfig {
  onTranscriptionComplete?: (text: string) => void;
  onFollowUpReceived?: (question: string) => void;
  onStageChange?: (stage: RecordingState) => void;
  onError?: (error: Error) => void;
  onAudioLevel?: (level: number) => void;
}

interface StopRecordingOptions {
  /** Whether to generate a follow-up question */
  generateFollowUp?: boolean;
  /** Current session progress (0-1) */
  sessionProgress?: number;
  /** Previous transcriptions for context */
  previousTranscriptions?: string[];
}

interface AudioRecordingResult {
  state: RecordingState;
  isRecording: boolean;
  isTranscribing: boolean;
  isThinking: boolean;
  durationMillis: number;
  audioLevel: number;
  startRecording: () => Promise<void>;
  stopRecording: (options?: StopRecordingOptions) => Promise<{ transcription: string | null; followUp: string | null }>;
  cancelRecording: () => Promise<void>;
}

export function useAudioRecording(config: AudioRecordingConfig = {}): AudioRecordingResult {
  const [state, setState] = useState<RecordingState>('idle');
  const [durationMillis, setDurationMillis] = useState(0);
  const audioLevelRef = useRef(0); // Use ref instead of state to avoid re-renders

  const audioRecorder = useAudioRecorder(RECORDING_OPTIONS_WITH_METERING);

  // Helper to update state and notify callback
  const updateState = useCallback((newState: RecordingState) => {
    setState(newState);
    configRef.current.onStageChange?.(newState);
  }, []);
  // Poll recorder state every 50ms for responsive audio visualization
  const recorderState = useAudioRecorderState(audioRecorder, 50);

  const durationIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const configRef = useRef(config);
  const smoothedLevelRef = useRef(0); // For smoothing audio levels

  // Keep config ref updated
  useEffect(() => {
    configRef.current = config;
  }, [config]);

  // Process metering data reactively when recording
  useEffect(() => {
    if (state !== 'recording') {
      return;
    }

    const metering = recorderState.metering;

    if (metering !== undefined && metering !== null) {
      // metering is in dB (negative values, typically -160 to 0)
      const dbLevel = metering;

      // Apply noise gate - ignore levels below noise floor
      let normalizedLevel = 0;

      if (dbLevel > NOISE_FLOOR_DB) {
        // Map from noise floor to 0dB range into 0-1 range
        // With extra boost for levels above voice threshold
        if (dbLevel > VOICE_THRESHOLD_DB) {
          // Strong voice signal - map to upper range (0.4 - 1.0)
          const voiceRange = 0 - VOICE_THRESHOLD_DB; // e.g., 35dB range
          const voiceLevel = (dbLevel - VOICE_THRESHOLD_DB) / voiceRange;
          normalizedLevel = 0.4 + (voiceLevel * 0.6);
        } else {
          // Weak signal above noise floor - map to lower range (0 - 0.4)
          const quietRange = VOICE_THRESHOLD_DB - NOISE_FLOOR_DB; // e.g., 10dB range
          const quietLevel = (dbLevel - NOISE_FLOOR_DB) / quietRange;
          normalizedLevel = quietLevel * 0.4;
        }
      }

      // Clamp to valid range
      normalizedLevel = Math.max(MIN_LEVEL, Math.min(MAX_LEVEL, normalizedLevel));

      // Apply smoothing for more natural response
      smoothedLevelRef.current =
        smoothedLevelRef.current * (1 - SMOOTHING_FACTOR) +
        normalizedLevel * SMOOTHING_FACTOR;

      const finalLevel = smoothedLevelRef.current;
      audioLevelRef.current = finalLevel; // Update ref instead of state
      configRef.current.onAudioLevel?.(finalLevel);
    }
  }, [state, recorderState.metering]);

  // Configure audio mode for recording
  const configureAudio = useCallback(async () => {
    const status = await AudioModule.requestRecordingPermissionsAsync();
    if (!status.granted) {
      throw new Error('Permission to access microphone was denied');
    }

    await setAudioModeAsync({
      allowsRecording: true,
      playsInSilentMode: true,
      interruptionMode: 'duckOthers',
      interruptionModeAndroid: 'duckOthers',
    });
  }, []);

  // Start recording
  const startRecording = useCallback(async () => {
    try {
      console.log('[AudioRecording] Starting recording...');

      // Configure audio
      await configureAudio();

      // Prepare and start recording
      await audioRecorder.prepareToRecordAsync();
      audioRecorder.record();

      updateState('recording');
      setDurationMillis(0);

      // Start duration timer
      durationIntervalRef.current = setInterval(() => {
        setDurationMillis(prev => prev + 100);
      }, 100);

      // Reset smoothed level (metering is handled by useEffect)
      smoothedLevelRef.current = 0;

      console.log('[AudioRecording] Recording started');
    } catch (error) {
      console.error('[AudioRecording] Failed to start:', error);
      Sentry.captureException(error, {
        tags: { feature: 'audio_recording', action: 'start' },
        extra: { state },
      });
      configRef.current.onError?.(error as Error);
      throw error;
    }
  }, [configureAudio, audioRecorder]);

  // Stop recording and transcribe (optionally generate follow-up)
  const stopRecording = useCallback(async (
    options: StopRecordingOptions = {}
  ): Promise<{ transcription: string | null; followUp: string | null }> => {
    const { generateFollowUp = false, sessionProgress = 0, previousTranscriptions = [] } = options;

    try {
      console.log('[AudioRecording] Stopping recording...');

      // Clear duration timer
      if (durationIntervalRef.current) {
        clearInterval(durationIntervalRef.current);
        durationIntervalRef.current = null;
      }

      audioLevelRef.current = 0;
      smoothedLevelRef.current = 0;

      // Stop the recording
      await audioRecorder.stop();

      // Get the recording URI from recorder state
      const uri = recorderState.url;

      console.log('[AudioRecording] Recording saved to:', uri);

      if (!uri) {
        updateState('idle');
        return { transcription: null, followUp: null };
      }

      // Update state to transcribing
      updateState('transcribing');

      // Get auth session
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error('Not authenticated');
      }

      // Create form data with the audio file
      const formData = new FormData();
      const audioFile: FormDataFile = {
        uri: Platform.OS === 'ios' ? uri.replace('file://', '') : uri,
        type: 'audio/m4a',
        name: 'recording.m4a',
      };
      formData.append('audio', audioFile as unknown as Blob);
      formData.append('transcribe_only', 'true');

      console.log('[AudioRecording] Uploading to transcription service...');
      Sentry.addBreadcrumb({
        category: 'audio',
        message: 'Uploading audio for transcription',
        level: 'info',
        data: { durationMillis },
      });

      // REQUEST 1: Transcribe audio
      const transcribeResponse = await fetch(`${SUPABASE_URL}/functions/v1/transcribe-audio`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
        body: formData,
      });

      const transcribeData = await transcribeResponse.json();
      console.log('[AudioRecording] Transcription response:', transcribeData);

      if (!transcribeData.success) {
        throw new Error(transcribeData.error || 'Transcription failed');
      }

      const transcription = transcribeData.transcription || '';
      console.log('[AudioRecording] Transcription:', transcription.substring(0, 100));

      // Notify transcription complete
      configRef.current.onTranscriptionComplete?.(transcription);

      // REQUEST 2: Generate follow-up question (if requested and transcription is substantial)
      let followUp: string | null = null;

      if (generateFollowUp && transcription.trim().length >= 10 && sessionProgress < 1) {
        console.log('[AudioRecording] Generating follow-up question...');
        updateState('thinking');

        Sentry.addBreadcrumb({
          category: 'audio',
          message: 'Generating follow-up question',
          level: 'info',
          data: { sessionProgress, transcriptionLength: transcription.length },
        });

        try {
          const followUpResponse = await fetch(`${SUPABASE_URL}/functions/v1/generate-followup`, {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${session.access_token}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              transcription,
              previousTranscriptions,
              sessionProgress,
            }),
          });

          const followUpData = await followUpResponse.json();
          console.log('[AudioRecording] Follow-up response:', followUpData);

          if (followUpData.success && followUpData.followUpQuestion) {
            followUp = followUpData.followUpQuestion;
            configRef.current.onFollowUpReceived?.(followUpData.followUpQuestion);
          }
        } catch (followUpError) {
          // Log but don't fail the whole operation if follow-up fails
          console.warn('[AudioRecording] Follow-up generation failed:', followUpError);
          Sentry.captureException(followUpError, {
            tags: { feature: 'audio_recording', action: 'generate_followup' },
            level: 'warning',
          });
        }
      }

      updateState('idle');
      return { transcription, followUp };
    } catch (error) {
      console.error('[AudioRecording] Error:', error);
      Sentry.captureException(error, {
        tags: { feature: 'audio_recording', action: 'stop_transcribe' },
        extra: { durationMillis },
      });
      updateState('idle');
      configRef.current.onError?.(error as Error);
      return { transcription: null, followUp: null };
    }
  }, [audioRecorder, durationMillis, updateState]);

  // Cancel recording without transcribing
  const cancelRecording = useCallback(async () => {
    try {
      console.log('[AudioRecording] Cancelling recording...');

      // Clear timers
      if (durationIntervalRef.current) {
        clearInterval(durationIntervalRef.current);
        durationIntervalRef.current = null;
      }

      audioLevelRef.current = 0;
      setDurationMillis(0);
      smoothedLevelRef.current = 0;

      // Stop recording without processing
      if (recorderState.isRecording) {
        await audioRecorder.stop();
      }

      updateState('idle');
    } catch (error) {
      console.error('[AudioRecording] Cancel error:', error);
      Sentry.captureException(error, {
        tags: { feature: 'audio_recording', action: 'cancel' },
        level: 'warning',
      });
      updateState('idle');
    }
  }, [audioRecorder, recorderState.isRecording, updateState]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (durationIntervalRef.current) {
        clearInterval(durationIntervalRef.current);
      }
    };
  }, []);

  return {
    state,
    isRecording: state === 'recording',
    isTranscribing: state === 'transcribing',
    isThinking: state === 'thinking',
    durationMillis,
    audioLevel: audioLevelRef.current, // Return ref value (for compatibility)
    startRecording,
    stopRecording,
    cancelRecording,
  };
}
