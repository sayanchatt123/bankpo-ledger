# Bank PO Ledger — Deployment Checklist

## 1. Supabase

The project now uses Supabase Auth + Database as the source of truth.

Run the existing table/RLS SQL you were given, then run:

    supabase/enable-realtime.sql

This enables live updates between the web app and installed PWA.

In Supabase:
- Authentication → URL Configuration
- Site URL: your production Vercel URL
- Redirect URLs: your production Vercel URL plus `/**` if desired

Example:
`https://your-project.vercel.app/`

## 2. Vercel environment variables

Add these in Vercel → Project → Settings → Environment Variables:

- `REACT_APP_SUPABASE_URL`
- `REACT_APP_SUPABASE_ANON_KEY`

Use the Supabase Project URL and the browser-safe anon/publishable key. Do NOT put the service_role key in Vercel.

Enable them for Production (and Preview if you want).

After changing environment variables, redeploy.

## 3. Authentication

The app now shows a sign-in/create-account screen when there is no Supabase session.

If Supabase email confirmation is enabled, a new user must confirm their email before signing in.

## 4. PWA

The app now contains:
- `public/manifest.json`
- `public/icon-192.png`
- `public/icon-512.png`
- `public/service-worker.js`
- manifest + icon links in `public/index.html`

After deployment:
1. Open the HTTPS Vercel URL in Chrome.
2. DevTools → Application → Manifest should show Bank PO Ledger.
3. DevTools → Application → Service Workers should show `/service-worker.js`.
4. Chrome should offer Install app when installability requirements are met.

If an older version was previously installed/tested, remove the old service worker/site data and reload once.

## 5. Cross-device sync

Use the same Bank PO Ledger account on both devices.

All four datasets are synced through Supabase:
- Daily routine → `daily_data`
- Syllabus → `topic_status`
- Weekly scorecards → `scorecards`
- Notes → `notes`

The app also subscribes to Supabase Realtime, so changes made on one device are pushed to the other open device.

## 6. Existing local data

On the first login for an account whose cloud tables are empty, the app attempts to migrate the old localStorage data into Supabase.

It does not delete the old localStorage data.
