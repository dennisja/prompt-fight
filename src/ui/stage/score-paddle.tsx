import type { HTMLAttributes } from "react";

import { Flame } from "@/ui/icons";
import Badge from "@/ui/primitives/badge";

const TEXT = {
  micDropBadge: "MIC DROP!",
  hiddenSymbol: "?",
  outOfTen: "/10",
  hiddenAriaLabel: "Score paddle hidden",
  revealedAriaLabel: (formattedScore: string, isMicDrop: boolean) =>
    isMicDrop
      ? `Score ${formattedScore} out of 10 — MIC DROP!`
      : `Score ${formattedScore} out of 10`,
} as const;

export const MIC_DROP_SCORE_THRESHOLD = 9.5;

export type ScorePaddleSize = "sm" | "md" | "lg";

const FACE_SIZE_CLASSES: Record<ScorePaddleSize, string> = {
  sm: "min-h-18 w-20 px-2.5 py-2",
  md: "min-h-24 w-28 px-3 py-2.5",
  lg: "min-h-30 w-34 px-4 py-3",
};

const SCORE_TEXT_CLASSES: Record<ScorePaddleSize, string> = {
  sm: "text-xl",
  md: "text-3xl",
  lg: "text-4xl",
};

const HANDLE_SIZE_CLASSES: Record<ScorePaddleSize, string> = {
  sm: "h-4 w-3",
  md: "h-6 w-4",
  lg: "h-7 w-5",
};

function joinClasses(...parts: Array<string | undefined | false>): string {
  return parts.filter(Boolean).join(" ");
}

function clampScore(rawScore: number): number {
  if (Number.isNaN(rawScore)) {
    return 0;
  }
  return Math.max(0, Math.min(10, rawScore));
}

export type ScorePaddleProps = Omit<
  HTMLAttributes<HTMLDivElement>,
  "title" | "children"
> & {
  score: number;
  isRevealed?: boolean;
  judgeLabel?: string;
  size?: ScorePaddleSize;
  micDropThreshold?: number;
};

/**
 * Game-show flip-up score paddle (`0.0`–`10.0`) with face-down suspense state
 * and a golden `MIC DROP!` celebration badge for scores at or above `9.5`.
 */
export default function ScorePaddle({
  score,
  isRevealed = true,
  judgeLabel,
  size = "md",
  micDropThreshold = MIC_DROP_SCORE_THRESHOLD,
  className,
  ...restProps
}: ScorePaddleProps) {
  const clamped = clampScore(score);
  const formattedScore = clamped.toFixed(1);
  const isMicDrop = isRevealed && clamped >= micDropThreshold;

  return (
    <div
      {...restProps}
      role="img"
      aria-label={
        isRevealed
          ? TEXT.revealedAriaLabel(formattedScore, isMicDrop)
          : TEXT.hiddenAriaLabel
      }
      data-revealed={isRevealed ? "true" : "false"}
      data-mic-drop={isMicDrop ? "true" : "false"}
      data-size={size}
      className={joinClasses(
        "inline-flex flex-col items-center select-none",
        className
      )}
    >
      <div
        className={joinClasses(
          "relative flex flex-col items-center justify-center gap-1 rounded-[var(--pf-radius)] [border-width:var(--pf-border-width)] [border-style:var(--pf-border-style)] [box-shadow:var(--pf-shadow)] transition-all duration-300 motion-reduce:transition-none",
          FACE_SIZE_CLASSES[size],
          isMicDrop
            ? "border-[color:var(--pf-border-color)] bg-[var(--pf-gold)] text-[var(--pf-gold-ink)]"
            : isRevealed
              ? "border-[color:var(--pf-border-color)] bg-[var(--pf-surface)] text-[var(--pf-ink)]"
              : "scale-95 border-[color:var(--pf-border-color)] bg-[var(--pf-surface-raised)] text-[var(--pf-muted)] motion-reduce:scale-100"
        )}
      >
        {judgeLabel ? (
          <span className="max-w-full truncate text-[10px] font-bold tracking-wider uppercase opacity-80">
            {judgeLabel}
          </span>
        ) : null}

        {isRevealed ? (
          <div className="flex items-baseline gap-0.5 font-[family-name:var(--pf-font-display)] font-black tabular-nums">
            <span className={SCORE_TEXT_CLASSES[size]}>{formattedScore}</span>
            <span className="text-xs font-bold opacity-75">
              {TEXT.outOfTen}
            </span>
          </div>
        ) : (
          <span
            aria-hidden="true"
            className={joinClasses(
              "font-[family-name:var(--pf-font-display)] font-black",
              SCORE_TEXT_CLASSES[size]
            )}
          >
            {TEXT.hiddenSymbol}
          </span>
        )}
      </div>

      <div
        aria-hidden="true"
        className={joinClasses(
          "-mt-0.5 rounded-b-md bg-[var(--pf-surface-raised)] border-x border-b border-[color:var(--pf-border-color)] [border-style:var(--pf-border-style)]",
          HANDLE_SIZE_CLASSES[size]
        )}
      />

      {isMicDrop ? (
        <Badge
          variant="gold"
          size="sm"
          icon={<Flame className="h-3 w-3" aria-hidden="true" />}
          className="mt-1.5 [box-shadow:var(--pf-shadow)]"
        >
          {TEXT.micDropBadge}
        </Badge>
      ) : null}
    </div>
  );
}
