import type {
  CastMember,
  CategoryId,
  MediaDetailsPayload,
  MediaSearchResult,
  MediaSource,
} from "./types";

const TMDB_BASE = "https://api.themoviedb.org/3";
const TMDB_POSTER = "https://image.tmdb.org/t/p/w500";
const TMDB_BACKDROP = "https://image.tmdb.org/t/p/w1280";
const TMDB_PROFILE = "https://image.tmdb.org/t/p/w185";

export function extractYoutubeId(urlOrId?: string | null): string | null {
  if (!urlOrId) return null;
  const trimmed = urlOrId.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  try {
    const u = new URL(trimmed);
    if (u.hostname.includes("youtu.be")) {
      const id = u.pathname.replace("/", "").slice(0, 11);
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    const v = u.searchParams.get("v");
    if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
    const match = u.pathname.match(/\/(?:embed|shorts|v)\/([a-zA-Z0-9_-]{11})/);
    if (match) return match[1];
  } catch {
    return null;
  }
  return null;
}

function stripHtml(html?: string | null): string {
  if (!html) return "";
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

const LANGUAGE_MAP: Record<string, string> = {
  en: "English",
  hi: "Hindi",
  ko: "Korean",
  ja: "Japanese",
  ta: "Tamil",
  te: "Telugu",
  ml: "Malayalam",
  es: "Spanish",
  fr: "French",
  de: "German",
  zh: "Chinese",
};

function formatLang(code?: string, fallbackName?: string): string | undefined {
  if (fallbackName) return fallbackName;
  if (!code) return undefined;
  return LANGUAGE_MAP[code.toLowerCase()] ?? code.toUpperCase();
}

/* -------------------------------------------------------------------------- */
/*                                   SEARCH                                   */
/* -------------------------------------------------------------------------- */

export async function searchMedia(
  category: CategoryId,
  query: string
): Promise<MediaSearchResult[]> {
  const q = query.trim();
  if (!q) return [];

  const tmdbKey = process.env.TMDB_API_KEY?.trim();
  const rawgKey = process.env.RAWG_API_KEY?.trim();

  if (category === "movies") {
    if (tmdbKey) return searchTmdbMovies(q, tmdbKey);
    const imdbResults = await searchImdbMovies(q);
    if (imdbResults.length > 0) return imdbResults;
    return searchItunesMovies(q);
  }

  if (category === "series" || category === "kdramas") {
    if (tmdbKey) return searchTmdbTv(q, tmdbKey, category === "kdramas");
    return searchTvmaze(q, category === "kdramas");
  }

  if (category === "anime") {
    const anilistResults = await searchAnilistAnime(q);
    if (anilistResults.length > 0) return anilistResults;
    return searchJikanAnime(q);
  }

  if (category === "games") {
    if (rawgKey) return searchRawgGames(q, rawgKey);
    const [steamResults, wikiResults] = await Promise.all([
      searchSteamGames(q),
      searchWikipediaGames(q),
    ]);
    const seen = new Set(
      steamResults.map((r) => r.title.toLowerCase().replace(/[^a-z0-9]/g, ""))
    );
    const merged = [...steamResults];
    for (const w of wikiResults) {
      const key = w.title.toLowerCase().replace(/[^a-z0-9]/g, "");
      if (!seen.has(key)) {
        seen.add(key);
        merged.push(w);
      }
    }
    return merged.slice(0, 12);
  }

  return [];
}

async function searchTmdbMovies(
  q: string,
  apiKey: string
): Promise<MediaSearchResult[]> {
  const res = await fetch(
    `${TMDB_BASE}/search/movie?api_key=${encodeURIComponent(
      apiKey
    )}&query=${encodeURIComponent(q)}&include_adult=false`,
    { next: { revalidate: 300 } }
  );
  if (!res.ok) return searchImdbMovies(q);

  const data = (await res.json()) as {
    results?: Array<{
      id: number;
      title: string;
      release_date?: string;
      poster_path?: string | null;
      original_language?: string;
    }>;
  };

  return (data.results ?? []).slice(0, 12).map((m) => ({
    externalId: String(m.id),
    source: "tmdb",
    title: m.title,
    releaseYear: m.release_date?.slice(0, 4) || "—",
    posterUrl: m.poster_path ? `${TMDB_POSTER}${m.poster_path}` : null,
    subtitle: formatLang(m.original_language),
  }));
}

async function searchImdbMovies(q: string): Promise<MediaSearchResult[]> {
  const normalized = q.trim().toLowerCase();
  if (!normalized) return [];

  const firstMatch = normalized.match(/[a-z0-9]/);
  const firstChar = firstMatch ? firstMatch[0] : "_";
  const slug = normalized.replace(/\s+/g, "_");

  try {
    const res = await fetch(
      `https://v3.sg.media-imdb.com/suggestion/${encodeURIComponent(
        firstChar
      )}/${encodeURIComponent(slug)}.json`,
      { next: { revalidate: 300 } }
    );
    if (!res.ok) return [];

    const data = (await res.json()) as {
      d?: Array<{
        id: string;
        l: string;
        q?: string;
        qid?: string;
        y?: number;
        s?: string;
        i?: { imageUrl?: string };
      }>;
    };

    const raw = (data.d ?? []).filter((entry) => entry.id?.startsWith("tt"));
    const movies = raw.filter(
      (entry) =>
        entry.qid === "movie" ||
        entry.qid === "tvMovie" ||
        entry.q === "feature" ||
        entry.q === "TV movie"
    );
    const chosen = movies.length > 0 ? movies : raw;

    return chosen.slice(0, 12).map((m) => ({
      externalId: m.id,
      source: "imdb",
      title: m.l,
      releaseYear: m.y ? String(m.y) : "—",
      posterUrl: m.i?.imageUrl ?? null,
      subtitle: m.s || (m.q === "feature" ? "Movie" : m.q),
    }));
  } catch {
    return [];
  }
}

async function searchItunesMovies(q: string): Promise<MediaSearchResult[]> {
  const res = await fetch(
    `https://itunes.apple.com/search?term=${encodeURIComponent(
      q
    )}&media=movie&limit=12`,
    { next: { revalidate: 300 } }
  );
  if (!res.ok) return [];

  const data = (await res.json()) as {
    results?: Array<{
      trackId: number;
      trackName: string;
      releaseDate?: string;
      artworkUrl100?: string;
      primaryGenreName?: string;
      artistName?: string;
    }>;
  };

  return (data.results ?? []).map((m) => ({
    externalId: String(m.trackId),
    source: "itunes",
    title: m.trackName,
    releaseYear: m.releaseDate?.slice(0, 4) || "—",
    posterUrl: m.artworkUrl100
      ? m.artworkUrl100.replace("100x100bb", "600x900bb")
      : null,
    subtitle: [m.primaryGenreName, m.artistName].filter(Boolean).join(" · "),
    genres: m.primaryGenreName ? [m.primaryGenreName] : [],
  }));
}

async function searchTmdbTv(
  q: string,
  apiKey: string,
  koreanOnly: boolean
): Promise<MediaSearchResult[]> {
  const res = await fetch(
    `${TMDB_BASE}/search/tv?api_key=${encodeURIComponent(
      apiKey
    )}&query=${encodeURIComponent(q)}&include_adult=false`,
    { next: { revalidate: 300 } }
  );
  if (!res.ok) return searchTvmaze(q, koreanOnly);

  const data = (await res.json()) as {
    results?: Array<{
      id: number;
      name: string;
      first_air_date?: string;
      poster_path?: string | null;
      original_language?: string;
      origin_country?: string[];
    }>;
  };

  let items = data.results ?? [];
  if (koreanOnly) {
    const korean = items.filter(
      (s) =>
        s.original_language === "ko" || (s.origin_country ?? []).includes("KR")
    );
    if (korean.length > 0) items = korean;
  }

  return items.slice(0, 12).map((s) => ({
    externalId: String(s.id),
    source: "tmdb",
    title: s.name,
    releaseYear: s.first_air_date?.slice(0, 4) || "—",
    posterUrl: s.poster_path ? `${TMDB_POSTER}${s.poster_path}` : null,
    subtitle: formatLang(s.original_language),
  }));
}

async function searchTvmaze(
  q: string,
  koreanOnly: boolean
): Promise<MediaSearchResult[]> {
  const res = await fetch(
    `https://api.tvmaze.com/search/shows?q=${encodeURIComponent(q)}`,
    { next: { revalidate: 300 } }
  );
  if (!res.ok) return [];

  const data = (await res.json()) as Array<{
    show: {
      id: number;
      name: string;
      premiered?: string | null;
      language?: string | null;
      genres?: string[];
      image?: { medium?: string; original?: string } | null;
      network?: { country?: { code?: string } } | null;
      webChannel?: { country?: { code?: string } } | null;
    };
  }>;

  let shows = data.map((d) => d.show);
  if (koreanOnly) {
    const korean = shows.filter(
      (s) =>
        s.language === "Korean" ||
        s.network?.country?.code === "KR" ||
        s.webChannel?.country?.code === "KR"
    );
    if (korean.length > 0) shows = korean;
  }

  return shows.slice(0, 12).map((s) => ({
    externalId: String(s.id),
    source: "tvmaze",
    title: s.name,
    releaseYear: s.premiered?.slice(0, 4) || "—",
    posterUrl: s.image?.original || s.image?.medium || null,
    subtitle: [s.language, s.genres?.[0]].filter(Boolean).join(" · "),
    genres: s.genres ?? [],
  }));
}

async function searchAnilistAnime(q: string): Promise<MediaSearchResult[]> {
  const query = `query ($search: String) {
    Page(perPage: 12) {
      media(search: $search, type: ANIME, sort: SEARCH_MATCH) {
        id
        title { english romaji }
        seasonYear
        startDate { year }
        format
        genres
        coverImage { extraLarge large }
      }
    }
  }`;

  try {
    const res = await fetch("https://graphql.anilist.co", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ query, variables: { search: q } }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return [];

    const data = (await res.json()) as {
      data?: {
        Page?: {
          media?: Array<{
            id: number;
            title?: { english?: string | null; romaji?: string | null };
            seasonYear?: number | null;
            startDate?: { year?: number | null };
            format?: string | null;
            genres?: string[];
            coverImage?: { extraLarge?: string | null; large?: string | null };
          }>;
        };
      };
    };

    return (data.data?.Page?.media ?? []).map((a) => ({
      externalId: String(a.id),
      source: "anilist",
      title: a.title?.english || a.title?.romaji || "Untitled Anime",
      releaseYear: String(a.seasonYear || a.startDate?.year || "—"),
      posterUrl: a.coverImage?.extraLarge || a.coverImage?.large || null,
      subtitle: [a.format, a.genres?.[0]].filter(Boolean).join(" · "),
      genres: a.genres ?? [],
    }));
  } catch {
    return [];
  }
}

async function searchJikanAnime(q: string): Promise<MediaSearchResult[]> {
  const res = await fetch(
    `https://api.jikan.moe/v4/anime?q=${encodeURIComponent(q)}&limit=12`,
    { next: { revalidate: 300 } }
  );
  if (!res.ok) return [];

  const data = (await res.json()) as {
    data?: Array<{
      mal_id: number;
      title: string;
      title_english?: string | null;
      year?: number | null;
      aired?: { prop?: { from?: { year?: number | null } } };
      type?: string | null;
      images?: { jpg?: { large_image_url?: string; image_url?: string } };
      genres?: Array<{ name: string }>;
    }>;
  };

  return (data.data ?? []).map((a) => ({
    externalId: String(a.mal_id),
    source: "jikan",
    title: a.title_english || a.title,
    releaseYear: String(
      a.year || a.aired?.prop?.from?.year || "—"
    ),
    posterUrl:
      a.images?.jpg?.large_image_url || a.images?.jpg?.image_url || null,
    subtitle: [a.type, a.genres?.[0]?.name].filter(Boolean).join(" · "),
    genres: (a.genres ?? []).map((g) => g.name),
  }));
}

async function searchRawgGames(
  q: string,
  apiKey: string
): Promise<MediaSearchResult[]> {
  const res = await fetch(
    `https://api.rawg.io/api/games?key=${encodeURIComponent(
      apiKey
    )}&search=${encodeURIComponent(q)}&page_size=12`,
    { next: { revalidate: 300 } }
  );
  if (!res.ok) return searchSteamGames(q);

  const data = (await res.json()) as {
    results?: Array<{
      id: number;
      name: string;
      released?: string | null;
      background_image?: string | null;
      genres?: Array<{ name: string }>;
    }>;
  };

  return (data.results ?? []).map((g) => ({
    externalId: String(g.id),
    source: "rawg",
    title: g.name,
    releaseYear: g.released?.slice(0, 4) || "—",
    posterUrl: g.background_image || null,
    subtitle: g.genres?.[0]?.name || "Game",
    genres: (g.genres ?? []).map((x) => x.name),
  }));
}

async function searchSteamGames(q: string): Promise<MediaSearchResult[]> {
  const res = await fetch(
    `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(
      q
    )}&l=english&cc=US`,
    { next: { revalidate: 300 } }
  );
  if (!res.ok) return [];

  const data = (await res.json()) as {
    items?: Array<{
      id: number;
      name: string;
      tiny_image?: string;
    }>;
  };

  return (data.items ?? []).slice(0, 12).map((g) => ({
    externalId: String(g.id),
    source: "steam",
    title: g.name,
    releaseYear: "—",
    posterUrl: `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${g.id}/library_600x900_2x.jpg`,
    subtitle: "PC / Steam",
  }));
}

/* -------------------------------------------------------------------------- */
/*                                FULL DETAILS                                */
/* -------------------------------------------------------------------------- */

export async function findYoutubeTrailerId(
  title: string,
  releaseYear?: string,
  category?: CategoryId
): Promise<string | null> {
  const cleanTitle = title.trim();
  if (!cleanTitle) return null;

  const suffix = category === "games" ? "official trailer" : "official trailer";
  const yearPart =
    releaseYear && releaseYear !== "—" ? ` ${releaseYear.trim()}` : "";
  const query = `${cleanTitle}${yearPart} ${suffix}`;

  try {
    const res = await fetch(
      `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`,
      {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
          "Accept-Language": "en-US,en;q=0.9",
        },
        signal: AbortSignal.timeout(4500),
      }
    );
    if (!res.ok) return null;

    const html = await res.text();
    const re =
      /"videoRenderer":\{"videoId":"([a-zA-Z0-9_-]{11})".*?"title":\{"runs":\[\{"text":"([^"]+)"/g;
    const candidates = [...html.matchAll(re)].slice(0, 8).map((m) => ({
      id: m[1],
      title: m[2].toLowerCase(),
    }));
    if (candidates.length === 0) return null;

    const lowerTitle = cleanTitle.toLowerCase();
    const ranked = candidates.map((c, idx) => {
      let score = 0;
      if (c.title.includes(lowerTitle)) score += 3;
      if (c.title.includes("official trailer")) score += 4;
      else if (c.title.includes("trailer")) score += 2;
      else if (c.title.includes("teaser")) score += 1;
      if (c.title.includes("reaction") || c.title.includes("review")) score -= 4;
      if (c.title.includes("breakdown") || c.title.includes("ending explained"))
        score -= 4;
      return { ...c, score, idx };
    });

    ranked.sort((a, b) => b.score - a.score || a.idx - b.idx);
    return ranked[0]?.id ?? null;
  } catch {
    return null;
  }
}

export async function fetchMediaDetails(
  category: CategoryId,
  source: MediaSource,
  externalId: string
): Promise<MediaDetailsPayload | null> {
  const tmdbKey = process.env.TMDB_API_KEY?.trim();
  const rawgKey = process.env.RAWG_API_KEY?.trim();

  let details: MediaDetailsPayload | null = null;

  if (source === "tmdb" && tmdbKey) {
    details =
      category === "movies"
        ? await fetchTmdbMovieDetails(externalId, tmdbKey)
        : await fetchTmdbTvDetails(externalId, tmdbKey);
  } else if (source === "imdb") {
    details = await fetchImdbMovieDetails(externalId);
  } else if (source === "itunes") {
    details = await fetchItunesMovieDetails(externalId);
  } else if (source === "tvmaze") {
    details = await fetchTvmazeDetails(externalId);
  } else if (source === "anilist") {
    details = await fetchAnilistDetails(externalId);
  } else if (source === "jikan") {
    details = await fetchJikanDetails(externalId);
  } else if (source === "rawg" && rawgKey) {
    details = await fetchRawgDetails(externalId, rawgKey);
  } else if (source === "steam") {
    details = await fetchSteamDetails(externalId);
  } else if (source === "wikipedia") {
    details = await fetchWikipediaGameDetails(externalId);
  }

  if (details && !details.trailerYoutubeId) {
    const ytId = await findYoutubeTrailerId(
      details.title,
      details.releaseYear,
      category
    );
    if (ytId) {
      details.trailerYoutubeId = ytId;
      details.trailerUrl = `https://www.youtube.com/watch?v=${ytId}`;
    }
  }

  return details;
}

async function fetchTmdbMovieDetails(
  id: string,
  apiKey: string
): Promise<MediaDetailsPayload | null> {
  const res = await fetch(
    `${TMDB_BASE}/movie/${encodeURIComponent(
      id
    )}?api_key=${encodeURIComponent(apiKey)}&append_to_response=credits,videos`
  );
  if (!res.ok) return null;

  const m = (await res.json()) as {
    id: number;
    title: string;
    release_date?: string;
    overview?: string;
    poster_path?: string | null;
    backdrop_path?: string | null;
    original_language?: string;
    spoken_languages?: Array<{ english_name?: string }>;
    genres?: Array<{ name: string }>;
    credits?: {
      cast?: Array<{
        name: string;
        character?: string;
        profile_path?: string | null;
      }>;
      crew?: Array<{
        name: string;
        job?: string;
        profile_path?: string | null;
      }>;
    };
    videos?: {
      results?: Array<{
        key: string;
        site: string;
        type: string;
        official?: boolean;
      }>;
    };
  };

  const director = m.credits?.crew?.find((c) => c.job === "Director");
  const cast: CastMember[] = (m.credits?.cast ?? [])
    .slice(0, 6)
    .map((c, idx) => ({
      name: c.name,
      role: c.character || (idx === 0 ? "Lead" : "Cast"),
      imageUrl: c.profile_path ? `${TMDB_PROFILE}${c.profile_path}` : null,
    }));

  if (director && !cast.some((c) => c.name === director.name)) {
    cast.push({
      name: director.name,
      role: "Director",
      imageUrl: director.profile_path
        ? `${TMDB_PROFILE}${director.profile_path}`
        : null,
    });
  }

  const trailer =
    m.videos?.results?.find(
      (v) => v.site === "YouTube" && v.type === "Trailer" && v.official
    ) ??
    m.videos?.results?.find(
      (v) => v.site === "YouTube" && v.type === "Trailer"
    ) ??
    m.videos?.results?.find((v) => v.site === "YouTube");

  const genres = (m.genres ?? []).map((g) => g.name);

  return {
    externalId: String(m.id),
    source: "tmdb",
    title: m.title,
    releaseYear: m.release_date?.slice(0, 4) || "—",
    language: formatLang(
      m.original_language,
      m.spoken_languages?.[0]?.english_name
    ),
    subgenre: genres.slice(0, 2).join(" "),
    creator: director?.name,
    genres,
    synopsis: m.overview || "No synopsis available.",
    posterUrl: m.poster_path ? `${TMDB_POSTER}${m.poster_path}` : null,
    backdropUrl: m.backdrop_path ? `${TMDB_BACKDROP}${m.backdrop_path}` : null,
    cast,
    trailerYoutubeId: trailer?.key ?? null,
    trailerUrl: trailer?.key
      ? `https://www.youtube.com/watch?v=${trailer.key}`
      : null,
  };
}

async function fetchTmdbTvDetails(
  id: string,
  apiKey: string
): Promise<MediaDetailsPayload | null> {
  const res = await fetch(
    `${TMDB_BASE}/tv/${encodeURIComponent(id)}?api_key=${encodeURIComponent(
      apiKey
    )}&append_to_response=credits,videos`
  );
  if (!res.ok) return null;

  const s = (await res.json()) as {
    id: number;
    name: string;
    first_air_date?: string;
    overview?: string;
    poster_path?: string | null;
    backdrop_path?: string | null;
    original_language?: string;
    spoken_languages?: Array<{ english_name?: string }>;
    genres?: Array<{ name: string }>;
    created_by?: Array<{ name: string; profile_path?: string | null }>;
    credits?: {
      cast?: Array<{
        name: string;
        character?: string;
        profile_path?: string | null;
      }>;
    };
    videos?: {
      results?: Array<{
        key: string;
        site: string;
        type: string;
        official?: boolean;
      }>;
    };
  };

  const creator = s.created_by?.[0];
  const cast: CastMember[] = (s.credits?.cast ?? [])
    .slice(0, 6)
    .map((c, idx) => ({
      name: c.name,
      role: c.character || (idx === 0 ? "Lead" : "Cast"),
      imageUrl: c.profile_path ? `${TMDB_PROFILE}${c.profile_path}` : null,
    }));

  if (creator && !cast.some((c) => c.name === creator.name)) {
    cast.push({
      name: creator.name,
      role: "Creator",
      imageUrl: creator.profile_path
        ? `${TMDB_PROFILE}${creator.profile_path}`
        : null,
    });
  }

  const trailer =
    s.videos?.results?.find(
      (v) => v.site === "YouTube" && v.type === "Trailer" && v.official
    ) ??
    s.videos?.results?.find(
      (v) => v.site === "YouTube" && v.type === "Trailer"
    ) ??
    s.videos?.results?.find((v) => v.site === "YouTube");

  const genres = (s.genres ?? []).map((g) => g.name);

  return {
    externalId: String(s.id),
    source: "tmdb",
    title: s.name,
    releaseYear: s.first_air_date?.slice(0, 4) || "—",
    language: formatLang(
      s.original_language,
      s.spoken_languages?.[0]?.english_name
    ),
    subgenre: genres.slice(0, 2).join(" "),
    creator: creator?.name,
    genres,
    synopsis: s.overview || "No synopsis available.",
    posterUrl: s.poster_path ? `${TMDB_POSTER}${s.poster_path}` : null,
    backdropUrl: s.backdrop_path ? `${TMDB_BACKDROP}${s.backdrop_path}` : null,
    cast,
    trailerYoutubeId: trailer?.key ?? null,
    trailerUrl: trailer?.key
      ? `https://www.youtube.com/watch?v=${trailer.key}`
      : null,
  };
}

async function fetchImdbMovieDetails(
  id: string
): Promise<MediaDetailsPayload | null> {
  if (!/^tt\d+$/.test(id)) return null;

  const res = await fetch(
    `https://v3.sg.media-imdb.com/suggestion/t/${encodeURIComponent(id)}.json`,
    { next: { revalidate: 3600 } }
  );
  if (!res.ok) return null;

  const data = (await res.json()) as {
    d?: Array<{
      id: string;
      l: string;
      y?: number;
      s?: string;
      i?: { imageUrl?: string };
    }>;
  };

  const entry = data.d?.find((item) => item.id === id) ?? data.d?.[0];
  if (!entry) return null;

  const title = entry.l;
  const releaseYear = entry.y ? String(entry.y) : "—";
  const cast: CastMember[] = (entry.s ?? "")
    .split(",")
    .map((name) => name.trim())
    .filter(Boolean)
    .map((name, idx) => ({
      name,
      role: idx === 0 ? "Lead" : "Cast",
      imageUrl: null,
    }));

  let synopsis = "No synopsis available.";
  let creator: string | undefined;

  // Enrich synopsis & director from Wikipedia when available
  try {
    const searchQuery =
      releaseYear !== "—" ? `${title} ${releaseYear} film` : `${title} film`;
    const wikiSearchRes = await fetch(
      `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
        searchQuery
      )}&format=json&srlimit=1`,
      { headers: { "User-Agent": "WrappedApp/0.1" } }
    );
    if (wikiSearchRes.ok) {
      const searchJson = (await wikiSearchRes.json()) as {
        query?: { search?: Array<{ title?: string }> };
      };
      const wikiTitle = searchJson.query?.search?.[0]?.title;
      const titleWord = title.toLowerCase().split(/\s+/).find((w) => w.length > 2);
      if (
        wikiTitle &&
        (!titleWord || wikiTitle.toLowerCase().includes(titleWord))
      ) {
        const sumRes = await fetch(
          `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(
            wikiTitle.replace(/\s+/g, "_")
          )}`,
          { headers: { "User-Agent": "WrappedApp/0.1" } }
        );
        if (sumRes.ok) {
          const sumJson = (await sumRes.json()) as { extract?: string };
          if (sumJson.extract?.trim()) {
            synopsis = sumJson.extract.trim();
            const dirMatch = synopsis.match(
              /directed by ([A-Z][A-Za-z .'-]+?)(?:,|;|\.| who | and (?:co-)?written| and produced| and edited| written | from | based )/
            );
            if (dirMatch?.[1]) {
              creator = dirMatch[1].trim();
              if (!cast.some((c) => c.name === creator)) {
                cast.push({ name: creator, role: "Director", imageUrl: null });
              }
            }
          }
        }
      }
    }
  } catch {
    // Keep IMDb metadata if Wikipedia lookup fails
  }

  return {
    externalId: entry.id,
    source: "imdb",
    title,
    releaseYear,
    creator,
    genres: [],
    synopsis,
    posterUrl: entry.i?.imageUrl ?? null,
    cast,
    trailerYoutubeId: null,
    trailerUrl: null,
  };
}

async function fetchItunesMovieDetails(
  id: string
): Promise<MediaDetailsPayload | null> {
  const res = await fetch(
    `https://itunes.apple.com/lookup?id=${encodeURIComponent(id)}`
  );
  if (!res.ok) return null;

  const data = (await res.json()) as {
    results?: Array<{
      trackId: number;
      trackName: string;
      releaseDate?: string;
      artworkUrl100?: string;
      primaryGenreName?: string;
      artistName?: string;
      longDescription?: string;
      shortDescription?: string;
    }>;
  };

  const m = data.results?.[0];
  if (!m) return null;

  const genres = m.primaryGenreName ? [m.primaryGenreName] : [];

  return {
    externalId: String(m.trackId),
    source: "itunes",
    title: m.trackName,
    releaseYear: m.releaseDate?.slice(0, 4) || "—",
    creator: m.artistName,
    genres,
    subgenre: genres[0],
    synopsis:
      m.longDescription || m.shortDescription || "No synopsis available.",
    posterUrl: m.artworkUrl100
      ? m.artworkUrl100.replace("100x100bb", "600x900bb")
      : null,
    cast: m.artistName ? [{ name: m.artistName, role: "Director" }] : [],
    trailerYoutubeId: null,
    trailerUrl: null,
  };
}

async function fetchTvmazeDetails(
  id: string
): Promise<MediaDetailsPayload | null> {
  const res = await fetch(
    `https://api.tvmaze.com/shows/${encodeURIComponent(id)}?embed=cast`
  );
  if (!res.ok) return null;

  const s = (await res.json()) as {
    id: number;
    name: string;
    premiered?: string | null;
    language?: string | null;
    genres?: string[];
    summary?: string | null;
    image?: { medium?: string; original?: string } | null;
    network?: { name?: string } | null;
    webChannel?: { name?: string } | null;
    _embedded?: {
      cast?: Array<{
        person: {
          name: string;
          image?: { medium?: string; original?: string } | null;
        };
        character?: { name?: string } | null;
      }>;
    };
  };

  const cast: CastMember[] = (s._embedded?.cast ?? [])
    .slice(0, 6)
    .map((entry) => ({
      name: entry.person.name,
      role: entry.character?.name || "Cast",
      imageUrl: entry.person.image?.medium || entry.person.image?.original || null,
    }));

  const genres = s.genres ?? [];
  const creator = s.network?.name || s.webChannel?.name || undefined;

  return {
    externalId: String(s.id),
    source: "tvmaze",
    title: s.name,
    releaseYear: s.premiered?.slice(0, 4) || "—",
    language: s.language || undefined,
    subgenre: genres.slice(0, 2).join(" "),
    creator,
    genres,
    synopsis: stripHtml(s.summary) || "No synopsis available.",
    posterUrl: s.image?.original || s.image?.medium || null,
    cast,
    trailerYoutubeId: null,
    trailerUrl: null,
  };
}

async function fetchAnilistDetails(
  id: string
): Promise<MediaDetailsPayload | null> {
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) return null;

  const query = `query ($id: Int) {
    Media(id: $id, type: ANIME) {
      id
      title { english romaji }
      seasonYear
      startDate { year }
      format
      genres
      description(asHtml: false)
      coverImage { extraLarge large }
      bannerImage
      studios(isMain: true) { nodes { name } }
      trailer { id site }
      characters(sort: [ROLE, RELEVANCE], perPage: 6) {
        edges {
          node { name { full } image { medium } }
          voiceActors(language: JAPANESE, sort: [RELEVANCE]) {
            name { full }
            image { medium }
          }
        }
      }
    }
  }`;

  try {
    const res = await fetch("https://graphql.anilist.co", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ query, variables: { id: numId } }),
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return null;

    const json = (await res.json()) as {
      data?: {
        Media?: {
          id: number;
          title?: { english?: string | null; romaji?: string | null };
          seasonYear?: number | null;
          startDate?: { year?: number | null };
          format?: string | null;
          genres?: string[];
          description?: string | null;
          coverImage?: { extraLarge?: string | null; large?: string | null };
          bannerImage?: string | null;
          studios?: { nodes?: Array<{ name?: string }> };
          trailer?: { id?: string | null; site?: string | null } | null;
          characters?: {
            edges?: Array<{
              node?: { name?: { full?: string }; image?: { medium?: string } };
              voiceActors?: Array<{
                name?: { full?: string };
                image?: { medium?: string };
              }>;
            }>;
          };
        };
      };
    };

    const a = json.data?.Media;
    if (!a) return null;

    const studio = a.studios?.nodes?.[0]?.name;
    const cast: CastMember[] = (a.characters?.edges ?? []).map((edge) => {
      const va = edge.voiceActors?.[0];
      const charName = edge.node?.name?.full || "Character";
      if (va?.name?.full) {
        return {
          name: va.name.full,
          role: charName,
          imageUrl: va.image?.medium || edge.node?.image?.medium || null,
        };
      }
      return {
        name: charName,
        role: "Character",
        imageUrl: edge.node?.image?.medium || null,
      };
    });

    if (studio && !cast.some((c) => c.name === studio)) {
      cast.push({ name: studio, role: "Studio", imageUrl: null });
    }

    const ytId =
      a.trailer?.site?.toLowerCase() === "youtube"
        ? extractYoutubeId(a.trailer.id)
        : null;

    return {
      externalId: String(a.id),
      source: "anilist",
      title: a.title?.english || a.title?.romaji || "Untitled Anime",
      releaseYear: String(a.seasonYear || a.startDate?.year || "—"),
      language: "Japanese",
      subgenre: a.format || a.genres?.[0],
      creator: studio,
      genres: a.genres ?? [],
      synopsis: stripHtml(a.description) || "No synopsis available.",
      posterUrl: a.coverImage?.extraLarge || a.coverImage?.large || null,
      backdropUrl: a.bannerImage || null,
      cast,
      trailerYoutubeId: ytId,
      trailerUrl: ytId ? `https://www.youtube.com/watch?v=${ytId}` : null,
    };
  } catch {
    return null;
  }
}

async function fetchJikanDetails(
  id: string
): Promise<MediaDetailsPayload | null> {
  const [fullRes, charRes] = await Promise.all([
    fetch(`https://api.jikan.moe/v4/anime/${encodeURIComponent(id)}/full`),
    fetch(
      `https://api.jikan.moe/v4/anime/${encodeURIComponent(id)}/characters`
    ),
  ]);

  if (!fullRes.ok) return null;

  const fullJson = (await fullRes.json()) as {
    data?: {
      mal_id: number;
      title: string;
      title_english?: string | null;
      year?: number | null;
      aired?: { prop?: { from?: { year?: number | null } } };
      synopsis?: string | null;
      images?: { jpg?: { large_image_url?: string; image_url?: string } };
      genres?: Array<{ name: string }>;
      studios?: Array<{ name: string }>;
      trailer?: {
        youtube_id?: string | null;
        url?: string | null;
        embed_url?: string | null;
      };
    };
  };

  const a = fullJson.data;
  if (!a) return null;

  const cast: CastMember[] = [];
  if (charRes.ok) {
    const charJson = (await charRes.json()) as {
      data?: Array<{
        role: string;
        character: {
          name: string;
          images?: { jpg?: { image_url?: string } };
        };
        voice_actors?: Array<{
          language: string;
          person: {
            name: string;
            images?: { jpg?: { image_url?: string } };
          };
        }>;
      }>;
    };

    for (const entry of (charJson.data ?? []).slice(0, 6)) {
      const jpVa =
        entry.voice_actors?.find((v) => v.language === "Japanese") ??
        entry.voice_actors?.[0];
      cast.push({
        name: jpVa?.person.name || entry.character.name,
        role: jpVa
          ? `Voice · ${entry.character.name}`
          : entry.role || "Character",
        imageUrl:
          jpVa?.person.images?.jpg?.image_url ||
          entry.character.images?.jpg?.image_url ||
          null,
      });
    }
  }

  const studio = a.studios?.[0]?.name;
  if (studio && cast.length < 6) {
    cast.push({ name: studio, role: "Studio" });
  }

  const youtubeId =
    a.trailer?.youtube_id ||
    extractYoutubeId(a.trailer?.url) ||
    extractYoutubeId(a.trailer?.embed_url);

  const genres = (a.genres ?? []).map((g) => g.name);

  return {
    externalId: String(a.mal_id),
    source: "jikan",
    title: a.title_english || a.title,
    releaseYear: String(
      a.year || a.aired?.prop?.from?.year || "—"
    ),
    language: "Japanese",
    subgenre: genres.slice(0, 2).join(" "),
    creator: studio,
    genres,
    synopsis: a.synopsis || "No synopsis available.",
    posterUrl:
      a.images?.jpg?.large_image_url || a.images?.jpg?.image_url || null,
    cast,
    trailerYoutubeId: youtubeId,
    trailerUrl: youtubeId
      ? `https://www.youtube.com/watch?v=${youtubeId}`
      : a.trailer?.url ?? null,
  };
}

async function searchWikipediaGames(q: string): Promise<MediaSearchResult[]> {
  try {
    const res = await fetch(
      `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
        `${q} video game`
      )}&format=json&srlimit=6`,
      {
        headers: { "User-Agent": "WrappedApp/0.1" },
        signal: AbortSignal.timeout(4500),
      }
    );
    if (!res.ok) return [];

    const data = (await res.json()) as {
      query?: { search?: Array<{ title?: string; snippet?: string }> };
    };
    const candidates = (data.query?.search ?? [])
      .map((s) => ({ title: s.title ?? "", snippet: stripHtml(s.snippet) }))
      .filter(
        (s) =>
          s.title &&
          !/^List of /i.test(s.title) &&
          !/\(disambiguation\)/i.test(s.title) &&
          /video game|game|action-adventure|role-playing|platformer|shooter|developed by|published by|nintendo|playstation|xbox/i.test(
            `${s.title} ${s.snippet}`
          )
      )
      .slice(0, 5);

    const summaries = await Promise.all(
      candidates.map(async (c): Promise<MediaSearchResult | null> => {
        try {
          const sumRes = await fetch(
            `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(
              c.title.replace(/\s+/g, "_")
            )}`,
            {
              headers: { "User-Agent": "WrappedApp/0.1" },
              signal: AbortSignal.timeout(3500),
            }
          );
          if (!sumRes.ok) return null;
          const sum = (await sumRes.json()) as {
            title?: string;
            description?: string;
            extract?: string;
            thumbnail?: { source?: string };
          };
          const desc = `${sum.description ?? ""} ${sum.extract ?? ""}`;
          if (!/video game|action|role-playing|platform|puzzle|shooter|strategy|racing|fighting|survival|adventure game/i.test(desc)) {
            return null;
          }
          const yearMatch = desc.match(/\b(19[7-9]\d|20[0-3]\d)\b/);
          const cleanTitle = (sum.title || c.title).replace(/\s*\([^)]*video game\)$/i, "").trim();
          return {
            externalId: c.title,
            source: "wikipedia",
            title: cleanTitle,
            releaseYear: yearMatch?.[1] ?? "—",
            posterUrl: sum.thumbnail?.source ?? null,
            subtitle: sum.description || "Console / Video Game",
          };
        } catch {
          return null;
        }
      })
    );

    return summaries.filter((s): s is MediaSearchResult => s !== null);
  } catch {
    return [];
  }
}

async function fetchWikipediaGameDetails(
  pageTitle: string
): Promise<MediaDetailsPayload | null> {
  try {
    const res = await fetch(
      `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(
        pageTitle.replace(/\s+/g, "_")
      )}`,
      {
        headers: { "User-Agent": "WrappedApp/0.1" },
        signal: AbortSignal.timeout(5000),
      }
    );
    if (!res.ok) return null;
    const sum = (await res.json()) as {
      title?: string;
      description?: string;
      extract?: string;
      thumbnail?: { source?: string };
      originalimage?: { source?: string };
    };
    const extract = sum.extract?.trim() || "No synopsis available.";
    const yearMatch = `${sum.description ?? ""} ${extract}`.match(
      /\b(19[7-9]\d|20[0-3]\d)\b/
    );
    const devMatch = extract.match(
      /developed by ([A-Z][A-Za-z0-9 .'-]+?)(?: and published|,|;|\.)/
    );
    const genreMatch = extract.match(
      /\bis a \d{4} ([a-z][a-z -]{2,30}) game\b/i
    );
    const cleanTitle = (sum.title || pageTitle)
      .replace(/\s*\([^)]*video game\)$/i, "")
      .trim();
    const genre = genreMatch?.[1]
      ? genreMatch[1].replace(/\b\w/g, (m) => m.toUpperCase()).trim()
      : undefined;
    const creator = devMatch?.[1]?.trim();

    return {
      externalId: pageTitle,
      source: "wikipedia",
      title: cleanTitle,
      releaseYear: yearMatch?.[1] ?? "—",
      creator,
      genres: genre ? [genre] : [],
      subgenre: genre,
      synopsis: extract,
      posterUrl: sum.thumbnail?.source || sum.originalimage?.source || null,
      cast: creator ? [{ name: creator, role: "Developer", imageUrl: null }] : [],
      trailerYoutubeId: null,
      trailerUrl: null,
    };
  } catch {
    return null;
  }
}

async function fetchRawgDetails(
  id: string,
  apiKey: string
): Promise<MediaDetailsPayload | null> {
  const res = await fetch(
    `https://api.rawg.io/api/games/${encodeURIComponent(
      id
    )}?key=${encodeURIComponent(apiKey)}`
  );
  if (!res.ok) return null;

  const g = (await res.json()) as {
    id: number;
    name: string;
    released?: string | null;
    description_raw?: string;
    background_image?: string | null;
    background_image_additional?: string | null;
    genres?: Array<{ name: string }>;
    developers?: Array<{ name: string }>;
    publishers?: Array<{ name: string }>;
  };

  const genres = (g.genres ?? []).map((x) => x.name);
  const dev = g.developers?.[0]?.name;
  const pub = g.publishers?.[0]?.name;
  const cast: CastMember[] = [];
  if (dev) cast.push({ name: dev, role: "Developer" });
  if (pub && pub !== dev) cast.push({ name: pub, role: "Publisher" });

  return {
    externalId: String(g.id),
    source: "rawg",
    title: g.name,
    releaseYear: g.released?.slice(0, 4) || "—",
    subgenre: genres.slice(0, 2).join(" "),
    creator: dev || pub,
    genres,
    synopsis: g.description_raw || "No description available.",
    posterUrl: g.background_image || null,
    backdropUrl: g.background_image_additional || g.background_image || null,
    cast,
    trailerYoutubeId: null,
    trailerUrl: null,
  };
}

async function fetchSteamDetails(
  id: string
): Promise<MediaDetailsPayload | null> {
  const res = await fetch(
    `https://store.steampowered.com/api/appdetails?appids=${encodeURIComponent(
      id
    )}&l=english`
  );
  if (!res.ok) return null;

  const json = (await res.json()) as Record<
    string,
    {
      success: boolean;
      data?: {
        steam_appid: number;
        name: string;
        short_description?: string;
        detailed_description?: string;
        header_image?: string;
        release_date?: { date?: string };
        developers?: string[];
        publishers?: string[];
        genres?: Array<{ description: string }>;
        movies?: Array<{ mp4?: { max?: string } }>;
      };
    }
  >;

  const entry = json[id];
  if (!entry?.success || !entry.data) return null;

  const g = entry.data;
  const yearMatch = g.release_date?.date?.match(/\b(19|20)\d{2}\b/);
  const genres = (g.genres ?? []).map((x) => x.description);
  const dev = g.developers?.[0];
  const pub = g.publishers?.[0];
  const cast: CastMember[] = [];
  if (dev) cast.push({ name: dev, role: "Developer" });
  if (pub && pub !== dev) cast.push({ name: pub, role: "Publisher" });

  return {
    externalId: String(g.steam_appid),
    source: "steam",
    title: g.name,
    releaseYear: yearMatch ? yearMatch[0] : "—",
    subgenre: genres.slice(0, 2).join(" "),
    creator: dev || pub,
    genres,
    synopsis:
      g.short_description ||
      stripHtml(g.detailed_description) ||
      "No description available.",
    posterUrl: `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${g.steam_appid}/library_600x900_2x.jpg`,
    backdropUrl: g.header_image || null,
    cast,
    trailerYoutubeId: null,
    trailerUrl: null,
  };
}
