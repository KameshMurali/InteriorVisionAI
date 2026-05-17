# App Store / TestFlight Release Guide

## What Is Ready

- App icon and brand assets are generated from [scripts/generate_brand_assets.py](/Users/kameshwarmurali/Documents/GitHub/DesignWithK/scripts/generate_brand_assets.py)
- iOS bundle identifier is configured in [app.json](/Users/kameshwarmurali/Documents/GitHub/DesignWithK/app.json)
- EAS build and submit profiles are configured in [eas.json](/Users/kameshwarmurali/Documents/GitHub/DesignWithK/eas.json)
- Build numbers and version codes are initialized at `1`

## One-Time Setup

1. Create `.env` with real Supabase production values.
2. Log in to Expo:

```bash
npx eas login
```

3. Link this repo to your Expo project:

```bash
npx eas project:init
```

4. Let `eas project:init` write the Expo project metadata into [app.json](/Users/kameshwarmurali/Documents/GitHub/DesignWithK/app.json) when prompted.
5. Create your app in App Store Connect with bundle ID `com.designwithk.interiorvisionai`.
6. Make sure your Apple Developer account and App Store Connect access are active.

## Build Commands

Preview/internal testing build:

```bash
npm run build:ios:preview
```

Production/TestFlight build:

```bash
npm run build:ios:production
```

Submit the latest production build:

```bash
npm run submit:ios
```

You can also build and auto-submit in one step:

```bash
npx eas build --platform ios --profile production --auto-submit
```

## App Store Connect Checklist

- App name: `InteriorVision AI`
- Subtitle and description
- Keywords
- Support URL
- Privacy policy URL
- Marketing URL if available
- 1024x1024 icon
- iPhone screenshots
- iPad screenshots if supporting tablet distribution
- Test account notes for App Review when Supabase auth is live

## Privacy Review Checklist

Before submission, confirm the App Privacy answers in App Store Connect for:

- Contact info: email if collected for account creation
- User ID / account identifier
- User content: uploaded floor plans, room notes, project metadata
- Photos or videos if imported from library or camera
- Diagnostics if any crash/analytics tooling is added later

Recheck these answers every time SDKs or tracking/analytics libraries change.

## Recommended Submission Path

1. Ship mock mode only for internal testing.
2. Switch to Supabase production mode for TestFlight external testing.
3. Validate auth, uploads, storage permissions, export, and save/resume on a physical iPhone.
4. Submit to TestFlight.
5. Fix review feedback, then promote the same tested build to App Store review.
