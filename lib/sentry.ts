import * as Sentry from '@sentry/react-native';
import * as Updates from 'expo-updates';
import { isRunningInExpoGo } from 'expo';

const SENTRY_DSN = process.env.EXPO_PUBLIC_SENTRY_DSN;

// Get environment from EAS build or default to development
const getEnvironment = () => {
  if (__DEV__) return 'development';
  const variant = process.env.APP_VARIANT;
  if (variant === 'preview') return 'preview';
  return 'production';
};

// Navigation integration for route tracking
export const navigationIntegration = Sentry.reactNavigationIntegration({
  enableTimeToInitialDisplay: !isRunningInExpoGo(),
});

export function initSentry() {
  // Skip Sentry entirely in development
  if (__DEV__) {
    console.log('[Sentry] Disabled in development environment');
    return;
  }

  if (!SENTRY_DSN) {
    console.warn('[Sentry] DSN not configured, skipping initialization');
    return;
  }

  Sentry.init({
    dsn: SENTRY_DSN,
    environment: getEnvironment(),

    // Performance monitoring (only runs in non-dev builds)
    tracesSampleRate: 0.2,
    profilesSampleRate: 0.1,

    // Integrations
    integrations: [navigationIntegration],

    // Only enable native frames in dev builds (not Expo Go)
    enableNativeFramesTracking: !isRunningInExpoGo(),

    // Attach stack traces
    attachStacktrace: true,

  });

  // Add EAS Update metadata
  configureEASUpdateMetadata();
}

function configureEASUpdateMetadata() {
  try {
    const manifest = Updates.manifest;
    const metadata = manifest && 'metadata' in manifest ? manifest.metadata : undefined;
    const extra = manifest && 'extra' in manifest ? manifest.extra : undefined;
    const updateGroup =
      metadata && 'updateGroup' in metadata ? (metadata as Record<string, unknown>).updateGroup : undefined;

    const scope = Sentry.getGlobalScope();

    scope.setTag('expo-update-id', Updates.updateId || 'embedded');
    scope.setTag('expo-is-embedded-update', String(Updates.isEmbeddedLaunch));

    if (typeof updateGroup === 'string') {
      scope.setTag('expo-update-group-id', updateGroup);

      const expoClient = (extra as Record<string, unknown>)?.expoClient as Record<string, unknown> | undefined;
      const owner = expoClient?.owner ?? 'echo-s4';
      const slug = expoClient?.slug ?? 'echo';
      scope.setTag('expo-update-debug-url', `https://expo.dev/accounts/${owner}/projects/${slug}/updates/${updateGroup}`);
    }
  } catch (error) {
    console.warn('[Sentry] Failed to configure EAS Update metadata:', error);
  }
}

// Identify user for error tracking
export function identifyUser(userId: string, email?: string) {
  Sentry.setUser({ id: userId, email });
}

// Clear user on logout
export function clearUser() {
  Sentry.setUser(null);
}

// Test function - call this to verify Sentry is working
export function testSentryError() {
  Sentry.captureException(new Error('Test error from Echo app'));
  console.log('[Sentry] Test error sent! Check your Sentry dashboard.');
}

// Re-export Sentry for convenience
export { Sentry };
