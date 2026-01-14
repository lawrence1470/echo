# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Echo is a voice diary app where users record thoughts by speaking. The app transcribes audio in real-time, analyzes sentiment via AI, and stores entries in Supabase.

## Development Commands

```bash
npm start              # Start Expo dev server
npm run ios            # iOS simulator
npm run android        # Android emulator
npm run lint           # ESLint
npm run gen:types      # Regenerate Supabase types from remote schema
```

## Build & Deploy

Three separate apps with different bundle IDs can be installed side by side:

| Profile | Bundle ID | App Name | Purpose |
|---------|-----------|----------|---------|
| `development` | `com.echologs.echo.dev` | Echo Dev | Dev client |
| `preview` | `com.echologs.echo.beta` | Echo Beta | TestFlight |
| `production` | `com.echologs.echo` | Echo | App Store |

```bash
npm run build:dev       # Development build
npm run build:preview   # TestFlight build
npm run build:prod      # Production build
npm run submit:preview  # Submit to TestFlight
npm run submit:prod     # Submit to App Store
```

App variants are controlled via `APP_VARIANT` env var in `eas.json`, which `app.config.ts` reads to set bundle ID, app name, and URL scheme.

## Architecture

### Tech Stack
- Expo SDK 54 / React Native 0.81 / React 19 (New Architecture enabled)
- Expo Router (file-based routing with typed routes)
- TypeScript with strict mode
- Supabase (auth, database, edge functions, storage)
- Space Grotesk font family (sci-fi aesthetic)
- React Native Reanimated for animations
- React Native Skia for shader-based visuals (Orb component)

### Authentication Flow
1. `AuthContext` wraps the app, manages Supabase session state
2. Root `_layout.tsx` checks auth and redirects:
   - No session → `/auth` (email OTP flow)
   - Session exists → `/(tabs)` (main app)
3. OTP verification at `/verify-otp`

### Core User Flow
1. User taps floating Orb button in tab bar → opens `/record`
2. Audio recording via expo-audio with real-time metering (`useAudioRecording` hook)
3. On stop, audio sent to `transcribe-audio` edge function (OpenAI Whisper)
4. On save, entry goes to Supabase `diary_entries` table
5. Edge function `process-entry` generates title + sentiment via GPT-4o-mini
6. Entries displayed on home tab with sentiment visualization

### Onboarding Flow
- First-time users: `/auth` → `/onboarding` → `/(tabs)`
- Returning users: `MatrixSplash` animation → `/(tabs)`
- Controlled by `OnboardingContext` and `HAS_COMPLETED_ONBOARDING` AsyncStorage key

### Key Components
- `Orb` - Skia shader-based animated visual, reacts to audio intensity
- `FluidTabBar` - Custom tab bar with notched center for Orb button
- `Preloader` - Custom splash/loading animation

### Supabase Edge Functions
Located in `supabase/functions/`:
- `transcribe-audio` - Audio transcription
- `process-entry` - AI title generation + sentiment analysis (GPT-4o-mini)
- `analyze-personality` - Personality analysis from entries
- `get-portrait` - Retrieve personality portrait
- `generate-insight` - Generate insights from entries

### Database Schema
Key tables (see `types/database.ts` for full types):
- `diary_entries` - User entries with transcription, sentiment, title
- `categories` - User-defined entry categories
- `otp_codes` - Email OTP authentication codes

### Design System
Dark theme defined in `constants/theme.ts`:
- **Header Font**: Exo 2 (Medium, Semibold, Bold) - sci-fi aesthetic for titles
- **Body Font**: Space Grotesk (Regular, Medium, Semibold, Bold) - readable body text
- **Mono Font**: Space Mono (Regular, Bold) - terminal/code aesthetic
- **Background**: Black (`#000000`)
- **Cards**: Gray 50 (`#171717`)
- **Text**: Gray 800 (`#E5E5E5`)

**Font Usage:**
```typescript
// Headers (Exo 2) - for titles, prompts, main headings
fontFamily: Typography.header.bold

// Body (Space Grotesk) - for descriptions, labels, content
fontFamily: Typography.family.regular

// Mono (Space Mono) - for code, terminal, encrypted text
fontFamily: Typography.mono.regular
```

Exports: `Colors`, `Brand`, `Typography`, `Spacing`, `BorderRadius`, `Shadows`

### Path Aliases
```typescript
import { Brand } from '@/constants/theme';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
```

### Error Tracking (Sentry)
- Initialized in `lib/sentry.ts`, wrapped around root layout via `Sentry.wrap()`
- Navigation tracking via `reactNavigationIntegration`
- User identification tied to Supabase auth session
- Environment detection: `development` (local), `preview` (TestFlight), `production` (App Store)
- Events tagged by screen/feature/action for filtering

### Environment Variables
```
EXPO_PUBLIC_SUPABASE_URL
EXPO_PUBLIC_SUPABASE_ANON_KEY
EXPO_PUBLIC_SENTRY_DSN
```

Edge functions require `OPENAI_API_KEY` in Supabase secrets.

### OTA Updates
```bash
eas update --channel development --message "message"  # Dev builds
eas update --channel preview --message "message"      # TestFlight
eas update --channel production --message "message"   # App Store
```

## Commit Guidelines
- Keep commit messages simple (one sentence)
- No co-author attribution needed
