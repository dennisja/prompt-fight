import {
  getArenaFormat,
  isArenaId,
  isFormatId,
  isJudgePersonaId,
  type ArenaId,
  type FormatId,
  type JudgePersonaId,
} from "@/lib/arenas";
import type { MatchMode } from "@/lib/matches/schemas";
import { isStageThemeId, type StageThemeId } from "@/ui";

const FIGHT_BUILDER_DRAFT_KEY = "promptfight:fight-builder-draft:v1";

export type FightBuilderDraft = {
  arenaId: ArenaId;
  formatId: FormatId;
  mode: MatchMode;
  judgePersonaId: JudgePersonaId;
  stageTheme: StageThemeId;
  topic: string;
};

function isMatchMode(value: unknown): value is MatchMode {
  return value === "autonomous" || value === "human_judge";
}

function parseDraft(raw: string): FightBuilderDraft | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") {
      return null;
    }

    const record = parsed as Record<string, unknown>;
    const { arenaId, formatId, mode, judgePersonaId, stageTheme, topic } =
      record;

    if (
      !isArenaId(arenaId) ||
      !isFormatId(formatId) ||
      !isMatchMode(mode) ||
      !isJudgePersonaId(judgePersonaId) ||
      !isStageThemeId(stageTheme) ||
      typeof topic !== "string"
    ) {
      return null;
    }

    // Ensure the saved format still belongs to the saved arena.
    if (getArenaFormat(formatId).arenaId !== arenaId) {
      return null;
    }

    return {
      arenaId,
      formatId,
      mode,
      judgePersonaId,
      stageTheme,
      topic,
    };
  } catch {
    return null;
  }
}

export function saveFightBuilderDraft(draft: FightBuilderDraft): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.sessionStorage.setItem(
      FIGHT_BUILDER_DRAFT_KEY,
      JSON.stringify(draft)
    );
  } catch {
    // Ignore storage quota or private-mode errors gracefully.
  }
}

export function loadFightBuilderDraft(): FightBuilderDraft | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const raw = window.sessionStorage.getItem(FIGHT_BUILDER_DRAFT_KEY);
    if (!raw) {
      return null;
    }
    return parseDraft(raw);
  } catch {
    return null;
  }
}

export function clearFightBuilderDraft(): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.sessionStorage.removeItem(FIGHT_BUILDER_DRAFT_KEY);
  } catch {
    // Ignore storage access errors gracefully.
  }
}
