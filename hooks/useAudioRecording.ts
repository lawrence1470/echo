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

type RecordingState = 'idle' | 'recording' | 'transcribing';

interface AudioRecordingConfig {
  onTranscriptionComplete?: (text: string) => void;
  onError?: (error: Error) => void;
  onAudioLevel?: (level: number) => void;
}

interface AudioRecordingResult {
  state: RecordingState;
  isRecording: boolean;
  isTranscribing: boolean;
  durationMillis: number;
  audioLevel: number;
  startRecording: () => Promise<void>;
  stopRecording: () => Promise<string | null>;
  cancelRecording: () => Promise<void>;
}

export function useAudioRecording(config: AudioRecordingConfig = {}): AudioRecordingResult {
  const [state, setState] = useState<RecordingState>('idle');
  const [durationMillis, setDurationMillis] = useState(0);
  const [audioLevel, setAudioLevel] = useState(0);

  const audioRecorder = useAudioRecorder(RECORDING_OPTIONS_WITH_METERING);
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
    console.log('[AudioRecording] Metering value:', metering);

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
      setAudioLevel(finalLevel);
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

      setState('recording');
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

  // Stop recording and transcribe
  const stopRecording = useCallback(async (): Promise<string | null> => {
    try {
      console.log('[AudioRecording] Stopping recording...');

      // Clear duration timer
      if (durationIntervalRef.current) {
        clearInterval(durationIntervalRef.current);
        durationIntervalRef.current = null;
      }

      setAudioLevel(0);
      smoothedLevelRef.current = 0;

      // Stop the recording
      await audioRecorder.stop();

      // Get the recording URI from recorder state
      const uri = recorderState.url;

      console.log('[AudioRecording] Recording saved to:', uri);

      if (!uri) {
        setState('idle');
        return null;
      }

      // Update state to transcribing
      setState('transcribing');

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

      // Send to edge function for transcription
      const response = await fetch(`${SUPABASE_URL}/functions/v1/transcribe-audio`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
        body: formData,
      });

      const data = await response.json();
      console.log('[AudioRecording] Transcription response:', data);

      if (!data.success) {
        throw new Error(data.error || 'Transcription failed');
      }

      const transcription = data.transcription || '';
      console.log('[AudioRecording] Transcription:', transcription.substring(0, 100));

      setState('idle');
      configRef.current.onTranscriptionComplete?.(transcription);
      return transcription;
    } catch (error) {
      console.error('[AudioRecording] Error:', error);
      Sentry.captureException(error, {
        tags: { feature: 'audio_recording', action: 'stop_transcribe' },
        extra: { durationMillis },
      });
      setState('idle');
      configRef.current.onError?.(error as Error);
      return null;
    }
  }, [audioRecorder, durationMillis]);

  // Cancel recording without transcribing
  const cancelRecording = useCallback(async () => {
    try {
      console.log('[AudioRecording] Cancelling recording...');

      // Clear timers
      if (durationIntervalRef.current) {
        clearInterval(durationIntervalRef.current);
        durationIntervalRef.current = null;
      }

      setAudioLevel(0);
      setDurationMillis(0);
      smoothedLevelRef.current = 0;

      // Stop recording without processing
      if (recorderState.isRecording) {
        await audioRecorder.stop();
      }

      setState('idle');
    } catch (error) {
      console.error('[AudioRecording] Cancel error:', error);
      Sentry.captureException(error, {
        tags: { feature: 'audio_recording', action: 'cancel' },
        level: 'warning',
      });
      setState('idle');
    }
  }, [audioRecorder, recorderState.isRecording]);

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
    durationMillis,
    audioLevel,
    startRecording,
    stopRecording,
    cancelRecording,
  };
}
