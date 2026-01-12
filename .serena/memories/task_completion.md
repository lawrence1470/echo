# Echo - Task Completion Checklist

## Before Committing
1. Run `npm run lint` - ensure no ESLint errors
2. Test on iOS simulator: `npm run ios`
3. Verify TypeScript: no red squiggles in IDE

## For UI Changes
- Test on multiple screen sizes
- Verify dark theme colors match MONOCHROMIA system
- Check Urbanist font renders correctly

## For Supabase Changes
- Run `npm run gen:types` if schema changed
- Test edge functions locally if modified
- Verify RLS policies if tables changed

## For Build/Deploy
- Test with `npm run build:dev:sim` before remote build
- Check `app.config.ts` for variant-specific settings
- Verify environment variables in EAS secrets

## Known Considerations
- Old Architecture enabled (`newArchEnabled: false`)
- Reanimated 3.19.x (not 4.x) for Old Arch compatibility
- Skia + Reanimated worklets in Orb component - test carefully
- Hermes GC can cause issues with complex animations
