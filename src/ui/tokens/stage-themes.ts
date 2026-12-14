export const STAGE_THEME_IDS = ["arena", "neon", "paper"] as const;

export type StageThemeId = (typeof STAGE_THEME_IDS)[number];

export type StageArenaDomain = "comedy" | "sports" | "academia";

export type StageThemeIconName = "Trophy" | "Mic" | "Scissors";

export type StageThemeMetadata = {
  id: StageThemeId;
  label: string;
  shortLabel: string;
  tagline: string;
  emoji: string;
  iconName: StageThemeIconName;
  defaultArena: StageArenaDomain;
};

export const DEFAULT_STAGE_THEME: StageThemeId = "arena";

export const STAGE_THEMES: Record<StageThemeId, StageThemeMetadata> = {
  arena: {
    id: "arena",
    label: "Championship Arena",
    shortLabel: "Arena",
    tagline:
      "Warm spotlight cream, bold comic ink borders, and hard offset shadows",
    emoji: "🏆",
    iconName: "Trophy",
    defaultArena: "sports",
  },
  neon: {
    id: "neon",
    label: "Neon Comedy Club",
    shortLabel: "Neon Club",
    tagline:
      "Late-night velvet dark mode with electric cyan and magenta tube glow",
    emoji: "🎙️",
    iconName: "Mic",
    defaultArena: "comedy",
  },
  paper: {
    id: "paper",
    label: "Paper Cutout Stage",
    shortLabel: "Paper Stage",
    tagline:
      "Layered warm cardstock, dashed kraft borders, and red-ink sticker tilt",
    emoji: "✂️",
    iconName: "Scissors",
    defaultArena: "academia",
  },
};

export const STAGE_THEME_LIST: readonly StageThemeMetadata[] = [
  STAGE_THEMES.arena,
  STAGE_THEMES.neon,
  STAGE_THEMES.paper,
];

const ARENA_TO_STAGE_THEME: Record<StageArenaDomain, StageThemeId> = {
  comedy: "neon",
  sports: "arena",
  academia: "paper",
};

export function isStageThemeId(value: unknown): value is StageThemeId {
  return (
    typeof value === "string" &&
    (STAGE_THEME_IDS as readonly string[]).includes(value)
  );
}

/**
 * Maps an Arena Pack identifier ("comedy", "sports", "academia") to its
 * signature Stage Theme, falling back to "arena" for unknown domains.
 */
export function getDefaultStageThemeForArena(arenaId: string): StageThemeId {
  const normalized = arenaId.trim().toLowerCase();

  if (normalized in ARENA_TO_STAGE_THEME) {
    return ARENA_TO_STAGE_THEME[normalized as StageArenaDomain];
  }

  return DEFAULT_STAGE_THEME;
}
