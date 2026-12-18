import type { Metadata } from "next";

import FightBuilderForm from "@/features/lobby/fight-builder-form";
import {
  getArenaFormat,
  isArenaId,
  isFormatId,
  listFormatsForArena,
  type ArenaId,
  type FormatId,
} from "@/lib/arenas";
import type { MatchMode } from "@/lib/matches/schemas";

const TEXT = {
  pageTitle: "New Fight — PromptFight",
  pageDescription:
    "Pick an Arena Pack, format, mode, judge persona, and prompt to kick off a masked AI showdown.",
} as const;

export const metadata: Metadata = {
  title: TEXT.pageTitle,
  description: TEXT.pageDescription,
};

type NewFightSearchParams = {
  arena?: string | string[];
  format?: string | string[];
  mode?: string | string[];
  resume?: string | string[];
};

function readFirstParam(
  value: string | string[] | undefined
): string | undefined {
  if (Array.isArray(value)) {
    return value[0];
  }
  return value;
}

function resolveInitialArena(rawArena: string | undefined): ArenaId {
  if (isArenaId(rawArena)) {
    return rawArena;
  }
  return "comedy";
}

function resolveInitialFormat(
  arenaId: ArenaId,
  rawFormat: string | undefined
): FormatId {
  if (isFormatId(rawFormat)) {
    const candidate = getArenaFormat(rawFormat);
    if (candidate.arenaId === arenaId) {
      return candidate.id;
    }
  }
  return listFormatsForArena(arenaId)[0]?.id ?? "roast-me";
}

function resolveInitialMode(rawMode: string | undefined): MatchMode {
  return rawMode === "human_judge" ? "human_judge" : "autonomous";
}

type NewFightPageProps = {
  searchParams: Promise<NewFightSearchParams>;
};

export default async function NewFightPage({
  searchParams,
}: NewFightPageProps) {
  const params = await searchParams;
  const rawArena = readFirstParam(params.arena);
  const rawFormat = readFirstParam(params.format);
  const rawMode = readFirstParam(params.mode);
  const shouldResumeDraft = readFirstParam(params.resume) === "1";
  const hasExplicitParams = Boolean(rawArena || rawFormat || rawMode);

  const initialArenaId = resolveInitialArena(rawArena);
  const initialFormatId = resolveInitialFormat(initialArenaId, rawFormat);
  const initialMode = resolveInitialMode(rawMode);

  return (
    <FightBuilderForm
      initialArenaId={initialArenaId}
      initialFormatId={initialFormatId}
      initialMode={initialMode}
      allowDraftRestore={shouldResumeDraft || !hasExplicitParams}
    />
  );
}
