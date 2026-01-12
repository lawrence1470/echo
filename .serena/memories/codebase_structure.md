# Echo - Codebase Structure

## App Routes (Expo Router)
```
app/
├── _layout.tsx         # Root layout, auth redirect logic
├── auth.tsx            # Email OTP entry
├── verify-otp.tsx      # OTP verification
├── record.tsx          # Voice recording screen
├── settings.tsx        # App settings
├── entry/[id].tsx      # Individual entry view
└── (tabs)/
    ├── _layout.tsx     # Tab navigator with FluidTabBar
    ├── index.tsx       # Home - diary entries list
    ├── profile.tsx     # User profile & insights
    └── spacer.tsx      # Center tab placeholder for Orb
```

## Components
```
components/
├── Orb.tsx             # Skia shader orb (audio reactive)
├── OrbMinimal.tsx      # Simplified orb variant
├── Preloader.tsx       # Splash animation
├── AnimatedButton.tsx  # Reanimated button
├── ErrorBoundary.tsx   # Error handling wrapper
├── SpeechInput/        # Recording interface
├── personality/        # Personality feature UI
└── charts/             # Emotion/mood charts
```

## Hooks
```
hooks/
├── useAudioRecording.ts      # Audio capture & transcription
├── useMicrophonePermission.ts # Mic permission handling
├── useMoodCalendarData.ts    # Calendar mood data
├── useEmotionDistribution.ts # Emotion stats
├── useEmotionQuadrants.ts    # Emotion quadrant analysis
└── usePersonalityPortrait.ts # Personality insights
```

## Supabase Edge Functions
```
supabase/functions/
├── transcribe-audio/   # Whisper transcription
├── process-entry/      # GPT-4o-mini title + sentiment
├── analyze-personality/ # Personality analysis
├── generate-insight/   # Entry insights
├── get-portrait/       # Retrieve portrait
└── _shared/            # Shared utilities
```

## Supporting Files
- `contexts/AuthContext.tsx` - Supabase auth state
- `lib/supabase.ts` - Supabase client
- `constants/theme.ts` - MONOCHROMIA design system
- `types/database.ts` - Generated Supabase types
