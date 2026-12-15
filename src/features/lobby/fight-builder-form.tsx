"use client";

import { useState } from "react";

import FightBuilderContent from "@/features/lobby/fight-builder/fight-builder-content";
import {
  getArenaPack,
  listFormatsForArena,
  type ArenaId,
  type FormatId,
} from "@/lib/arenas";
import type { MatchMode } from "@/lib/matches/schemas";
import { StageThemeProvider } from "@/ui";

export type FightBuilderFormProps = {
  initialArenaId?: ArenaId;
  initialFormatId?: FormatId;
  initialMode?: MatchMode;
};

export default function FightBuilderForm({
  initialArenaId = "comedy",
  initialFormatId,
  initialMode = "autonomous",
}: FightBuilderFormProps) {
  const [arenaId, setArenaId] = useState<ArenaId>(initialArenaId);
  const activeArena = getArenaPack(arenaId);
  const resolvedInitialFormatId =
    initialFormatId ?? listFormatsForArena(initialArenaId)[0]?.id ?? "roast-me";

  return (
    <StageThemeProvider
      initialTheme={activeArena.defaultStageTheme}
      className="flex flex-1 flex-col"
    >
      <FightBuilderContent
        arenaId={arenaId}
        onArenaChange={setArenaId}
        initialFormatId={resolvedInitialFormatId}
        initialMode={initialMode}
      />
    </StageThemeProvider>
  );
}
