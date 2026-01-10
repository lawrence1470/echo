# Echo Project Structure

Voice diary app built with Expo SDK 54, React Native, and Supabase. Records voice, transcribes via OpenAI Whisper, analyzes sentiment with GPT-4o-mini.

## Directory Overview

```
echo/
├── app/                    # Expo Router screens (file-based routing)
├── components/             # Reusable UI components
├── hooks/                  # Custom React hooks
├── contexts/               # React Context providers
├── constants/              # App constants and theme
├── lib/                    # External service clients
├── types/                  # TypeScript type definitions
├── supabase/               # Supabase config and edge functions
├── assets/                 # Static assets (images, fonts)
└── ios/                    # Native iOS project files
```

---

## `/app` - Screens & Routing

File-based routing via Expo Router.

| File | Description |
|------|-------------|
| `_layout.tsx` | Root layout with font loading, auth provider |
| `auth.tsx` | Email/phone login screen |
| `verify-otp.tsx` | OTP verification screen |
| `record.tsx` | Voice recording + transcription screen |
| `settings.tsx` | User settings and account management |
| `(tabs)/` | Tab navigator group |
| `(tabs)/_layout.tsx` | Custom bottom tab bar |
| `(tabs)/index.tsx` | Home feed with diary entries |
| `(tabs)/profile.tsx` | Personality portrait and analytics |
| `(tabs)/spacer.tsx` | Empty screen for center FAB placement |
| `entry/[id].tsx` | Individual entry detail view |

---

## `/components` - UI Components

### Core Components

| Component | Description |
|-----------|-------------|
| `Orb.tsx` | Animated Skia shader orb (voice reactive) |
| `OrbMinimal.tsx` | Simplified orb variant |
| `RecordToggle.tsx` | Record button with duration display |
| `ListeningBadge.tsx` | "Recording/Transcribing" status indicator |
| `AnimatedButton.tsx` | Pressable with scale animation |
| `SaveSuccessAnimation.tsx` | Full-screen save confirmation with streak |
| `MicrophonePermissionPrompt.tsx` | Permission request UI |
| `StreakChip.tsx` | Streak counter badge |
| `ViewToggle.tsx` | List/calendar view switcher |
| `MoreButton.tsx` | Overflow menu button |
| `LivingBorder.tsx` | Animated gradient border |
| `Preloader.tsx` | Loading spinner |
| `ErrorBoundary.tsx` | Error boundary wrapper |

### `/components/charts` - Data Visualization

| Component | Description |
|-----------|-------------|
| `MoodCalendar.tsx` | Calendar heatmap of mood by day |
| `PlutchikWheel.tsx` | Emotion distribution wheel chart |
| `ValenceArousalChart.tsx` | 2D emotion quadrant radar |
| `SmoothRadarChart.tsx` | Generic radar chart wrapper |

### `/components/personality` - Portrait Components

| Component | Description |
|-----------|-------------|
| `PortraitHeader.tsx` | Profile header with avatar and name |
| `TraitCard.tsx` | Big Five personality trait display |
| `ValuesSection.tsx` | Core values list |
| `TopicCoverage.tsx` | Topic coverage progress bars |
| `ConfidenceDots.tsx` | Confidence level indicator |
| `CoverageGapPrompt.tsx` | Prompt for more entries |
| `EmptyPortrait.tsx` | Empty state for new users |
| `PortraitFeedback.tsx` | User feedback on portrait accuracy |

---

## `/hooks` - Custom Hooks

| Hook | Description |
|------|-------------|
| `useAudioRecording.ts` | expo-av recording + OpenAI Whisper batch transcription |
| `useMicrophonePermission.ts` | Mic permission state and requests |
| `usePersonalityPortrait.ts` | Fetch/manage personality portrait data |
| `useMoodCalendarData.ts` | Aggregated mood data for calendar |
| `useEmotionDistribution.ts` | Emotion breakdown for Plutchik wheel |
| `useEmotionQuadrants.ts` | Valence/arousal quadrant data |

---

## `/contexts` - React Context

| Context | Description |
|---------|-------------|
| `AuthContext.tsx` | Authentication state, user session, sign in/out |

---

## `/constants` - App Constants

| File | Description |
|------|-------------|
| `theme.ts` | Design system: Colors, Typography, Spacing, Shadows |

---

## `/lib` - External Services

| File | Description |
|------|-------------|
| `supabase.ts` | Supabase client with AsyncStorage persistence |

---

## `/types` - TypeScript Types

| File | Description |
|------|-------------|
| `database.ts` | Auto-generated Supabase database types |

---

## `/supabase` - Backend

### `/supabase/functions` - Edge Functions

| Function | Description |
|----------|-------------|
| `transcribe-audio/` | Audio upload → OpenAI Whisper transcription |
| `process-entry/` | Generate title + sentiment analysis |
| `generate-insight/` | Weekly AI-generated insights |
| `analyze-personality/` | Big Five personality analysis |
| `get-portrait/` | Fetch personality portrait |

### `/supabase/migrations` - Database Migrations

SQL migration files for schema changes.

---

## Key Patterns

**Path Aliases:**
```typescript
import { Brand } from '@/constants/theme';
import { supabase } from '@/lib/supabase';
```

**Design System:**
- Font: Urbanist (Google Fonts)
- Theme: Premium B&W dark mode
- Exports: `Colors`, `Brand`, `Typography`, `Spacing`, `BorderRadius`, `Shadows`

**Audio Flow:**
1. `useAudioRecording` → expo-av records .m4a with metering for audio levels
2. On stop, uploads to `transcribe-audio` edge function
3. OpenAI Whisper API returns batch transcription
4. User can edit transcription, add more recordings
5. On save, `process-entry` generates AI title + sentiment analysis
