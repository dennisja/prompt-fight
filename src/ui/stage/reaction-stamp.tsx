const TEXT = {
  stamps: {
    clever: { emoji: "😂", label: "Clever" },
    savage: { emoji: "🔥", label: "Savage" },
    specific: { emoji: "🎯", label: "Specific" },
    "too-ai": { emoji: "🤖", label: "Too AI" },
    "too-mean": { emoji: "😬", label: "Too Mean" },
    persuasive: { emoji: "🧠", label: "Persuasive" },
  },
} as const;

export const REACTION_STAMP_IDS = [
  "clever",
  "savage",
  "specific",
  "too-ai",
  "too-mean",
  "persuasive",
] as const;

export type ReactionStampId = (typeof REACTION_STAMP_IDS)[number];

export type ReactionStampTone = "positive" | "critique";

export type ReactionStampSize = "sm" | "md";

export type ReactionStampMetadata = {
  id: ReactionStampId;
  emoji: string;
  label: string;
  tone: ReactionStampTone;
  tiltClass: string;
};

export const REACTION_STAMPS: Record<ReactionStampId, ReactionStampMetadata> = {
  clever: {
    id: "clever",
    ...TEXT.stamps.clever,
    tone: "positive",
    tiltClass: "-rotate-2",
  },
  savage: {
    id: "savage",
    ...TEXT.stamps.savage,
    tone: "positive",
    tiltClass: "rotate-1",
  },
  specific: {
    id: "specific",
    ...TEXT.stamps.specific,
    tone: "positive",
    tiltClass: "-rotate-1",
  },
  "too-ai": {
    id: "too-ai",
    ...TEXT.stamps["too-ai"],
    tone: "critique",
    tiltClass: "rotate-2",
  },
  "too-mean": {
    id: "too-mean",
    ...TEXT.stamps["too-mean"],
    tone: "critique",
    tiltClass: "-rotate-2",
  },
  persuasive: {
    id: "persuasive",
    ...TEXT.stamps.persuasive,
    tone: "positive",
    tiltClass: "rotate-1",
  },
};

export const REACTION_STAMP_LIST: readonly ReactionStampMetadata[] =
  REACTION_STAMP_IDS.map((id) => REACTION_STAMPS[id]);

const BASE_STAMP_CLASSES =
  "inline-flex items-center justify-center gap-1.5 rounded-[var(--pf-radius)] font-[family-name:var(--pf-font-display)] font-extrabold tracking-wider uppercase select-none [border-width:var(--pf-border-width)] [border-style:var(--pf-border-style)] motion-reduce:transform-none";

const SIZE_CLASSES: Record<ReactionStampSize, string> = {
  sm: "min-h-7 px-2.5 py-1 text-xs",
  md: "min-h-9 px-3.5 py-1.5 text-xs sm:text-sm",
};

function joinClasses(...parts: Array<string | undefined | false>): string {
  return parts.filter(Boolean).join(" ");
}

export function isReactionStampId(value: unknown): value is ReactionStampId {
  return (
    typeof value === "string" &&
    (REACTION_STAMP_IDS as readonly string[]).includes(value)
  );
}

function getToneClasses(
  tone: ReactionStampTone,
  isSelected: boolean,
  isInteractive: boolean
): string {
  if (!isSelected && isInteractive) {
    return "border-[color:var(--pf-border-color)] bg-[var(--pf-surface)] text-[var(--pf-ink)] hover:bg-[var(--pf-surface-raised)]";
  }

  if (tone === "critique") {
    return "border-[color:var(--pf-border-color)] bg-[var(--pf-warning)] text-[var(--pf-warning-ink)] [box-shadow:var(--pf-shadow)]";
  }

  return "border-[color:var(--pf-border-color)] bg-[var(--pf-gold)] text-[var(--pf-gold-ink)] [box-shadow:var(--pf-shadow)]";
}

export type ReactionStampProps = {
  stampId: ReactionStampId;
  isSelected?: boolean;
  onToggle?: (stampId: ReactionStampId, nextSelected: boolean) => void;
  count?: number;
  size?: ReactionStampSize;
  disabled?: boolean;
  className?: string;
};

/**
 * Tilted game-show "Why" stamp (`😂 Clever`, `🔥 Savage`, `🎯 Specific`,
 * `🤖 Too AI`, `😬 Too Mean`, `🧠 Persuasive`) usable as a Mode 2 toggle button
 * (`aria-pressed` when `onToggle` is passed) or as a static display badge.
 */
export default function ReactionStamp({
  stampId,
  isSelected = false,
  onToggle,
  count,
  size = "md",
  disabled = false,
  className,
}: ReactionStampProps) {
  const stamp = REACTION_STAMPS[stampId];
  const isInteractive = typeof onToggle === "function";

  const content = (
    <>
      <span aria-hidden="true">{stamp.emoji}</span>
      <span>{stamp.label}</span>
      {typeof count === "number" ? (
        <span className="ml-0.5 rounded-full bg-black/15 px-1.5 py-0.5 text-[10px] font-bold tabular-nums">
          {count}
        </span>
      ) : null}
    </>
  );

  const sharedClassName = joinClasses(
    BASE_STAMP_CLASSES,
    SIZE_CLASSES[size],
    stamp.tiltClass,
    getToneClasses(stamp.tone, isSelected || !isInteractive, isInteractive),
    className
  );

  if (isInteractive) {
    return (
      <button
        type="button"
        aria-pressed={isSelected}
        disabled={disabled}
        data-stamp-id={stampId}
        data-tone={stamp.tone}
        data-selected={isSelected ? "true" : "false"}
        onClick={() => onToggle(stampId, !isSelected)}
        className={joinClasses(
          sharedClassName,
          "cursor-pointer transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pf-accent)] active:translate-y-0.5 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none motion-reduce:active:translate-y-0"
        )}
      >
        {content}
      </button>
    );
  }

  return (
    <span
      data-stamp-id={stampId}
      data-tone={stamp.tone}
      data-selected={isSelected ? "true" : "false"}
      className={sharedClassName}
    >
      {content}
    </span>
  );
}
