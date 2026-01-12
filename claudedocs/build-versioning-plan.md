# Build Version Incrementing Plan

## Executive Summary

This plan details how to implement automatic build number incrementing for the Echo voice diary app. The project already has partial EAS versioning configured with `appVersionSource: "remote"` and `autoIncrement: true` for preview/production profiles.

---

## Current State Analysis

### What Already Exists

**eas.json Configuration:**
- `appVersionSource: "remote"` - EAS servers track build numbers
- `autoIncrement: true` - Enabled for preview and production profiles

**Version Sources:**
| Location | Version | Purpose |
|----------|---------|---------|
| `app.config.ts` | `version: "1.0.0"` | Marketing version (CFBundleShortVersionString) |
| `package.json` | `version: "1.0.0"` | npm package version |
| `ios/Echo/Info.plist` | Native iOS values | Managed by EAS prebuild |

**Bundle ID Strategy:**
- Development: `com.echologs.echo.dev` (separate build number sequence)
- Preview & Production: `com.echologs.echo` (shared build number sequence)

---

## Version Types

| Term | iOS Name | Purpose | Example |
|------|----------|---------|---------|
| Marketing Version | `CFBundleShortVersionString` | User-facing version in App Store | `1.0.0`, `1.1.0` |
| Build Number | `CFBundleVersion` | Internal build identifier, must increment per upload | `1`, `2`, `45` |

---

## Implementation Steps

### Phase 1: Verify Current Remote Version State

```bash
# Check current remote versions for iOS
eas build:version:get --platform ios

# Set a specific version if needed
eas build:version:set --platform ios
```

### Phase 2: Add Version Management Scripts

Add to `package.json`:

```json
{
  "scripts": {
    "version:patch": "npm version patch --no-git-tag-version",
    "version:minor": "npm version minor --no-git-tag-version",
    "version:major": "npm version major --no-git-tag-version",
    "version:get": "eas build:version:get --platform ios",
    "version:set": "eas build:version:set --platform ios",
    "version:sync": "eas build:version:sync --platform ios"
  }
}
```

### Phase 3: Single Source of Truth (Optional)

Read version from `package.json` in `app.config.ts`:

```typescript
import packageJson from './package.json';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  version: packageJson.version,
  // ...
});
```

### Phase 4: Version Display in App (Optional)

```typescript
// lib/version.ts
import Constants from 'expo-constants';

export const getVersionInfo = () => ({
  marketingVersion: Constants.expoConfig?.version ?? 'unknown',
  buildNumber: Constants.expoConfig?.ios?.buildNumber ?? 'unknown',
});

// Usage: "Version 1.0.0 (42)"
```

---

## Workflows

### Regular TestFlight Build
```bash
npm run build:preview
# EAS automatically increments build number
```

### Production Release
```bash
# 1. Update marketing version
npm version patch --no-git-tag-version

# 2. Update app.config.ts version to match (if not using package.json source)

# 3. Commit version change
git add . && git commit -m "Bump version to 1.0.1"

# 4. Build and submit
npm run build:prod
npm run submit:prod
```

### When to Update Marketing Version

| Version Change | When to Use | Example |
|----------------|-------------|---------|
| Patch (`1.0.0` → `1.0.1`) | Bug fixes | Minor fixes |
| Minor (`1.0.0` → `1.1.0`) | New features | Added insights |
| Major (`1.0.0` → `2.0.0`) | Breaking changes | Complete redesign |

---

## Important Notes

1. **Remote version source is already enabled** - EAS servers track build numbers automatically

2. **Preview and production share build numbers** - Both use `com.echologs.echo` bundle ID, required for TestFlight/App Store workflow

3. **Development has separate sequence** - `com.echologs.echo.dev` has its own build numbers

4. **Marketing version is manual** - Update `version` in `app.config.ts` when releasing new features

5. **Build numbers can reset** - When bumping marketing version (1.0.0 → 1.1.0), optionally reset build numbers with `eas build:version:set`

---

## Files Reference

| File | Purpose |
|------|---------|
| `eas.json` | EAS configuration with versioning settings |
| `app.config.ts` | Marketing version source |
| `package.json` | Build scripts and npm version |
| `ios/Echo/Info.plist` | Native values (auto-managed) |
