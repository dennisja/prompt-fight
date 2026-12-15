"use client";

import type {
  ArenaFormatConfig,
  ArenaId,
  ArenaPackConfig,
  JudgePersonaConfig,
} from "@/lib/arenas";
import type { MatchMode } from "@/lib/matches/schemas";
import {
  Badge,
  Card,
  MascotAvatar,
  MASCOTS,
  STAGE_THEMES,
  StageFrame,
  StageThemePicker,
  useStageTheme,
  type MascotId,
} from "@/ui";
import { Coins, Crown, Sparkles, Users } from "@/ui/icons";

const TEXT = {
  roundsBadge: (rounds: number) => `${rounds} Rounds`,
  topicFallback:
    "Enter a topic or click a sample prompt to preview your live stage marquee.",
  themePickerLabel: "Override stage theme",
  activeThemePrefix: "Theme:",
  judgePrefix: "Judge:",
  mode1Badge: "AI Judge Show · 1 Credit",
  mode2Badge: "You Judge · Free + Earn Credits",
  lineupLabel: "Masked Contender Teaser",
} as const;

const PREVIEW_MASCOTS_BY_ARENA: Record<ArenaId, readonly MascotId[]> = {
  comedy: ["velvet-fox", "neon-pigeon", "toaster-knight"],
  sports: ["disco-badger", "toaster-knight", "velvet-fox"],
  academia: ["professor-cactus", "brass-owl", "velvet-fox"],
};

export type StagePreviewProps = {
  arena: ArenaPackConfig;
  format: ArenaFormatConfig;
  mode: MatchMode;
  judge: JudgePersonaConfig;
  topic: string;
};

export default function StagePreview({
  arena,
  format,
  mode,
  judge,
  topic,
}: StagePreviewProps) {
  const { theme } = useStageTheme();
  const themeMeta = STAGE_THEMES[theme];
  const mascots = PREVIEW_MASCOTS_BY_ARENA[arena.id];
  const trimmedTopic = topic.trim();

  return (
    <StageFrame
      arenaLabel={arena.name}
      roundLabel={TEXT.roundsBadge(format.defaultRounds)}
      title={format.name}
      subtitle={trimmedTopic.length > 0 ? trimmedTopic : TEXT.topicFallback}
      headerActions={
        <StageThemePicker size="sm" ariaLabel={TEXT.themePickerLabel} />
      }
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--pf-muted)]">
          <span>
            <strong className="text-[var(--pf-ink)]">
              {TEXT.activeThemePrefix}
            </strong>{" "}
            {themeMeta.label}
          </span>
          <span>
            <strong className="text-[var(--pf-ink)]">{TEXT.judgePrefix}</strong>{" "}
            {judge.name}
          </span>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge
            variant={mode === "autonomous" ? "gold" : "success"}
            size="sm"
            icon={
              mode === "autonomous" ? (
                <Coins className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
              )
            }
          >
            {mode === "autonomous" ? TEXT.mode1Badge : TEXT.mode2Badge}
          </Badge>

          <Badge
            variant="neutral"
            size="sm"
            icon={<Crown className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            {judge.title}
          </Badge>

          <Badge
            variant="accent"
            size="sm"
            icon={<Sparkles className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            {themeMeta.shortLabel}
          </Badge>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-xs font-bold tracking-wider text-[var(--pf-muted)] uppercase">
            {TEXT.lineupLabel}
          </span>
          <div className="grid grid-cols-3 gap-2.5">
            {mascots.map((mascotId) => {
              const mascot = MASCOTS[mascotId];
              return (
                <Card
                  key={mascotId}
                  variant="subtle"
                  padding="sm"
                  className="flex flex-col items-center gap-1.5 text-center"
                >
                  <MascotAvatar mascotId={mascotId} size="sm" />
                  <span className="text-xs font-bold text-[var(--pf-ink)]">
                    {mascot.name}
                  </span>
                </Card>
              );
            })}
          </div>
        </div>
      </div>
    </StageFrame>
  );
}
