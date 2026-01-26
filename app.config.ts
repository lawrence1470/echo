import { ExpoConfig, ConfigContext } from "expo/config";

const APP_VARIANT = process.env.APP_VARIANT;

const getAppName = () => {
  if (APP_VARIANT === "development") return "Echo Dev";
  if (APP_VARIANT === "preview") return "Echo Beta";
  return "Echo";
};

const getBundleIdentifier = () => {
  if (APP_VARIANT === "development") return "com.echologs.echo.dev";
  // Preview and production use same bundle ID - both go to same TestFlight/App Store app
  return "com.echologs.echo";
};

const getScheme = () => {
  if (APP_VARIANT === "development") return "echo-dev";
  if (APP_VARIANT === "preview") return "echo-beta";
  return "echo";
};

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: getAppName(),
  slug: "echo",
  version: "1.0.0",
  updates: {
    url: "https://u.expo.dev/da33264b-064b-4011-a337-57d25ffbdb22",
  },
  runtimeVersion: {
    policy: "appVersion",
  },
  orientation: "portrait",
  icon: "./assets/images/icon.png",
  scheme: getScheme(),
  userInterfaceStyle: "automatic",
  newArchEnabled: false,
  ios: {
    supportsTablet: true,
    bundleIdentifier: getBundleIdentifier(),
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false,
      NSMicrophoneUsageDescription:
        "Echo needs microphone access to record your voice diary entries",
    },
  },
  android: {
    adaptiveIcon: {
      backgroundColor: "#E6F4FE",
      foregroundImage: "./assets/images/android-icon-foreground.png",
      backgroundImage: "./assets/images/android-icon-background.png",
      monochromeImage: "./assets/images/android-icon-monochrome.png",
    },
    edgeToEdgeEnabled: true,
    predictiveBackGestureEnabled: false,
    permissions: [
      "android.permission.RECORD_AUDIO",
      "android.permission.MODIFY_AUDIO_SETTINGS",
    ],
    package: getBundleIdentifier(),
  },
  web: {
    output: "static",
    favicon: "./assets/images/favicon.png",
  },
  plugins: [
    "expo-router",
    [
      "expo-splash-screen",
      {
        image: "./assets/images/splash-icon.png",
        imageWidth: 200,
        resizeMode: "contain",
        backgroundColor: "#ffffff",
        dark: {
          backgroundColor: "#0A0A0F", // AURORA void
        },
      },
    ],
    "expo-web-browser",
    "expo-audio",
    [
      "@sentry/react-native/expo",
      {
        organization: "echo-s4",
        project: "react-native",
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: false,
  },
  extra: {
    router: {},
    eas: {
      projectId: "da33264b-064b-4011-a337-57d25ffbdb22",
    },
  },
  owner: "echo-logs",
});
