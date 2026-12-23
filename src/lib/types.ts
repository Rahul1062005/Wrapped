export type ThemePalette =
  | "warm-umber"
  | "velvet-burgundy"
  | "forest-pine"
  | "charcoal-plum";

export type AppearanceMode = "dark" | "light";

export type CategoryId = "movies" | "series" | "kdramas" | "anime" | "games";

export type DefaultSectionKey =
  | "best-of-year"
  | "best-watched"
  | "in-theatres"
  | "biggest-misses";

export type SectionKey = DefaultSectionKey | (string & {});

export type SectionColor = "blue" | "emerald" | "amber" | "rose" | "violet";

export interface CustomSectionDefinition {
  key: string;
  title: string;
  description: string;
  color: SectionColor;
  categories?: CategoryId[]; // undefined = all categories
}

export interface SectionOverride {
  title?: string;
  description?: string;
  color?: SectionColor;
}

export type MediaSource =
  | "tmdb"
  | "imdb"
  | "anilist"
  | "jikan"
  | "rawg"
  | "tvmaze"
  | "itunes"
  | "steam"
  | "wikipedia"
  | "manual";

export interface CastMember {
  name: string;
  role: string;
  imageUrl?: string | null;
}

export interface WrappedItem {
  id: string;
  userId: string;
  year: number;
  category: CategoryId;
  section: SectionKey;
  externalId: string;
  source: MediaSource;
  title: string;
  releaseYear: string;
  language?: string;
  subgenre?: string;
  creator?: string;
  genres: string[];
  synopsis: string;
  posterUrl: string | null;
  backdropUrl?: string | null;
  cast: CastMember[];
  trailerYoutubeId?: string | null;
  trailerUrl?: string | null;
  isRewatch?: boolean;
  personalNote?: string;
  rating?: number | null;
  isTopPick?: boolean;
  sortOrder?: number;
  addedAt: string;
}

export interface MediaSearchResult {
  externalId: string;
  source: MediaSource;
  title: string;
  releaseYear: string;
  posterUrl: string | null;
  subtitle?: string;
  genres?: string[];
}

export interface MediaDetailsPayload {
  externalId: string;
  source: MediaSource;
  title: string;
  releaseYear: string;
  language?: string;
  subgenre?: string;
  creator?: string;
  genres: string[];
  synopsis: string;
  posterUrl: string | null;
  backdropUrl?: string | null;
  cast: CastMember[];
  trailerYoutubeId?: string | null;
  trailerUrl?: string | null;
}

export interface UserPreferences {
  appearance: AppearanceMode;
  palette: ThemePalette;
  visibleCategories: CategoryId[];
  visibleSections: SectionKey[];
  noRewatchesRule: boolean;
  customSections?: CustomSectionDefinition[];
  sectionOverrides?: Record<string, SectionOverride>;
}

export interface SafeUser {
  id: string;
  displayName: string;
  identifier: string; // email or phone
  identifierType: "email" | "phone";
  years: number[];
  activeYear: number;
  preferences: UserPreferences;
  createdAt: string;
}

export interface ShareLink {
  id: string;
  userId: string;
  year: number;
  token: string;
  createdAt: string;
  updatedAt: string;
}

export type PublicWrappedItem = Omit<WrappedItem, "userId">;
