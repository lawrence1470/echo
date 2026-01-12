import { useState, useEffect, useCallback } from 'react';
import { Linking, AppState, AppStateStatus, Platform, PermissionsAndroid } from 'react-native';
import { AudioModule } from 'expo-audio';

type PermissionStatus = 'undetermined' | 'granted' | 'denied' | 'checking';

interface UseMicrophonePermissionResult {
  status: PermissionStatus;
  isGranted: boolean;
  isDenied: boolean;
  isChecking: boolean;
  requestPermission: () => Promise<boolean>;
  openSettings: () => Promise<void>;
}

export function useMicrophonePermission(): UseMicrophonePermissionResult {
  const [status, setStatus] = useState<PermissionStatus>('checking');

  const checkPermission = useCallback(async () => {
    try {
      const { status: permStatus } = await AudioModule.getRecordingPermissionsAsync();
      console.log('[Permission] Check result:', permStatus);

      if (permStatus === 'granted') {
        setStatus('granted');
      } else if (permStatus === 'denied') {
        setStatus('denied');
      } else {
        // 'undetermined' - prompt hasn't been shown yet
        setStatus('undetermined');
      }
    } catch (error) {
      console.log('Permission check error:', error);
      setStatus('undetermined');
    }
  }, []);

  // Check permission on mount
  useEffect(() => {
    checkPermission();
  }, [checkPermission]);

  // Re-check permission when app returns to foreground (e.g., from Settings)
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState: AppStateStatus) => {
      if (nextState === 'active') {
        checkPermission();
      }
    });

    return () => subscription?.remove();
  }, [checkPermission]);

  const requestPermission = useCallback(async (): Promise<boolean> => {
    try {
      // On Android, we need to explicitly request if not granted
      if (Platform.OS === 'android') {
        const result = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
        );
        const granted = result === PermissionsAndroid.RESULTS.GRANTED;
        setStatus(granted ? 'granted' : 'denied');
        return granted;
      }

      // On iOS, use expo-audio's permission request
      const { status: permStatus } = await AudioModule.requestRecordingPermissionsAsync();
      console.log('[Permission] Request result:', permStatus);

      const granted = permStatus === 'granted';
      setStatus(granted ? 'granted' : 'denied');
      return granted;
    } catch (error) {
      console.log('Permission request error:', error);
      setStatus('denied');
      return false;
    }
  }, []);

  const openSettings = useCallback(async () => {
    await Linking.openSettings();
  }, []);

  return {
    status,
    isGranted: status === 'granted',
    isDenied: status === 'denied',
    isChecking: status === 'checking',
    requestPermission,
    openSettings,
  };
}
