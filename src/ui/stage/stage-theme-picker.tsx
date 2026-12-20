"use client";

import { useRef, type KeyboardEvent } from "react";

import { useStageTheme } from "@/ui/providers/stage-theme-provider";
import { STAGE_THEME_LIST, type StageThemeId } from "@/ui/tokens/stage-themes";

const TEXT = {
  groupLabel: "Stage theme",
  optionLabel: (emoji: string, shortLabel: string) => `${emoji} ${shortLabel}`,
} as const;

export type StageThemePickerSize = "sm" | "md";

const GROUP_BASE_CLASSES =
  "inline-flex flex-wrap items-center gap-1 rounded-[var(--pf-radius)] bg-[var(--pf-surface-raised)] p-1 border-[color:var(--pf-border-color)] [border-width:var(--pf-border-width)] [border-style:var(--pf-border-style)]";

const OPTION_BASE_CLASSES =
  "inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-[calc(var(--pf-radius)-4px)] font-semibold select-none whitespace-nowrap transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pf-accent)] motion-reduce:transition-none";

const ACTIVE_OPTION_CLASSES =
  "bg-[var(--pf-accent)] text-[var(--pf-accent-ink)] [box-shadow:var(--pf-shadow)]";

const INACTIVE_OPTION_CLASSES =
  "bg-transparent text-[var(--pf-ink)] hover:bg-[var(--pf-surface)]";

const SIZE_CLASSES: Record<StageThemePickerSize, string> = {
  sm: "min-h-7 px-2.5 py-1 text-xs",
  md: "min-h-9 px-3 py-1.5 text-xs sm:text-sm",
};

function joinClasses(...parts: Array<string | undefined | false>): string {
  return parts.filter(Boolean).join(" ");
}

type StageThemeRadioGroupProps = {
  activeTheme: StageThemeId;
  onSelect: (nextTheme: StageThemeId) => void;
  size: StageThemePickerSize;
  ariaLabel: string;
  className?: string;
};

function StageThemeRadioGroup({
  activeTheme,
  onSelect,
  size,
  ariaLabel,
  className,
}: StageThemeRadioGroupProps) {
  const optionRefs = useRef<Map<StageThemeId, HTMLButtonElement>>(new Map());

  function selectAndFocus(nextTheme: StageThemeId, shouldFocus: boolean): void {
    onSelect(nextTheme);
    if (shouldFocus) {
      optionRefs.current.get(nextTheme)?.focus();
    }
  }

  function handleKeyDown(
    event: KeyboardEvent<HTMLButtonElement>,
    currentTheme: StageThemeId
  ): void {
    const currentIndex = STAGE_THEME_LIST.findIndex(
      (item) => item.id === currentTheme
    );
    let nextIndex = -1;

    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      nextIndex = (currentIndex + 1) % STAGE_THEME_LIST.length;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      nextIndex =
        (currentIndex - 1 + STAGE_THEME_LIST.length) % STAGE_THEME_LIST.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = STAGE_THEME_LIST.length - 1;
    }

    if (nextIndex === -1) {
      return;
    }

    event.preventDefault();
    const targetTheme = STAGE_THEME_LIST[nextIndex];
    if (targetTheme) {
      selectAndFocus(targetTheme.id, true);
    }
  }

  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className={joinClasses(GROUP_BASE_CLASSES, className)}
    >
      {STAGE_THEME_LIST.map((themeItem) => {
        const isSelected = themeItem.id === activeTheme;

        return (
          <button
            key={themeItem.id}
            ref={(node) => {
              if (node) {
                optionRefs.current.set(themeItem.id, node);
              } else {
                optionRefs.current.delete(themeItem.id);
              }
            }}
            type="button"
            role="radio"
            aria-checked={isSelected}
            tabIndex={isSelected ? 0 : -1}
            data-theme-option={themeItem.id}
            data-active={isSelected ? "true" : "false"}
            onClick={() => selectAndFocus(themeItem.id, false)}
            onKeyDown={(event) => handleKeyDown(event, themeItem.id)}
            className={joinClasses(
              OPTION_BASE_CLASSES,
              SIZE_CLASSES[size],
              isSelected ? ACTIVE_OPTION_CLASSES : INACTIVE_OPTION_CLASSES
            )}
          >
            <span aria-hidden="true">{themeItem.emoji}</span>
            <span>{themeItem.shortLabel}</span>
          </button>
        );
      })}
    </div>
  );
}

type ConnectedStageThemePickerProps = {
  onChange?: (nextTheme: StageThemeId) => void;
  size: StageThemePickerSize;
  ariaLabel: string;
  className?: string;
};

function ConnectedStageThemePicker({
  onChange,
  size,
  ariaLabel,
  className,
}: ConnectedStageThemePickerProps) {
  const { theme, setTheme } = useStageTheme();

  function handleSelect(nextTheme: StageThemeId): void {
    setTheme(nextTheme);
    onChange?.(nextTheme);
  }

  return (
    <StageThemeRadioGroup
      activeTheme={theme}
      onSelect={handleSelect}
      size={size}
      ariaLabel={ariaLabel}
      className={className}
    />
  );
}

export type StageThemePickerProps = {
  value?: StageThemeId;
  onChange?: (nextTheme: StageThemeId) => void;
  size?: StageThemePickerSize;
  ariaLabel?: string;
  className?: string;
};

/**
 * Compact segmented switcher (`role="radiogroup"`) for live-switching between
 * Championship Arena, Neon Comedy Club, and Paper Cutout Stage.
 */
export default function StageThemePicker({
  value,
  onChange,
  size = "md",
  ariaLabel = TEXT.groupLabel,
  className,
}: StageThemePickerProps) {
  if (value !== undefined) {
    return (
      <StageThemeRadioGroup
        activeTheme={value}
        onSelect={(nextTheme) => onChange?.(nextTheme)}
        size={size}
        ariaLabel={ariaLabel}
        className={className}
      />
    );
  }

  return (
    <ConnectedStageThemePicker
      onChange={onChange}
      size={size}
      ariaLabel={ariaLabel}
      className={className}
    />
  );
}
