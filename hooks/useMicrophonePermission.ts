import { useState, useEffect, useCallback } from 'react';
import { Linking, AppState, AppStateStatus } from 'react-native';
import {
  getRecordingPermissionsAsync,
  requestRecordingPermissionsAsync
} from 'expo-audio';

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
      const { status: permStatus, granted } = await getRecordingPermissionsAsync();
      if (granted) {
        setStatus('granted');
      } else if (permStatus === 'denied') {
        setStatus('denied');
      } else {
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
      const { granted } = await requestRecordingPermissionsAsync();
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
