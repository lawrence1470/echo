# Echo - Code Style & Conventions

## TypeScript
- Strict mode enabled
- Path alias: `@/*` maps to project root
- Import pattern: `import { X } from '@/constants/theme'`

## File Structure
```
app/                    # Expo Router pages
├── (tabs)/             # Tab navigator screens
├── entry/[id].tsx      # Dynamic route for entry details
├── auth.tsx            # Auth screen
├── record.tsx          # Recording screen
└── _layout.tsx         # Root layout
components/             # Reusable components
├── SpeechInput/        # Recording interface components
├── personality/        # Personality feature components
├── charts/             # Chart components
hooks/                  # Custom React hooks
contexts/               # React contexts (AuthContext)
constants/              # Theme, colors, typography
lib/                    # Utilities (supabase client)
types/                  # TypeScript types (database.ts)
supabase/functions/     # Edge functions (Deno/TypeScript)
```

## Design System (MONOCHROMIA)
- Dark theme with monochromatic palette
- Background: Black (#000000)
- Cards: Gray 50 (#141414)
- Text: Gray 800 (#E1E1E1)
- Font: Urbanist (Regular, Medium, Semibold, Bold)
- Border radius: 5px (sm), 8px (md/lg), 12px (xl)

## Component Patterns
- Functional components with TypeScript interfaces
- Hooks for shared logic (useAudioRecording, useMicrophonePermission)
- Reanimated for animations (useSharedValue, useDerivedValue)
- Skia for complex visuals (Orb shader)

## Commit Guidelines
- Keep messages simple (one sentence)
- No co-author attribution needed
