"use client";

import { useMemo, useState, useSyncExternalStore } from "react";

import { loadFightBuilderDraft } from "@/features/lobby/fight-builder/draft-storage";
import FightBuilderContent from "@/features/lobby/fight-builder/fight-builder-content";
import {
  getArenaPack,
  listFormatsForArena,
  type ArenaId,
  type FormatId,
} from "@/lib/arenas";
import type { MatchMode } from "@/lib/matches/schemas";
import { StageThemeProvider } from "@/ui";

function emptySubscribe(): () => void {
  return () => {};
}

export type FightBuilderFormProps = {
  initialArenaId?: ArenaId;
  initialFormatId?: FormatId;
  initialMode?: MatchMode;
  allowDraftRestore?: boolean;
};

export default function FightBuilderForm({
  initialArenaId = "comedy",
  initialFormatId,
  initialMode = "autonomous",
  allowDraftRestore = true,
}: FightBuilderFormProps) {
  const isHydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const restoredDraft = useMemo(
    () => (isHydrated && allowDraftRestore ? loadFightBuilderDraft() : null),
    [isHydrated, allowDraftRestore]
  );

  const [manualArenaId, setManualArenaId] = useState<ArenaId | null>(null);
  const arenaId = manualArenaId ?? restoredDraft?.arenaId ?? initialArenaId;
  const activeArena = getArenaPack(arenaId);
  const activeInitialTheme = manualArenaId
    ? activeArena.defaultStageTheme
    : (restoredDraft?.stageTheme ?? activeArena.defaultStageTheme);

  const resolvedInitialFormatId =
    restoredDraft?.formatId ??
    initialFormatId ??
    listFormatsForArena(arenaId)[0]?.id ??
    "roast-me";
  const resolvedInitialMode = restoredDraft?.mode ?? initialMode;
  const resolvedInitialJudgePersonaId =
    restoredDraft?.judgePersonaId ?? activeArena.defaultJudgePersonaId;
  const resolvedInitialTopic = restoredDraft?.topic ?? "";

  return (
    <StageThemeProvider
      initialTheme={activeInitialTheme}
      className="flex flex-1 flex-col"
    >
      <FightBuilderContent
        key={restoredDraft ? "restored-draft" : "default-draft"}
        arenaId={arenaId}
        onArenaChange={setManualArenaId}
        initialFormatId={resolvedInitialFormatId}
        initialMode={resolvedInitialMode}
        initialJudgePersonaId={resolvedInitialJudgePersonaId}
        initialTopic={resolvedInitialTopic}
      />
    </StageThemeProvider>
  );
}
