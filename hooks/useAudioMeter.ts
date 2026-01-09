import { useCallback, useRef } from 'react';
import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
  AudioRecorder,
} from 'expo-audio';
import {
  Extrapolation,
  interpolate,
  SharedValue,
  useDerivedValue,
  withSpring,
} from 'react-native-reanimated';

interface UseAudioMeterResult {
  isRecording: boolean;
  durationMillis: number;
  startRecording: () => Promise<void>;
  stopRecording: () => Promise<string | null>;
  recorder: AudioRecorder;
}

export function useAudioMeter(
  metering: SharedValue<number>,
  pollingInterval = 100
): UseAudioMeterResult {
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const state = useAudioRecorderState(recorder, pollingInterval);
  const recordingUri = useRef<string | null>(null);

  // Update metering value with smooth spring animation
  useDerivedValue(() => {
    if (state.metering !== undefined && state.isRecording) {
      // Map dB range (-50 to -10) to intensity (0 to 1)
      const normalizedValue = interpolate(
        state.metering,
        [-50, -10],
        [0, 1],
        {
          extrapolateLeft: Extrapolation.CLAMP,
          extrapolateRight: Extrapolation.CLAMP,
        }
      );
      // Apply power curve for more dynamic response
      const enhancedValue = Math.pow(normalizedValue, 0.7);
      metering.value = withSpring(enhancedValue, {
        damping: 15,
        stiffness: 150,
      });
    } else {
      metering.value = withSpring(0, {
        damping: 20,
        stiffness: 100,
      });
    }
  }, [state.metering, state.isRecording]);

  const startRecording = useCallback(async () => {
    console.log('📍 useAudioMeter: requesting permissions...');
    const { granted } = await requestRecordingPermissionsAsync();
    console.log('📍 useAudioMeter: permission granted:', granted);

    if (!granted) {
      throw new Error('Microphone permission not granted');
    }

    console.log('📍 useAudioMeter: setting audio mode...');
    await setAudioModeAsync({
      allowsRecording: true,
      shouldPlayInBackground: false,
      interruptionMode: 'doNotMix',
      playsInSilentMode: true,
    });

    console.log('📍 useAudioMeter: preparing to record...');
    // Pass full preset options with metering enabled to ensure M4A format
    await recorder.prepareToRecordAsync({
      ...RecordingPresets.HIGH_QUALITY,
      isMeteringEnabled: true,
    });

    console.log('📍 useAudioMeter: calling recorder.record()...');
    recorder.record();
    console.log('📍 useAudioMeter: recorder.record() called');
  }, [recorder]);

  const stopRecording = useCallback(async () => {
    console.log('📍 useAudioMeter: stopRecording called, state.isRecording:', state.isRecording);
    if (state.isRecording) {
      console.log('📍 useAudioMeter: calling recorder.stop()...');
      await recorder.stop();
      // Get URI from recorder object after stopping
      const uri = recorder.uri;
      console.log('📍 useAudioMeter: recorder.uri after stop:', uri);
      recordingUri.current = uri;
      return uri;
    }
    console.log('📍 useAudioMeter: not recording, returning null');
    return null;
  }, [recorder, state.isRecording]);

  return {
    isRecording: state.isRecording,
    durationMillis: state.durationMillis,
    startRecording,
    stopRecording,
    recorder,
  };
}
