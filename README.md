<div align="center">

<img src="public/icon-192.png" alt="Wrapped Logo" width="88" height="88" />

# Wrapped

**Your personal, multi-user Year-in-Review Media Archive**  
*Curate every **Movie, Series, K-Drama, Anime, and Game** you loved — year by year, with friends.*

<p>
  <a href="https://wrapped-sandy-xi.vercel.app"><strong>🌐 Open Live App</strong></a>
  &nbsp;·&nbsp;
  <a href="https://wrapped-sandy-xi.vercel.app/download"><strong>⬇️ Download Apps (.exe / .dmg / .apk)</strong></a>
  &nbsp;·&nbsp;
  <a href="https://github.com/Rahul1062005/Wrapped/releases/latest"><strong>📦 Latest Release</strong></a>
</p>

<p>
  <img src="https://img.shields.io/badge/Next.js-15-000000?style=flat-square&logo=next.js&logoColor=white" alt="Next.js 15" />
  <img src="https://img.shields.io/badge/React-19-20232a?style=flat-square&logo=react&logoColor=61dafb" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5.8-3178c6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Supabase-Postgres-181818?style=flat-square&logo=supabase&logoColor=3ecf8e" alt="Supabase" />
  <img src="https://img.shields.io/badge/Deployed-Vercel_(bom1)-000000?style=flat-square&logo=vercel&logoColor=white" alt="Vercel" />
  <img src="https://img.shields.io/badge/Platforms-Web_%7C_Win_%7C_Mac_%7C_Android-e07a4b?style=flat-square" alt="Cross-Platform" />
</p>

</div>

---

## ⬇️ Download Native Installers

