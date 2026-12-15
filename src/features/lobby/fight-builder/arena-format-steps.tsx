"use client";

import {
  ARENA_PACK_LIST,
  type ArenaFormatConfig,
  type ArenaId,
  type ArenaPackConfig,
  type FormatId,
} from "@/lib/arenas";
import { Badge, Card, PillTag } from "@/ui";
import { Mic, Scissors, Trophy, type LucideIcon } from "@/ui/icons";

const TEXT = {
  arenaStep: "1. Pick Arena Pack",
  formatStep: "2. Choose Format",
  maxWordsBadge: (maxWords: number) => `Max ${maxWords} words / turn`,
} as const;

const ARENA_ICONS: Record<ArenaId, LucideIcon> = {
  comedy: Mic,
  sports: Trophy,
  academia: Scissors,
};

export type ArenaFormatStepsProps = {
  arena: ArenaPackConfig;
  formats: readonly ArenaFormatConfig[];
  selectedFormat: ArenaFormatConfig;
  onSelectArena: (nextArenaId: ArenaId) => void;
  onSelectFormat: (nextFormatId: FormatId) => void;
};

export default function ArenaFormatSteps({
  arena,
  formats,
  selectedFormat,
  onSelectArena,
  onSelectFormat,
}: ArenaFormatStepsProps) {
  return (
    <>
      <Card variant="elevated" padding="md" className="flex flex-col gap-3">
        <h2 className="text-base font-extrabold text-[var(--pf-ink)]">
          {TEXT.arenaStep}
        </h2>
        <div className="flex flex-wrap gap-2">
          {ARENA_PACK_LIST.map((pack) => {
            const Icon = ARENA_ICONS[pack.id];
            return (
              <PillTag
                key={pack.id}
                isSelected={pack.id === arena.id}
                icon={<Icon className="h-4 w-4" aria-hidden="true" />}
                onClick={() => onSelectArena(pack.id)}
              >
                {pack.shortName}
              </PillTag>
            );
          })}
        </div>
        <p className="text-xs text-[var(--pf-muted)]">{arena.tagline}</p>
      </Card>

      <Card variant="elevated" padding="md" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-extrabold text-[var(--pf-ink)]">
            {TEXT.formatStep}
          </h2>
          <Badge variant="neutral" size="sm">
            {TEXT.maxWordsBadge(selectedFormat.maxWords)}
          </Badge>
        </div>
        <div className="flex flex-wrap gap-2">
          {formats.map((format) => (
            <PillTag
              key={format.id}
              isSelected={format.id === selectedFormat.id}
              onClick={() => onSelectFormat(format.id)}
            >
              {format.name}
            </PillTag>
          ))}
        </div>
        <p className="text-xs leading-relaxed text-[var(--pf-muted)]">
          {selectedFormat.tagline} — {selectedFormat.description}
        </p>
      </Card>
    </>
  );
}
