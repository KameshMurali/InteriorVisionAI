# InteriorVision AI

InteriorVision AI is a practical Expo + React Native MVP for turning uploaded floor plans into editable interior design projects. The first version focuses on manual room marking, lightweight room-by-room 3D generation, basic furniture placement, material/color exploration, authentication, and save/resume workflows.

## Stack

- React Native Expo + TypeScript
- Expo Router for navigation
- TanStack Query for async state
- Supabase Auth + Postgres + Storage behind service interfaces
- AsyncStorage + SecureStore for mock auth/session persistence and offline drafts
- `react-native-svg` for the 2D floor plan editor
- `three` + `@react-three/fiber/native` + `expo-gl` for the 3D room MVP

## MVP Features Included

- Onboarding
- Email/password login, register, forgot password
- Dashboard with recent projects
- Create-project flow with image/PDF/camera floor plan intake
- Manual tap-to-draw room polygon editor
- Room metadata editing
- Basic 3D room generation from room polygons
- Placeholder furniture library and object editing
- Material and color application
- Auto-save every 30 seconds
- Manual save through the shared project editor context
- Resume from dashboard
- Project summary PDF export
- JSON share/export

## Project Structure

```text
app/
  (tabs)/
  project/[id]/
src/
  App/components/
  Core/
    Auth/
    Navigation/
    Providers/
    Theme/
  Features/
    Dashboard/
    FloorPlanEditor/
    FurnitureLibrary/
    MaterialLibrary/
    ProjectCreation/
    ProjectWorkspace/
    RoomDesigner3D/
  Models/
  Resources/
    Assets/
    SampleModels/
    Textures/
  Services/
    mock/
    supabase/
  Utilities/
docs/
supabase/
```

## Running Locally

1. Install dependencies:

```bash
npm install
```

2. Copy env values:

```bash
cp .env.example .env
```

3. Start in mock mode:

```bash
npm start
```

4. Launch on iOS:

```bash
npm run ios
```

Mock mode ships with:

- Email: `demo@interiorvision.ai`
- Password: `password123`

## Enabling Supabase

Set these env vars in `.env`:

```env
EXPO_PUBLIC_USE_SUPABASE=true
EXPO_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

Then apply the SQL in [supabase/schema.sql](/Users/kameshwarmurali/Documents/GitHub/DesignWithK/supabase/schema.sql) and follow [docs/SUPABASE_SETUP.md](/Users/kameshwarmurali/Documents/GitHub/DesignWithK/docs/SUPABASE_SETUP.md).

## Branding

The app icon set is generated from the provided [ShootWithKamzyLogo.png](/Users/kameshwarmurali/Documents/GitHub/DesignWithK/assets/branding/ShootWithKamzyLogo.png) artwork and resized for app use.

Regenerate all app brand assets:

```bash
npm run brand:generate
```

Generated files:

- [assets/icon.png](/Users/kameshwarmurali/Documents/GitHub/DesignWithK/assets/icon.png)
- [assets/adaptive-icon.png](/Users/kameshwarmurali/Documents/GitHub/DesignWithK/assets/adaptive-icon.png)
- [assets/splash-icon.png](/Users/kameshwarmurali/Documents/GitHub/DesignWithK/assets/splash-icon.png)
- [assets/favicon.png](/Users/kameshwarmurali/Documents/GitHub/DesignWithK/assets/favicon.png)
- [assets/branding/shootwithkamzy-logo-preview.png](/Users/kameshwarmurali/Documents/GitHub/DesignWithK/assets/branding/shootwithkamzy-logo-preview.png)

## TestFlight / App Store

Release configuration is included in [eas.json](/Users/kameshwarmurali/Documents/GitHub/DesignWithK/eas.json).

First-time setup and TestFlight submission steps are documented in [docs/APP_STORE_RELEASE.md](/Users/kameshwarmurali/Documents/GitHub/DesignWithK/docs/APP_STORE_RELEASE.md).

## Verification Completed

- `npm run typecheck`
- `npx expo export --platform ios --output-dir dist-ios`

## Current MVP Limitations

- Manual room tracing is implemented; AI room detection is not yet included.
- The 3D scene uses placeholder geometries, not production USDZ/GLB assets.
- AR preview is intentionally deferred to a later phase or a custom native build.
- Floor plan crop/contrast enhancement is still lightweight and should be expanded in Phase 2.

## Next Suggested Steps

1. Add real Supabase auth + table wiring using the included schema.
2. Replace placeholder furniture with curated USDZ/GLB assets.
3. Add image cropping/contrast tools and room-handle editing.
4. Introduce AR preview in a native-capable follow-up build.
