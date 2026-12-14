"use client";

import {
  useEffect,
  useState,
  useSyncExternalStore,
  type HTMLAttributes,
} from "react";

import { AlertCircle, Crown } from "@/ui/icons";
import Badge from "@/ui/primitives/badge";

const TEXT = {
  winnerBadge: "Round Winner",
  stageFrightBadge: "Stage Fright",
  streamingLabel: "Live",
  wordCountLabel: (words: number) => `${words}w`,
} as const;

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function joinClasses(...parts: Array<string | undefined | false>): string {
  return parts.filter(Boolean).join(" ");
}

function countWords(text: string): number {
  const trimmed = text.trim();
  return trimmed.length === 0 ? 0 : trimmed.split(/\s+/).length;
}

function subscribeReducedMotion(callback: () => void): () => void {
  if (
    typeof window === "undefined" ||
    typeof window.matchMedia !== "function"
  ) {
    return () => {};
  }
  const mediaQuery = window.matchMedia(REDUCED_MOTION_QUERY);
  mediaQuery.addEventListener("change", callback);
  return () => mediaQuery.removeEventListener("change", callback);
}

function getReducedMotionSnapshot(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia(REDUCED_MOTION_QUERY).matches
  );
}

type TypewriterState = {
  key: string;
  charCount: number;
};

export type SpeechBubbleProps = Omit<
  HTMLAttributes<HTMLDivElement>,
  "title" | "children"
> & {
  content: string;
  speakerName?: string;
  roundLabel?: string;
  isWinner?: boolean;
  isStreaming?: boolean;
  isRefusalFallback?: boolean;
  revealProgress?: number;
  animateReveal?: boolean;
  instantReveal?: boolean;
  replayKey?: string | number;
  typingIntervalMs?: number;
  showWordCount?: boolean;
};

/**
 * Theatrical speech card with pointer tail, winner crown state, and optional
 * synchronized (`revealProgress`) or timer-driven (`animateReveal`) typewriter output.
 */
export default function SpeechBubble({
  content,
  speakerName,
  roundLabel,
  isWinner = false,
  isStreaming = false,
  isRefusalFallback = false,
  revealProgress,
  animateReveal = false,
  instantReveal = false,
  replayKey,
  typingIntervalMs = 18,
  showWordCount = false,
  className,
  ...restProps
}: SpeechBubbleProps) {
  const prefersReducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    () => false
  );

  const shouldBypassAnimation = instantReveal || prefersReducedMotion;
  const animationKey = `${content}::${String(replayKey ?? "")}`;
  const [typewriterState, setTypewriterState] = useState<TypewriterState>({
    key: animationKey,
    charCount: 0,
  });

  const isTimerDriven =
    animateReveal && !shouldBypassAnimation && revealProgress === undefined;
  const timerCharCount =
    typewriterState.key === animationKey ? typewriterState.charCount : 0;

  useEffect(() => {
    if (!isTimerDriven || timerCharCount >= content.length) {
      return;
    }
    const intervalId = window.setInterval(() => {
      setTypewriterState((prev) => {
        const current = prev.key === animationKey ? prev.charCount : 0;
        return {
          key: animationKey,
          charCount: Math.min(content.length, current + 2),
        };
      });
    }, typingIntervalMs);
    return () => window.clearInterval(intervalId);
  }, [
    animationKey,
    content.length,
    isTimerDriven,
    timerCharCount,
    typingIntervalMs,
  ]);

  let visibleText = content;
  if (!shouldBypassAnimation && typeof revealProgress === "number") {
    const clamped = Math.max(0, Math.min(1, revealProgress));
    visibleText = content.slice(0, Math.round(content.length * clamped));
  } else if (isTimerDriven) {
    visibleText = content.slice(0, timerCharCount);
  }

  const isPartiallyRevealed = visibleText.length < content.length;
  const showCaret = isStreaming || isPartiallyRevealed;
  const hasHeader =
    Boolean(speakerName) ||
    Boolean(roundLabel) ||
    isWinner ||
    isRefusalFallback ||
    isStreaming ||
    showWordCount;

  return (
    <div
      {...restProps}
      data-winner={isWinner ? "true" : "false"}
      data-streaming={showCaret ? "true" : "false"}
      className={joinClasses(
        "relative rounded-[var(--pf-radius)] bg-[var(--pf-surface)] p-4 text-[var(--pf-ink)] [border-width:var(--pf-border-width)] [border-style:var(--pf-border-style)] [box-shadow:var(--pf-shadow)] [transform:rotate(var(--pf-card-tilt))] motion-reduce:transform-none",
        isWinner
          ? "border-[color:var(--pf-gold)] ring-2 ring-[var(--pf-gold)]"
          : "border-[color:var(--pf-border-color)]",
        isRefusalFallback && "opacity-90",
        className
      )}
    >
      {hasHeader ? (
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {speakerName ? (
              <span className="font-[family-name:var(--pf-font-display)] text-xs font-bold tracking-wide text-[var(--pf-ink)] uppercase">
                {speakerName}
              </span>
            ) : null}
            {roundLabel ? (
              <Badge variant="neutral" size="sm">
                {roundLabel}
              </Badge>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {isWinner ? (
              <Badge
                variant="gold"
                size="sm"
                icon={<Crown className="h-3 w-3" aria-hidden="true" />}
              >
                {TEXT.winnerBadge}
              </Badge>
            ) : null}
            {isRefusalFallback ? (
              <Badge
                variant="warning"
                size="sm"
                icon={<AlertCircle className="h-3 w-3" aria-hidden="true" />}
              >
                {TEXT.stageFrightBadge}
              </Badge>
            ) : null}
            {isStreaming ? (
              <Badge variant="accent" size="sm">
                {TEXT.streamingLabel}
              </Badge>
            ) : null}
            {showWordCount ? (
              <Badge variant="neutral" size="sm">
                {TEXT.wordCountLabel(countWords(content))}
              </Badge>
            ) : null}
          </div>
        </div>
      ) : null}

      <blockquote className="text-sm leading-relaxed text-[var(--pf-ink)] sm:text-base">
        {isPartiallyRevealed ? (
          <>
            <span className="sr-only">{content}</span>
            <span aria-hidden="true">{visibleText}</span>
          </>
        ) : (
          <span>{visibleText}</span>
        )}
        {showCaret ? (
          <span
            aria-hidden="true"
            data-testid="speech-bubble-caret"
            className="ml-0.5 inline-block h-4 w-0.5 translate-y-0.5 animate-pulse bg-[var(--pf-accent)] motion-reduce:animate-none"
          />
        ) : null}
      </blockquote>

      <span
        aria-hidden="true"
        className={joinClasses(
          "pointer-events-none absolute -top-2.5 left-1/2 h-4 w-4 -translate-x-1/2 rotate-45 bg-[var(--pf-surface)] [border-top-width:var(--pf-border-width)] [border-left-width:var(--pf-border-width)] [border-style:var(--pf-border-style)]",
          isWinner
            ? "border-[color:var(--pf-gold)]"
            : "border-[color:var(--pf-border-color)]"
        )}
      />
    </div>
  );
}
