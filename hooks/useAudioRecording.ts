import { useState, useRef, useCallback, useEffect } from 'react';
import { Platform } from 'react-native';
import { Audio } from 'expo-av';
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

  const recordingRef = useRef<Audio.Recording | null>(null);
  const durationIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const meteringIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Configure audio mode for recording
  const configureAudio = useCallback(async () => {
    await Audio.setAudioModeAsync({
      allowsRecordingIOS: true,
      playsInSilentModeIOS: true,
    });
  }, []);

  // Start recording
  const startRecording = useCallback(async () => {
    try {
      console.log('[AudioRecording] Starting recording...');

      // Configure audio
      await configureAudio();

      // Create recording with high quality settings
      const { recording } = await Audio.Recording.createAsync(
        {
          isMeteringEnabled: true,
          android: {
            extension: '.m4a',
            outputFormat: Audio.AndroidOutputFormat.MPEG_4,
            audioEncoder: Audio.AndroidAudioEncoder.AAC,
            sampleRate: 44100,
            numberOfChannels: 1,
            bitRate: 128000,
          },
          ios: {
            extension: '.m4a',
            outputFormat: Audio.IOSOutputFormat.MPEG4AAC,
            audioQuality: Audio.IOSAudioQuality.HIGH,
            sampleRate: 44100,
            numberOfChannels: 1,
            bitRate: 128000,
          },
          web: {
            mimeType: 'audio/webm',
            bitsPerSecond: 128000,
          },
        },
        (status) => {
          // This callback is called periodically with recording status
          if (status.isRecording && status.metering !== undefined) {
            // Convert dB to 0-1 range with noise floor
            // Metering is typically -160 to 0 dB
            // -50dB is our noise floor (below this = silence)
            // -10dB is our max (above this = full intensity)
            const db = status.metering;
            const noiseFloor = -50;
            const maxDb = -10;

            let normalizedLevel = 0;
            if (db > noiseFloor) {
              // Map from [noiseFloor, maxDb] to [0, 1]
              normalizedLevel = Math.min(1, (db - noiseFloor) / (maxDb - noiseFloor));
            }

            config.onAudioLevel?.(normalizedLevel);
          }
        },
        100 // Update interval in ms
      );

      recordingRef.current = recording;
      setState('recording');
      setDurationMillis(0);

      // Start duration timer
      durationIntervalRef.current = setInterval(() => {
        setDurationMillis(prev => prev + 100);
      }, 100);

      console.log('[AudioRecording] Recording started');
    } catch (error) {
      console.error('[AudioRecording] Failed to start:', error);
      config.onError?.(error as Error);
      throw error;
    }
  }, [config, configureAudio]);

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

      if (!recordingRef.current) {
        console.log('[AudioRecording] No recording to stop');
        setState('idle');
        return null;
      }

      // Stop the recording
      await recordingRef.current.stopAndUnloadAsync();
      const uri = recordingRef.current.getURI();
      recordingRef.current = null;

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
      config.onTranscriptionComplete?.(transcription);
      return transcription;
    } catch (error) {
      console.error('[AudioRecording] Error:', error);
      setState('idle');
      config.onError?.(error as Error);
      return null;
    }
  }, [config]);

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

      if (recordingRef.current) {
        await recordingRef.current.stopAndUnloadAsync();
        recordingRef.current = null;
      }

      setState('idle');
    } catch (error) {
      console.error('[AudioRecording] Cancel error:', error);
      setState('idle');
    }
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (durationIntervalRef.current) {
        clearInterval(durationIntervalRef.current);
      }
      if (meteringIntervalRef.current) {
        clearInterval(meteringIntervalRef.current);
      }
      if (recordingRef.current) {
        recordingRef.current.stopAndUnloadAsync().catch(() => {});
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
