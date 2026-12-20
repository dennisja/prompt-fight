import type { HTMLAttributes, ReactNode } from "react";

import { Crown, Eye } from "@/ui/icons";
import Badge from "@/ui/primitives/badge";
import Card from "@/ui/primitives/card";
import MascotAvatar, {
  MASCOTS,
  StagePropSvg,
  type MascotId,
} from "@/ui/stage/mascots";
import type { StageThemeId } from "@/ui/tokens/stage-themes";

const TEXT = {
  winnerBadge: "Winner",
  pointsLabel: (score: number) => `${score.toFixed(1)} pts`,
  unmaskedPrefix: (provider: string) => `Unmasked: ${provider}`,
} as const;

function joinClasses(...parts: Array<string | undefined | false>): string {
  return parts.filter(Boolean).join(" ");
}

export type ContestantSlotProps = Omit<HTMLAttributes<HTMLElement>, "title"> & {
  mascotId: MascotId;
  displayName?: string;
  slotLabel?: string;
  totalScore?: number;
  isWinner?: boolean;
  isActive?: boolean;
  unmaskedProvider?: string;
  theme?: StageThemeId;
  children?: ReactNode;
};

/**
 * Theatrical contestant station combining a masked mascot SVG, a theme-reactive
 * stage prop (podium / stand-mic / puppet stick), score pill, and optional unmasking badge.
 */
export default function ContestantSlot({
  mascotId,
  displayName,
  slotLabel,
  totalScore,
  isWinner = false,
  isActive = false,
  unmaskedProvider,
  theme,
  children,
  className,
  ...restProps
}: ContestantSlotProps) {
  const mascot = MASCOTS[mascotId];
  const resolvedName = displayName ?? mascot.name;
  const trimmedProvider = unmaskedProvider?.trim() ?? "";

  return (
    <Card
      {...restProps}
      as="article"
      variant={isWinner ? "stage" : "elevated"}
      padding="md"
      isTilted
      data-mascot-id={mascotId}
      data-winner={isWinner ? "true" : "false"}
      data-active={isActive ? "true" : "false"}
      className={joinClasses(
        "relative flex flex-col items-center gap-3 text-center",
        isWinner && "ring-2 ring-[var(--pf-gold)]",
        isActive && "ring-2 ring-[var(--pf-accent)]",
        className
      )}
    >
      <div className="flex w-full flex-wrap items-center justify-between gap-1.5">
        {slotLabel ? (
          <Badge variant="neutral" size="sm">
            {slotLabel}
          </Badge>
        ) : (
          <span />
        )}

        <div className="flex flex-wrap items-center gap-1.5">
          {isWinner ? (
            <Badge
              variant="gold"
              size="sm"
              icon={<Crown className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              {TEXT.winnerBadge}
            </Badge>
          ) : null}

          {typeof totalScore === "number" ? (
            <Badge variant={isWinner ? "gold" : "accent"} size="sm">
              {TEXT.pointsLabel(totalScore)}
            </Badge>
          ) : null}
        </div>
      </div>

      <div className="flex flex-col items-center pt-1">
        <MascotAvatar
          mascotId={mascotId}
          size="lg"
          label={resolvedName}
          className="relative z-10 -mb-2.5"
        />
        <StagePropSvg theme={theme} size="md" isDecorative />
      </div>

      <div className="flex flex-col items-center gap-1">
        <h3 className="font-[family-name:var(--pf-font-display)] text-lg font-bold text-[var(--pf-ink)]">
          {resolvedName}
        </h3>
        <p className="text-xs font-medium text-[var(--pf-muted)]">
          {mascot.archetype}
        </p>
      </div>

      {trimmedProvider.length > 0 ? (
        <Badge
          variant="success"
          size="sm"
          icon={<Eye className="h-3.5 w-3.5" aria-hidden="true" />}
          data-testid="unmasked-provider-pill"
        >
          {TEXT.unmaskedPrefix(trimmedProvider)}
        </Badge>
      ) : null}

      {children ? <div className="w-full pt-1">{children}</div> : null}
    </Card>
  );
}
