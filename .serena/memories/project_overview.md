# Echo - Voice Diary App

## Purpose
Echo is a voice diary app where users record thoughts by speaking. The app transcribes audio in real-time, analyzes sentiment via AI, and stores entries in Supabase.

## Tech Stack
- **Framework**: Expo SDK 54 / React Native 0.81 / React 19
- **Architecture**: Old Architecture (`newArchEnabled: false`)
- **Routing**: Expo Router (file-based routing with typed routes)
- **Language**: TypeScript with strict mode
- **Backend**: Supabase (auth, database, edge functions, storage)
- **Animations**: React Native Reanimated 3.19.x
- **Graphics**: React Native Skia for shader-based visuals (Orb component)
- **Font**: Urbanist family

## Core User Flow
1. User taps floating Orb button in tab bar → opens `/record`
2. Audio recording via expo-audio, transcription via OpenAI Whisper
3. On save, entry goes to Supabase `diary_entries` table
4. Edge function `process-entry` generates title + sentiment via GPT-4o-mini
5. Entries displayed on home tab with sentiment visualization

## Authentication
- Email OTP flow via Supabase Auth
- `AuthContext` wraps app, manages session state
- No session → `/auth`, Session exists → `/(tabs)`

## Key Components
- `Orb` - Skia shader-based animated visual, reacts to audio intensity
- `FluidTabBar` - Custom tab bar with notched center for Orb button
- `Preloader` - Custom splash/loading animation
- `SpeechInput/` - Recording interface components

## Environment Variables
```
EXPO_PUBLIC_SUPABASE_URL
EXPO_PUBLIC_SUPABASE_ANON_KEY
```
Edge functions require `OPENAI_API_KEY` in Supabase secrets.
