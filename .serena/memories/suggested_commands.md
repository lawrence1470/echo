# Echo - Development Commands

## Development
```bash
npm start              # Start Expo dev server
npm run ios            # iOS simulator
npm run android        # Android emulator
npm run lint           # ESLint
npm run gen:types      # Regenerate Supabase types from remote schema
```

## Build & Deploy (EAS)
```bash
npm run build:dev       # Development build (com.echologs.echo.dev)
npm run build:dev:sim   # Development simulator build
npm run build:preview   # TestFlight build (com.echologs.echo)
npm run build:prod      # Production build (com.echologs.echo)
npm run submit:preview  # Submit to TestFlight
npm run submit:prod     # Submit to App Store
```

## App Variants
| Profile | Bundle ID | App Name |
|---------|-----------|----------|
| development | com.echologs.echo.dev | Echo Dev |
| preview | com.echologs.echo | Echo Beta |
| production | com.echologs.echo | Echo |

## Supabase
```bash
npm run gen:types       # Regenerate types from Supabase schema
npx supabase functions serve  # Local edge function testing
```

## Post-Install
```bash
npm install             # patch-package runs automatically via postinstall
```
