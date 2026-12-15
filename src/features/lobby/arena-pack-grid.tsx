import Link from "next/link";

import { ARENA_PACK_LIST, getJudgePersona, type ArenaId } from "@/lib/arenas";
import { Badge, Card, MascotAvatar, STAGE_THEMES, type MascotId } from "@/ui";
import {
  ChevronRight,
  Mic,
  Scissors,
  Sparkles,
  Trophy,
  type LucideIcon,
} from "@/ui/icons";

const TEXT = {
  formatsLabel: "Formats",
  judgePrefix: "Default Judge:",
  enterArena: "Enter Arena",
  enterArenaAria: (arenaName: string) => `Enter ${arenaName}`,
} as const;

const ARENA_ICONS: Record<ArenaId, LucideIcon> = {
  comedy: Mic,
  sports: Trophy,
  academia: Scissors,
};

const ARENA_MASCOTS: Record<ArenaId, MascotId> = {
  comedy: "neon-pigeon",
  sports: "disco-badger",
  academia: "professor-cactus",
};

const ENTER_LINK_CLASSES =
  "inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-[var(--pf-radius)] border-[color:var(--pf-border-color)] [border-width:var(--pf-border-width)] [border-style:var(--pf-border-style)] bg-[var(--pf-accent)] px-4 py-2 text-sm font-semibold text-[var(--pf-accent-ink)] [box-shadow:var(--pf-shadow)] transition-all duration-150 hover:brightness-105 hover:[box-shadow:var(--pf-shadow-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pf-accent)] motion-reduce:transition-none";

export type ArenaPackGridProps = {
  className?: string;
};

export default function ArenaPackGrid({ className }: ArenaPackGridProps) {
  const gridClassName = className
    ? `grid grid-cols-1 gap-6 md:grid-cols-3 ${className}`
    : "grid grid-cols-1 gap-6 md:grid-cols-3";

  return (
    <div className={gridClassName}>
      {ARENA_PACK_LIST.map((pack) => {
        const ArenaIcon = ARENA_ICONS[pack.id];
        const themeMeta = STAGE_THEMES[pack.defaultStageTheme];
        const judge = getJudgePersona(pack.defaultJudgePersonaId);
        const mascotId = ARENA_MASCOTS[pack.id];

        return (
          <div
            key={pack.id}
            data-stage-theme={pack.defaultStageTheme}
            data-arena-pack={pack.id}
            className="flex h-full flex-col"
          >
            <Card
              as="article"
              variant="elevated"
              padding="md"
              isInteractive
              className="flex h-full flex-col justify-between gap-5"
            >
              <div className="flex flex-col gap-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex flex-col gap-2">
                    <Badge
                      variant="accent"
                      size="sm"
                      icon={
                        <ArenaIcon className="h-3.5 w-3.5" aria-hidden="true" />
                      }
                      className="w-fit"
                    >
                      {pack.shortName}
                    </Badge>

                    <h3 className="font-[family-name:var(--pf-font-display)] text-xl font-black tracking-tight text-[var(--pf-ink)]">
                      {pack.name}
                    </h3>
                  </div>

                  <MascotAvatar mascotId={mascotId} size="sm" isDecorative />
                </div>

                <p className="text-sm font-semibold text-[var(--pf-ink)]">
                  {pack.tagline}
                </p>

                <p className="text-sm leading-relaxed text-[var(--pf-muted)]">
                  {pack.description}
                </p>

                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge
                    variant="gold"
                    size="sm"
                    icon={<Sparkles className="h-3 w-3" aria-hidden="true" />}
                  >
                    {themeMeta.label}
                  </Badge>
                </div>

                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-bold tracking-wide text-[var(--pf-muted)] uppercase">
                    {TEXT.formatsLabel}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {pack.formats.map((format) => (
                      <Badge key={format.id} variant="neutral" size="sm">
                        {format.name}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-3 border-t border-[color:var(--pf-border-color)] [border-top-style:var(--pf-border-style)] pt-3">
                <p className="text-xs text-[var(--pf-muted)]">
                  <span className="font-semibold text-[var(--pf-ink)]">
                    {TEXT.judgePrefix}
                  </span>{" "}
                  {judge.name}
                </p>

                <Link
                  href={`/play/new?arena=${pack.id}`}
                  aria-label={TEXT.enterArenaAria(pack.name)}
                  className={ENTER_LINK_CLASSES}
                >
                  <span>{TEXT.enterArena}</span>
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </Card>
          </div>
        );
      })}
    </div>
  );
}
