# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

A voice diary app where users record their thoughts by talking. The app captures voice recordings, transcribes them, and stores entries as a personal journal.

## Development Commands

```bash
npx expo start     # Start dev server
npm run ios        # iOS simulator
npm run android    # Android emulator
npm run web        # Web browser
npm run lint       # ESLint
```

## Architecture

### Tech Stack
- Expo SDK 54 / React Native 0.81 / React 19
- Expo Router (file-based routing)
- TypeScript with strict mode
- Supabase (auth + database)
- Sora font (Google Fonts)

### File-Based Routing
```
app/
├── _layout.tsx    # Root layout with font loading
└── index.tsx      # Home screen
```

### Path Aliases
```typescript
import { Brand } from '@/constants/theme';
import { supabase } from '@/lib/supabase';
```

### Design System
Premium B&W light theme defined in `constants/theme.ts`:
- **Font**: Sora (Regular, Medium, Semibold, Bold)
- **Background**: White (`#FFFFFF`)
- **Text**: Gray 800 (`#262626`)
- **Accent**: Warm Gray (`#8A8A8A`)
- **Cards**: Gray 50 (`#FAFAFA`) with Gray 200 borders

Exports: `Colors`, `Brand`, `Typography`, `Spacing`, `BorderRadius`, `Shadows`

### Supabase
- Client configured in `lib/supabase.ts` with AsyncStorage persistence
- Environment variables: `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`
