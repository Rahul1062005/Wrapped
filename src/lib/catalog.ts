import type { CategoryId, SectionKey, ThemePalette, UserPreferences } from "./types";

export interface CategoryMeta {
  id: CategoryId;
  label: string;
  description: string;
  singular: string;
}

export interface SectionMeta {
  key: SectionKey;
  number: string;
  color: "blue" | "emerald" | "amber" | "rose";
  getTitle: (year: number) => string;
  getDescription: (year: number, category: CategoryId) => string;
  categories?: CategoryId[]; // undefined = all categories
}

export const CATEGORIES: CategoryMeta[] = [
  {
    id: "movies",
    label: "Movies",
    singular: "Movie",
    description: "Theatrical releases, festival standouts, and first-time watches.",
  },
  {
    id: "series",
    label: "Series",
    singular: "Series",
    description: "Limited series, returning seasons, and standout television.",
  },
  {
    id: "kdramas",
    label: "K-Dramas",
    singular: "K-Drama",
    description: "Korean dramas, thrillers, romances, and slice-of-life gems.",
  },
  {
    id: "anime",
    label: "Anime",
    singular: "Anime",
    description: "Seasonal series, animated films, and unforgettable arcs.",
  },
  {
    id: "games",
    label: "Games",
    singular: "Game",
    description: "Story campaigns, indie discoveries, and worlds played first-time.",
  },
];

export const SECTIONS: SectionMeta[] = [
  {
    key: "best-of-year",
    number: "01",
    color: "blue",
    getTitle: (year) => `Best of ${year}`,
    getDescription: (year) => `Standout titles released in ${year}.`,
  },
  {
    key: "best-watched",
    number: "02",
    color: "emerald",
    getTitle: (year) => `Best Watched in ${year}`,
    getDescription: (year, category) =>
      category === "games"
        ? `Older games from previous years played for the first time in ${year}.`
        : `Older titles from previous years experienced for the first time in ${year}.`,
  },
  {
    key: "in-theatres",
    number: "03",
    color: "amber",
    getTitle: () => "In Theatres",
    getDescription: (year) => `Every movie watched in cinemas in ${year}.`,
    categories: ["movies"],
  },
  {
    key: "biggest-misses",
    number: "04",
    color: "rose",
    getTitle: () => "Biggest Misses",
    getDescription: (year) => `Hyped ${year} releases that fell short of expectations.`,
  },
];

export const THEME_PALETTES: {
  id: ThemePalette;
  label: string;
  swatch: string;
}[] = [
  { id: "warm-umber", label: "Warm Umber", swatch: "#e07a4b" },
  { id: "velvet-burgundy", label: "Velvet Burgundy", swatch: "#df6876" },
  { id: "forest-pine", label: "Forest Pine", swatch: "#55b887" },
  { id: "charcoal-plum", label: "Charcoal Plum", swatch: "#a78bfa" },
];

export const DEFAULT_PREFERENCES: UserPreferences = {
  appearance: "dark",
  palette: "warm-umber",
  visibleCategories: ["movies", "series", "kdramas", "anime", "games"],
  visibleSections: ["best-of-year", "best-watched", "in-theatres", "biggest-misses"],
  noRewatchesRule: true,
};

export function getCategoryMeta(id: CategoryId): CategoryMeta {
  return CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[0];
}

export function getSectionsForCategory(
  category: CategoryId,
  visibleSections: SectionKey[]
): SectionMeta[] {
  const filtered = SECTIONS.filter((s) => {
    const allowedInCategory = !s.categories || s.categories.includes(category);
    const enabledInSettings = visibleSections.includes(s.key);
    return allowedInCategory && enabledInSettings;
  });

  // Re-number sequentially (01, 02, 03...) based on visible sections in this category
  return filtered.map((sec, idx) => ({
    ...sec,
    number: String(idx + 1).padStart(2, "0"),
  }));
}
