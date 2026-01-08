# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
# Install dependencies
npm install

# Start development server (opens options for iOS, Android, web)
npx expo start

# Platform-specific development
npm run ios        # iOS simulator
npm run android    # Android emulator
npm run web        # Web browser

# Linting
npm run lint

# Reset to blank project (moves starter code to app-example/)
npm run reset-project
```

## Architecture

This is an Expo Router app using file-based routing with React Navigation.

### Routing Structure
- `app/_layout.tsx` - Root layout with ThemeProvider and Stack navigator
- `app/(tabs)/` - Tab-based navigation group (Home, Explore tabs)
- `app/modal.tsx` - Modal screen presented over tabs

### Theming System
The app uses a centralized theming approach:
- `constants/theme.ts` - Color palette (light/dark) and platform-specific fonts
- `hooks/use-color-scheme.ts` - Platform-aware color scheme detection (separate `.web.ts` implementation)
- `hooks/use-theme-color.ts` - Hook for accessing theme colors with optional overrides

### Themed Components
- `ThemedText` - Text component with built-in theme support and typography variants (default, title, subtitle, link, defaultSemiBold)
- `ThemedView` - View component with automatic background color theming
- Both accept `lightColor`/`darkColor` props for per-instance overrides

### Icon System
- `IconSymbol` - Cross-platform icon component using SF Symbols (iOS) with Material Icons fallback (Android/web)
- Icon names use SF Symbol naming convention; mappings defined in `components/ui/icon-symbol.tsx`

### Path Aliases
Uses `@/*` alias mapping to project root (configured in tsconfig.json).
