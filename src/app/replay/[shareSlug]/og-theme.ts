import {
  getArenaFormat,
  getArenaPack,
  type ArenaId,
  type FormatId,
} from "@/lib/arenas";
import type { SerializedMatch } from "@/lib/matches";
import {
  DEFAULT_STAGE_THEME,
  isStageThemeId,
  type StageThemeId,
} from "@/ui/tokens/stage-themes";

type OgThemePalette = {
  background: string;
  surface: string;
  ink: string;
  muted: string;
  accent: string;
  accentInk: string;
  border: string;
  badgeBg: string;
};

const OG_THEME_PALETTES: Record<StageThemeId, OgThemePalette> = {
  arena: {
    background: "#18110c",
    surface: "#261b12",
    ink: "#f8ebd2",
    muted: "#ccb792",
    accent: "#f59e0b",
    accentInk: "#18110c",
    border: "#5c4223",
    badgeBg: "#382717",
  },
  neon: {
    background: "#090916",
    surface: "#14142b",
    ink: "#f8fafc",
    muted: "#a5b4fc",
    accent: "#22d3ee",
    accentInk: "#090916",
    border: "#ec4899",
    badgeBg: "#1f1b3f",
  },
  paper: {
    background: "#faf3e3",
    surface: "#fffdf8",
    ink: "#1c1917",
    muted: "#57534e",
    accent: "#c2410c",
    accentInk: "#fffdf8",
    border: "#1c1917",
    badgeBg: "#f2e4c8",
  },
};

const FALLBACK_MASCOTS = ["Velvet Fox", "Brass Owl", "Neon Tiger"] as const;

export type ReplayOgCardData = {
  palette: OgThemePalette;
  arenaLabel: string;
  headline: string;
  snippet: string;
  mascotNames: readonly string[];
};

function truncateText(text: string, maxLength: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= maxLength) return clean;
  return `${clean.slice(0, maxLength - 1).trimEnd()}…`;
}

function extractWinningSnippet(
  match: SerializedMatch,
  fallbackSnippet: string
): string {
  for (let i = match.rounds.length - 1; i >= 0; i -= 1) {
    const round = match.rounds[i];
    const winner =
      round?.responses.find((response) => response.isRoundWinner) ??
      round?.responses[0];
    if (winner?.content) {
      return truncateText(winner.content, 165);
    }
  }
  return fallbackSnippet;
}

export function buildReplayOgCardData(
  match: SerializedMatch | null,
  fallbacks: { subtitle: string; headline: string; snippet: string }
): ReplayOgCardData {
  const themeId =
    match?.stageTheme && isStageThemeId(match.stageTheme)
      ? match.stageTheme
      : DEFAULT_STAGE_THEME;

  if (!match) {
    return {
      palette: OG_THEME_PALETTES[themeId],
      arenaLabel: fallbacks.subtitle,
      headline: fallbacks.headline,
      snippet: fallbacks.snippet,
      mascotNames: FALLBACK_MASCOTS,
    };
  }

  const arena = getArenaPack(match.arenaId as ArenaId);
  const format = getArenaFormat(match.formatId as FormatId);
  return {
    palette: OG_THEME_PALETTES[themeId],
    arenaLabel: `${arena.shortName} · ${format.name}`,
    headline: truncateText(match.topic, 84),
    snippet: extractWinningSnippet(match, fallbacks.snippet),
    mascotNames: match.contestants.map((contestant) => contestant.displayName),
  };
}
