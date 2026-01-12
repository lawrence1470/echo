# Echo - Voice Diary

A voice diary app where users record their thoughts by talking. The app captures voice recordings, transcribes them, and stores entries as a personal journal.

## Getting Started

```bash
npm install
npx expo start
```

## Build Profiles

| Profile | Bundle ID | App Name | Purpose |
|---------|-----------|----------|---------|
| `development` | `com.echologs.echo.dev` | Echo Dev | Local development with dev client |
| `preview` | `com.echologs.echo.beta` | Echo Beta | TestFlight testing |
| `production` | `com.echologs.echo` | Echo | App Store release |

All three apps can be installed side by side on the same device.

### Build Commands

```bash
# Development build (dev client)
eas build --profile development --platform ios

# Preview build (TestFlight)
eas build --profile preview --platform ios
eas submit --platform ios --profile preview --latest

# Production build (App Store)
eas build --profile production --platform ios
eas submit --platform ios --profile production --latest
```

### OTA Updates

Push JavaScript/asset updates without App Store review:

```bash
# Update development builds
eas update --channel development --message "your message"

# Update TestFlight builds
eas update --channel preview --message "your message"

# Update App Store builds
eas update --channel production --message "your message"
```

## Tech Stack

- Expo SDK 54 / React Native 0.81 / React 19
- Expo Router (file-based routing)
- TypeScript with strict mode
- Supabase (auth + database)
- Sora font (Google Fonts)

## Project Structure

```
app/           # File-based routing
components/    # Reusable UI components
constants/     # Theme, colors, typography
contexts/      # React contexts
hooks/         # Custom hooks
lib/           # Supabase client, utilities
types/         # TypeScript types
```
