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

- **Phase 2 — Live Media APIs, `+` Search Modal & Full Title Detail Page** *(Completed)*
  - Clicking any `+` Add Title tile opens a live search modal (plus a manual-entry option and Rewatch/Replay tagging when enabled in Settings)
  - Live external API integrations:
    - **TMDB** (when `TMDB_API_KEY` is set) or zero-key **IMDb + Wikipedia / TVMaze** fallback for Movies, Series, and K-Dramas
    - **AniList** (primary) with **Jikan (MyAnimeList)** fallback for Anime (zero API key required)
    - **RAWG** (when `RAWG_API_KEY` is set) or zero-key **Steam Store** fallback for Games
  - Auto-populates posters, release years, genres, synopses, cast & credits with actor photos, and YouTube trailer links
  - Full Title Detail Page (`/title/[id]`) with cast/credits cards, inline YouTube trailer preview + theater modal, custom trailer link editor, item removal, and *"More in [Section]"* row

- **Phase 3 — Cloud Database, Public Sharing & Power Features** *(Completed)*
  - Read-only shareable Wrapped links per user/year (`/share/[token]`) with link creation, copy, preview, and revocation
  - Live **Supabase / PostgreSQL** backend ([`supabase/schema.sql`](supabase/schema.sql), `sb_secret_...` compatible) with local JSON fallback & [`scripts/migrate-to-supabase.mjs`](scripts/migrate-to-supabase.mjs)
  - **Ratings (1–10) & Picks of the Year** crown badges (1 per category/year)
  - **Wrapped Stats & downloadable PNG Story Card** (`1080×1920`)
  - **Archive Search, Genre/Type Filters & Sort** (`Rank`, `Highest Rated`, `Newest`, `Release Year`, `A–Z`)
  - **Drag-and-Drop Ranking** inside sections (plus mobile `←`/`→` reorder buttons)
  - **Zero-key Console Games** fallback via Wikipedia (merged with Steam Store results)
  - **Custom Sections & Rename** (default section renaming + custom colored lists)
  - **Multi-Year Comparison** modal (`Stats`, category bars, top picks side-by-side)
  - **Import / Export Backup** (JSON backup, CSV spreadsheet, and Letterboxd CSV movies import)
  - **Watched With / Memory Tag** (preset chips + custom memory tag per title)
  - **Quick Keyboard Shortcuts** (`/` search, `←`/`→` switch categories, `Esc` close modals)
  - **Surprise Me / Random Pick** modal with year & rating/pick filters
  - **Letterboxd-style Public Profile (`/u/[handle]`)** with `@handle`, bio, public/private toggle, All-Time Picks, year tabs, followers/following
  - **Friends & Direct Messages** (search & follow friends, friend activity feed, and 1-on-1 DMs with unread badge)

- **Phase 4 — Cross-Platform Packaging (Windows, macOS & Android)** *(Documented)*
  - See [`docs/PACKAGING.md`](docs/PACKAGING.md) for Tauri / Electron desktop builds and Capacitor Android `.apk` setup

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

### Optional API Keys (`.env.local`)

Wrapped works immediately with zero API keys using IMDb + Wikipedia (Movies), TVMaze (Series & K-Dramas), AniList / Jikan (Anime), and Steam (Games). To unlock richest TMDB actor headshots, YouTube trailers, and RAWG console game metadata, copy `.env.example` to `.env.local` and fill in:

```env
TMDB_API_KEY=your_tmdb_api_key
RAWG_API_KEY=your_rawg_api_key
WRAPPED_AUTH_SECRET=your_random_secret
```
