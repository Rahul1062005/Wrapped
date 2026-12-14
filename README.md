# Wrapped

A personal, multi-user **Year-in-Review Media Archive** across **Movies, Series, K-Dramas, Anime, and Games** — built with an editorial dark-first design, customizable themes, year-by-year archives, and mobile-first responsiveness.

---

## Phased Development Roadmap

- **Phase 1 — Foundation, Auth, Themes & Dashboard Shell** *(Completed)*
  - Editorial UI & interactive cursor-following dot-grid background with Dark Mode & Light Mode
  - 4 curated background color palettes (`Warm Umber`, `Velvet Burgundy`, `Forest Pine`, `Charcoal Plum`)
  - Split-screen login & sign-up experience with Email or Phone + Password (no OTP), personalized display name (*"What should we call you?"*), and persistent 30-day sessions
  - Year-wise archive switcher (create & switch between any Wrapped year)
  - 5 media categories (`Movies`, `Series`, `K-Dramas`, `Anime`, `Games`) with colored accordion sections, luminous hover animations, and empty `+` Add Tiles
  - Settings drawer to toggle which categories and sections appear on the main screen, plus an **Include Rewatches & Replays** toggle
  - Mobile-first layout & PWA manifest

- **Phase 2 — Live Media APIs, `+` Search Modal & Full Title Detail Page** *(Up Next)*
  - Search & add titles from live external APIs:
    - **TMDB** for Movies, Series, and K-Dramas
    - **Jikan / AniList** for Anime
    - **RAWG** for Video Games
  - Auto-populate posters, release years, genres, synopses, cast & credits with actor photos, and YouTube trailer links
  - Full Title Detail Page with theater trailer modal, cast grid, and *"More in [Section]"* row

- **Phase 3 — Cloud Database & Public Sharing**
  - Cloud database backend (Supabase / PostgreSQL) for multi-device sync
  - Optional read-only shareable Wrapped links per user/year

- **Phase 4 — Cross-Platform Packaging (Windows, macOS & Android)**
  - Desktop app packaging (Windows `.exe` & macOS `.dmg` via Electron/Tauri)
  - Android `.apk` / mobile wrapper via Capacitor

---

## Tech Stack

- **Framework:** Next.js 15 (App Router), React 19, TypeScript
- **Styling:** Tailwind CSS v4 + CSS Theme Variables
- **Auth & Sessions:** `scrypt` password hashing + HMAC-SHA256 signed HTTP-only cookies
- **Icons:** Lucide React

---

## Getting Started Locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser (or mobile device on the same network).
