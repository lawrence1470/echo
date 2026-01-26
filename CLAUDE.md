# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Echo is a voice diary app with a challenging AI companion. The central element is the **Orb** - an animated visual entity with the personality of David Goggins. The Orb challenges users to become better versions of themselves through voice journaling.

**Core Philosophy**: The Orb isn't a passive diary - it's a coach that pushes users to dig deeper, confront hard truths, and grow. It asks the questions users need to hear, not the ones they want to hear.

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
- `Orb` - Skia shader-based animated visual, reacts to audio intensity. The Orb is the visual embodiment of the app's challenging personality.
- `FluidTabBar` - Custom tab bar with notched center for Orb button
- `Preloader` - Custom splash/loading animation

### The Orb's Personality
The Orb (via AI) challenges users with:
- **Mirroring**: Shows it heard them by referencing specific details
- **Digging deeper**: Asks about meaning, motivation, patterns - not surface events
- **Gentle challenging**: Invites users to see things from new angles
- **No softball questions**: Never asks "How did that make you feel?" or "Tell me more"
- **Thought-provoking**: Always asks something that makes users pause and think

The follow-up question system (`generate-followup` edge function using Grok) generates questions that make users feel SEEN and STRETCHED.

### Supabase Edge Functions
Located in `supabase/functions/`:
- `transcribe-audio` - Audio transcription (OpenAI Whisper)
- `process-entry` - AI title generation + sentiment analysis (GPT-4o-mini)
- `analyze-personality` - Big Five personality analysis from entries (GPT-4o-mini)
- `get-portrait` - Retrieve personality portrait
- `generate-insight` - Weekly reflection summaries based on journal entries (GPT-4o-mini)
- `generate-followup` - The Orb's challenging follow-up questions (Grok)

### Database Schema
Key tables (see `types/database.ts` for full types):
- `diary_entries` - User entries with transcription, sentiment, title
- `categories` - User-defined entry categories
- `otp_codes` - Email OTP authentication codes

### Design System
**MONOCHROME** - Pure grayscale light theme defined in `constants/theme.ts`:

**Colors (light to dark):**
- **bright-snow**: `#F8F9FA` - backgrounds
- **platinum**: `#E9ECEF` - cards, surfaces
- **alabaster-grey**: `#DEE2E6` - borders, dividers
- **pale-slate**: `#CED4DA` - disabled states
- **pale-slate-2**: `#ADB5BD` - placeholder text
- **slate-grey**: `#6C757D` - muted text, mid-tone
- **iron-grey**: `#495057` - secondary text
- **gunmetal**: `#343A40` - body text, interactive
- **carbon-black**: `#212529` - headlines, emphasis

**Typography:**
- **Header Font**: Exo 2 (Medium, Semibold, Bold) - sci-fi aesthetic for titles
- **Body Font**: Space Grotesk (Regular, Medium, Semibold, Bold) - readable body text
- **Mono Font**: Space Mono (Regular, Bold) - terminal/code aesthetic

**Usage:**
```typescript
// Colors
import { Colors, Brand } from '@/constants/theme';
Brand.background    // #F8F9FA bright snow
Brand.accent        // #343A40 gunmetal
Colors.gray[800]    // carbon black - headlines
Colors.mono.slate   // #6C757D - mid-tone anchor

// Fonts
fontFamily: Typography.header.bold   // Exo 2 - titles
fontFamily: Typography.family.regular // Space Grotesk - body
fontFamily: Typography.mono.regular   // Space Mono - code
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

## AI Prompt Philosophy

When writing or modifying AI prompts for the Orb, maintain the David Goggins-inspired voice:
- **Challenge, don't comfort**: Push users to confront uncomfortable truths
- **Be specific**: Reference actual content from their entries, not generic responses
- **Ask pattern questions**: "Is that a pattern you've noticed before?"
- **Values-based**: "What does that tell you about what matters to you?"
- **Future-oriented**: "What would you tell yourself about this in a year?"
- **No fluff**: Questions should be 12-25 words, direct, and impactful

The goal is to make users feel like they have a coach who genuinely cares and won't let them off easy.

## Commit Guidelines
- Keep commit messages simple (one sentence)
- No co-author attribution needed
