# Bank PO Ledger — PWA deployment

This project is configured as an installable Progressive Web App. The same web app remains available in Chrome/Edge and can be installed on Android/iOS/desktop when the browser supports PWA installation.

## Deploy

1. Replace the files in your existing GitHub/Vercel project with this project.
2. Deploy a new **Production** deployment on Vercel.
3. Open the exact production URL in Chrome over HTTPS.
4. If you previously opened the old version, remove the old service worker once:
   - Desktop Chrome: DevTools → Application → Service Workers → Unregister.
   - Then Application → Storage → Clear site data.
   - Reload the production URL.
5. In DevTools → Application → Manifest, verify that Bank PO Ledger is detected and the 192×192 and 512×512 icons load.
6. In DevTools → Application → Service Workers, verify `/service-worker.js` is registered and activated.
7. On Android Chrome, use the browser menu → **Install app** when Chrome offers it. On desktop Chrome/Edge, use the install icon in the address bar or the browser menu.

## Important

A website cannot force the browser to install itself. The browser controls whether the native installation prompt is offered. The project therefore includes both the standard PWA configuration and an in-app install button that uses `beforeinstallprompt` when Chrome makes it available.

The app continues to use the same Supabase Auth/database backend as the web version.