All installers connect live to **[wrapped-sandy-xi.vercel.app](https://wrapped-sandy-xi.vercel.app)** — so new features and fixes appear **automatically** without re-downloading.

| Platform | Installer | Highlights |
| --- | --- | --- |
| **Windows PC** | [`Wrapped-Setup.exe`](https://github.com/Rahul1062005/Wrapped/releases/latest/download/Wrapped-Setup.exe) | 64-bit NSIS installer, Start Menu & desktop shortcut, native notifications |
| **macOS (Apple Silicon)** | [`Wrapped-arm64.dmg`](https://github.com/Rahul1062005/Wrapped/releases/latest/download/Wrapped-arm64.dmg) | M1 / M2 / M3 / M4 Mac installer |
| **macOS (Intel)** | [`Wrapped-x64.dmg`](https://github.com/Rahul1062005/Wrapped/releases/latest/download/Wrapped-x64.dmg) | Intel Mac installer |
| **Android** | [`Wrapped.apk`](https://github.com/Rahul1062005/Wrapped/releases/latest/download/Wrapped.apk) | Lightweight Chrome TWA — Google Sign-In & background Accept/Decline notifications |
| **iPhone / iPad** | [Safari PWA](https://wrapped-sandy-xi.vercel.app) | Open in Safari → **Share → Add to Home Screen** (icon + push notifications) |

> **Full download page:** **[wrapped-sandy-xi.vercel.app/download](https://wrapped-sandy-xi.vercel.app/download)**  
> *Note for unsigned personal builds:* On Windows SmartScreen click **More info → Run anyway**; on Mac right-click **Open** the first time; on Android allow **Install unknown apps**.

---

## ✨ Features

### 🎬 Personal Year-in-Review Archive
- **5 Built-In Categories:** `Movies`, `Series`, `K-Dramas`, `Anime`, and `Games` — with year-by-year archives you can switch between or compare side by side.
- **Custom Sections & Themes:** Rename sections, create custom colored lists, toggle Dark/Light mode, and choose from 4 curated palettes (`Warm Umber`, `Velvet Burgundy`, `Forest Pine`, `Charcoal Plum`).
- **Editorial Design:** Animated brand splash screen, interactive cursor-following dot grid, modal scroll locking, exact back-state restore, and mobile-first responsive polish.

### 🔎 Zero-Key Live Media Discovery
Works out of the box with **zero API keys required** (plus optional TMDB & RAWG upgrades):
- **Movies:** IMDb Suggestions + Wikipedia summary *(upgrades to TMDB when `TMDB_API_KEY` is set)*
- **Series & K-Dramas:** TVMaze *(Korean filter for K-Dramas)*
- **Anime:** AniList GraphQL *(Jikan / MyAnimeList fallback)*
- **Games:** Steam Store + Wikipedia Video Games *(upgrades to RAWG when `RAWG_API_KEY` is set)*
- **Auto Trailers & Rich Title Pages (`/title/[id]`):** Inline YouTube trailer player + theater modal, cast/credits cards, synopsis, rewatch tagging, personal notes, and **Memory Tags** (*"In theatres with friends"*, *"Solo midnight watch"*, etc.).

### 🏆 Rankings, Awards, Stats & Fun
- **Ratings (1–10) & Picks of the Year:** Crown one top pick per category/year with glowing golden poster badges.
- **Drag-and-Drop Ranking:** Reorder titles inside any section (plus mobile `←`/`→` buttons).
- **Personal Awards:** Oscars-style awards for each year (*Best Soundtrack*, *Best Plot Twist*, *Best Boss Fight*, or custom awards).
- **Wrapped Stats & Story Card:** Category breakdown, top genres/creators, and one-click **`1080×1920` PNG story card** export.
- **Surprise Me Deck:** Decelerating 3D fanned card-shuffle & flip animation that picks something from your archive.
- **Multi-Year Comparison & Shortcuts:** Compare any two years side by side, search/filter/sort instantly, and navigate with `/` (search), `←`/`→` (categories), and `Esc` (close modals).
- **Backup & Import:** Export/import JSON backups, CSV spreadsheets, and **Letterboxd CSV** movie logs.

### 👥 Social Profiles, Friends, Chat & Native Notifications
- **Google OAuth 2.0 + Email/Phone Auth:** One-tap **Continue with Google** (auto-links matching email accounts) or classic email/phone + password with 30-day persistent sessions.
- **Letterboxd-Style Public Profiles (`/u/[handle]`):** Custom avatar upload, bio, `@handle`, public/private toggle, All-Time Picks, awards, and **% Taste Match** compatibility score.
- **Friend Requests (Accept / Decline):** Send, cancel, accept, or decline requests from `/profile` or `/u/[handle]`, plus friend activity feed and mutual friends list.
- **1-on-1 Direct Messages:** Live-updating chat inbox right inside `/profile` with unread badges.
- **Native Web Push Notifications:** Real pop-up alerts on **Windows, Mac, Android, and iPhone PWA** even when the app is closed — including **interactive `Accept` / `Decline` buttons** directly inside friend request notifications!
- **Read-Only Share Links (`/share/[token]`):** Share any single year privately without exposing account info.

---

## 🛠️ Tech Stack & Architecture

| Layer | Technology |
| --- | --- |
| **Web App** | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4 |
| **Database** | Supabase PostgreSQL (RLS enabled, `sb_secret_` server-side adapter) + local JSON fallback |
| **Hosting & Speed** | Vercel (`bom1` Mumbai Functions colocated next to Supabase `ap-south-1` for low latency) |
| **Auth** | Google OAuth 2.0 (CSRF state cookie) + `scrypt` password hashing + HMAC-SHA256 HTTP-only sessions |
| **Notifications** | Web Push API (`web-push` + VAPID) + Service Worker (`public/sw.js`) |
| **Desktop Apps** | Electron + `electron-builder` (`.exe` NSIS & `.dmg` arm64/x64) |
| **Android App** | Chrome Trusted Web Activity (`androidbrowserhelper:2.5.0`) |
| **CI / Releases** | GitHub Actions ([`build-installers.yml`](.github/workflows/build-installers.yml)) → automated GitHub Releases |

---

## 📁 Project Structure

```text
├── src/
│   ├── app/
│   │   ├── api/            # Auth (email + Google), items, media, friends, DMs, push, awards, import/export
│   │   ├── download/       # Official installers download page (/download)
│   │   ├── profile/        # Full-page Profile Hub (/profile)
│   │   ├── share/[token]/  # Read-only single-year share links
│   │   ├── title/[id]/     # Full title detail page + trailer viewer
│   │   └── u/[handle]/     # Public friend profiles + Taste Match %
│   ├── components/         # Dashboard, modals, SplashScreen, Stats, Surprise Me, Push card
│   ├── hooks/              # Body scroll lock & UI utilities
│   └── lib/                # Dual-mode DB, social DB, media providers, auth, catalog, Web Push
├── desktop/                # Electron wrapper for Windows (.exe) & macOS (.dmg)
├── android-twa/            # Minimal Android Trusted Web Activity project (.apk)
├── public/                 # PWA manifest, service worker (sw.js), crisp PNG icons
├── supabase/schema.sql     # Complete PostgreSQL schema & RLS policies
└── .github/workflows/      # Cloud build pipeline for all native installers
```

---

## 💻 Running Locally

```bash
git clone https://github.com/Rahul1062005/Wrapped.git
cd Wrapped
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Without cloud env vars, Wrapped runs locally using a JSON file fallback (`.data/wrapped-db.json`).

### Environment Variables (`.env.local`)

```env
# Required for production
WRAPPED_AUTH_SECRET=your_random_32_byte_secret
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_supabase_secret_key

# Google Sign-In (optional)
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret

# Web Push Notifications (optional)
VAPID_PUBLIC_KEY=your_vapid_public_key
VAPID_PRIVATE_KEY=your_vapid_private_key

# Enhanced Media Metadata (optional)
TMDB_API_KEY=your_tmdb_api_key
RAWG_API_KEY=your_rawg_api_key
```

---

<div align="center">

Built with care by **[Rahul](https://github.com/Rahul1062005)** · Live at **[wrapped-sandy-xi.vercel.app](https://wrapped-sandy-xi.vercel.app)**

</div>
