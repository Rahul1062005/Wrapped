# Cross-Platform Packaging Guide (Phase 4)

Because Wrapped uses Next.js App Router server routes (`/api/*`), SSR pages (`/title/[id]`, `/share/[token]`), and HTTP-only session cookies, the cleanest way to ship native apps across **Windows, macOS, and Android** is to deploy the web app once (e.g. Vercel + Supabase) and wrap the live HTTPS URL.

---

## 1. Prerequisites (Complete Phase 3 First)

1. Create a Supabase project and run [`supabase/schema.sql`](../supabase/schema.sql).
2. Migrate local data if needed:
   ```bash
   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/migrate-to-supabase.mjs
   ```
3. Deploy the Next.js app (e.g. Vercel) with:
   - `WRAPPED_AUTH_SECRET` (long random string)
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - Optional: `TMDB_API_KEY`, `RAWG_API_KEY`
4. Verify your deployed HTTPS URL works on mobile and desktop browsers (including `/share/[token]`).

---

## 2. Desktop App — Windows `.exe` & macOS `.dmg`

### Recommended: Tauri (lightweight, ~10 MB)
- Uses the OS WebView instead of bundling Chromium.
- Requires Rust toolchain (`rustup`).

```bash
npm install -D @tauri-apps/cli
npx tauri init
```

In `src-tauri/tauri.conf.json`, point `build.frontendDist` / window URL to your deployed HTTPS URL (e.g. `https://your-wrapped-app.vercel.app`), set app icon from `public/icon.svg`, then build:

```bash
npx tauri build
```

- On Windows: outputs `.exe` / `.msi` installer in `src-tauri/target/release/bundle/`.
- On macOS: outputs `.dmg` / `.app` in `src-tauri/target/release/bundle/`.

### Alternative: Electron (no Rust required)
- Bundles Chromium (~150 MB), fast to configure with JavaScript only.
- Use `electron-builder` pointing a `BrowserWindow` at your deployed HTTPS URL.

---

## 3. Android App — `.apk` via Capacitor

```bash
npm install @capacitor/core @capacitor/android
npm install -D @capacitor/cli
npx cap init Wrapped com.wrapped.app --web-dir public
```

In `capacitor.config.ts`, configure the live server URL:

```ts
server: {
  url: "https://your-wrapped-app.vercel.app",
  cleartext: false,
}
```

Add Android platform and open in Android Studio to generate a signed `.apk` / `.aab`:

```bash
npx cap add android
npx cap open android
```

---

## 4. Zero-Install Option (Works Today)

Wrapped already includes [`public/manifest.json`](../public/manifest.json) and mobile viewport metadata, so users can install it as a PWA today via **Add to Home Screen** (Android Chrome / iOS Safari) or **Install App** (Edge / Chrome on desktop).
