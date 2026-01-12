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

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL;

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

  const audioRecorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const recorderState = useAudioRecorderState(audioRecorder);

  const durationIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const meteringIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const configRef = useRef(config);

  // Keep config ref updated
  useEffect(() => {
    configRef.current = config;
  }, [config]);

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

      // Simulate audio level updates since expo-audio may not have direct metering
      // This creates a subtle animation effect based on random values
      meteringIntervalRef.current = setInterval(() => {
        // Generate a subtle variation for visual feedback
        // In production, you might want to use actual audio analysis
        const baseLevel = 0.3;
        const variation = Math.random() * 0.4;
        const level = Math.min(1, baseLevel + variation);
        setAudioLevel(level);
        configRef.current.onAudioLevel?.(level);
      }, 100);

      console.log('[AudioRecording] Recording started');
    } catch (error) {
      console.error('[AudioRecording] Failed to start:', error);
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

      // Clear metering interval
      if (meteringIntervalRef.current) {
        clearInterval(meteringIntervalRef.current);
        meteringIntervalRef.current = null;
      }

      setAudioLevel(0);

      // Stop the recording
      const uri = await audioRecorder.stop();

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
      setState('idle');
      configRef.current.onError?.(error as Error);
      return null;
    }
  }, [audioRecorder]);

  // Cancel recording without transcribing
  const cancelRecording = useCallback(async () => {
    try {
      console.log('[AudioRecording] Cancelling recording...');

      // Clear timers
      if (durationIntervalRef.current) {
        clearInterval(durationIntervalRef.current);
        durationIntervalRef.current = null;
      }
      if (meteringIntervalRef.current) {
        clearInterval(meteringIntervalRef.current);
        meteringIntervalRef.current = null;
      }

      setAudioLevel(0);
      setDurationMillis(0);

      // Stop recording without processing
      if (recorderState.isRecording) {
        await audioRecorder.stop();
      }

      setState('idle');
    } catch (error) {
      console.error('[AudioRecording] Cancel error:', error);
      setState('idle');
    }
  }, [audioRecorder, recorderState.isRecording]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (durationIntervalRef.current) {
        clearInterval(durationIntervalRef.current);
      }
      if (meteringIntervalRef.current) {
        clearInterval(meteringIntervalRef.current);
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
