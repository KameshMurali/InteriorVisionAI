# Supabase Setup Guide

## 1. Create the Project

1. Create a new Supabase project.
2. Open SQL Editor.
3. Run the schema from [supabase/schema.sql](/Users/kameshwarmurali/Documents/GitHub/DesignWithK/supabase/schema.sql).

## 2. Create Storage Buckets

Create these buckets:

- `project-assets`
- `material-textures`
- `thumbnails`

Keep `project-assets` private if you do not want public floor plan URLs. The current MVP service uses `getPublicUrl`, so either keep it public for now or update the storage service to generate signed URLs.

## 3. Configure Env Vars

Set:

```env
EXPO_PUBLIC_USE_SUPABASE=true
EXPO_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

## 4. Auth Settings

- Enable email/password auth.
- Configure a password reset redirect URL if needed.
- For production, set your app deep-link scheme to `interiorvisionai://`.

## 5. Security Checklist

- Keep the anon key only in public client config.
- Do not place service-role keys in the app.
- Confirm RLS is enabled on every table.
- Test that one user cannot read another user's projects.
- Add file size limits and MIME checks in Edge Functions if uploads move beyond MVP scale.

## 6. Suggested Improvements After MVP

- Move export generation to an Edge Function for richer PDFs.
- Add signed upload URLs for large assets.
- Add a `project_snapshots` table for version history.
- Add sync conflict handling between local drafts and cloud state.
