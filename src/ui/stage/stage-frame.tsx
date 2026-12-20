import type { HTMLAttributes, ReactNode } from "react";

import { Flame, Sparkles } from "@/ui/icons";
import Badge from "@/ui/primitives/badge";

const TEXT = {
  defaultArenaLabel: "Main Stage",
  roundOfTotal: (current: number, total: number) =>
    `Round ${current} of ${total}`,
  singleRound: (current: number) => `Round ${current}`,
} as const;

const FRAME_CLASSES =
  "relative overflow-hidden rounded-[var(--pf-radius)] bg-[var(--pf-surface)] text-[var(--pf-ink)] border-[color:var(--pf-border-color)] [border-width:var(--pf-border-width)] [border-style:var(--pf-border-style)] [box-shadow:var(--pf-shadow)]";

const HEADER_BAR_CLASSES =
  "relative z-10 flex flex-col gap-4 border-b border-[color:var(--pf-border-color)] [border-bottom-style:var(--pf-border-style)] bg-[var(--pf-surface-raised)]/85 px-4 py-4 sm:px-6 sm:py-5";

function joinClasses(...parts: Array<string | undefined | false>): string {
  return parts.filter(Boolean).join(" ");
}

function resolveRoundBadgeText(
  roundLabel: ReactNode | undefined,
  currentRound: number | undefined,
  totalRounds: number | undefined
): ReactNode | null {
  if (roundLabel !== undefined) {
    return roundLabel;
  }
  if (typeof currentRound === "number" && typeof totalRounds === "number") {
    return TEXT.roundOfTotal(currentRound, totalRounds);
  }
  if (typeof currentRound === "number") {
    return TEXT.singleRound(currentRound);
  }
  return null;
}

export type StageFrameProps = Omit<HTMLAttributes<HTMLElement>, "title"> & {
  title: ReactNode;
  arenaLabel?: ReactNode;
  subtitle?: ReactNode;
  currentRound?: number;
  totalRounds?: number;
  roundLabel?: ReactNode;
  headerActions?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
};

/**
 * Full-bleed theatrical stage frame whose backdrop atmosphere (arena spotlights,
 * neon brick glow, or paper-cutout curtains) adapts purely via `[data-stage-theme]`.
 */
export default function StageFrame({
  title,
  arenaLabel = TEXT.defaultArenaLabel,
  subtitle,
  currentRound,
  totalRounds,
  roundLabel,
  headerActions,
  footer,
  className,
  children,
  ...restProps
}: StageFrameProps) {
  const resolvedRoundLabel = resolveRoundBadgeText(
    roundLabel,
    currentRound,
    totalRounds
  );

  return (
    <section {...restProps} className={joinClasses(FRAME_CLASSES, className)}>
      <div
        aria-hidden="true"
        data-testid="stage-frame-backdrop"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div
          data-backdrop-layer="arena"
          className="absolute inset-0 block opacity-30 [[data-stage-theme=neon]_&]:hidden [[data-stage-theme=paper]_&]:hidden"
          style={{
            backgroundImage:
              "conic-gradient(from 155deg at 15% 0%, transparent 0deg, var(--pf-gold) 22deg, transparent 44deg), conic-gradient(from 165deg at 85% 0%, transparent 0deg, var(--pf-accent) 20deg, transparent 42deg)",
          }}
        />
        <div
          data-backdrop-layer="neon"
          className="absolute inset-0 hidden opacity-45 [[data-stage-theme=neon]_&]:block"
          style={{
            backgroundImage:
              "radial-gradient(circle at 20% 10%, rgba(34, 211, 238, 0.32), transparent 48%), radial-gradient(circle at 80% 15%, rgba(244, 114, 182, 0.28), transparent 45%), repeating-linear-gradient(0deg, transparent, transparent 23px, rgba(245, 243, 255, 0.05) 24px)",
          }}
        />
        <div
          data-backdrop-layer="paper"
          className="absolute inset-x-0 top-0 hidden h-3 opacity-80 [[data-stage-theme=paper]_&]:block"
          style={{
            backgroundImage:
              "repeating-linear-gradient(90deg, var(--pf-accent) 0px, var(--pf-accent) 18px, var(--pf-gold) 18px, var(--pf-gold) 36px)",
          }}
        />
      </div>

      <header className={HEADER_BAR_CLASSES}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {arenaLabel ? (
              <Badge
                variant="accent"
                icon={<Sparkles className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                {arenaLabel}
              </Badge>
            ) : null}

            {resolvedRoundLabel !== null ? (
              <Badge
                variant="gold"
                icon={<Flame className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                {resolvedRoundLabel}
              </Badge>
            ) : null}
          </div>

          {headerActions ? (
            <div className="flex flex-wrap items-center gap-2">
              {headerActions}
            </div>
          ) : null}
        </div>

        <div className="flex flex-col gap-1.5">
          <h2 className="font-[family-name:var(--pf-font-display)] text-xl font-extrabold tracking-tight text-[var(--pf-ink)] sm:text-2xl">
            {title}
          </h2>
          {subtitle ? (
            <p className="max-w-3xl text-sm leading-relaxed text-[var(--pf-muted)] sm:text-base">
              {subtitle}
            </p>
          ) : null}
        </div>
      </header>

      <div className="relative z-10 p-4 sm:p-6">{children}</div>

      {footer ? (
        <footer className="relative z-10 border-t border-[color:var(--pf-border-color)] [border-top-style:var(--pf-border-style)] bg-[var(--pf-surface-raised)]/80 px-4 py-4 sm:px-6">
          {footer}
        </footer>
      ) : null}
    </section>
  );
}
