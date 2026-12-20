"use client";

import {
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";

export type TabItem<TId extends string = string> = {
  id: TId;
  label: ReactNode;
  content?: ReactNode;
  icon?: ReactNode;
  badge?: ReactNode;
  isDisabled?: boolean;
};

const TABLIST_BASE_CLASSES =
  "inline-flex flex-wrap items-center gap-1.5 rounded-[var(--pf-radius)] bg-[var(--pf-surface-raised)] p-1.5 border-[color:var(--pf-border-color)] [border-width:var(--pf-border-width)] [border-style:var(--pf-border-style)]";

const TAB_BASE_CLASSES =
  "inline-flex cursor-pointer items-center justify-center gap-2 rounded-[calc(var(--pf-radius)-4px)] px-3.5 py-2 text-sm font-semibold select-none transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pf-accent)] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none";

const ACTIVE_TAB_CLASSES =
  "bg-[var(--pf-accent)] text-[var(--pf-accent-ink)] [box-shadow:var(--pf-shadow)]";

const INACTIVE_TAB_CLASSES =
  "bg-transparent text-[var(--pf-ink)] hover:bg-[var(--pf-surface)]";

const PANEL_BASE_CLASSES =
  "mt-4 rounded-[var(--pf-radius)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pf-accent)]";

function joinClasses(...parts: Array<string | undefined | false>): string {
  return parts.filter(Boolean).join(" ");
}

function getFallbackTabId<TId extends string>(
  items: readonly TabItem<TId>[],
  preferredId: TId | undefined
): TId | undefined {
  if (
    preferredId !== undefined &&
    items.some((item) => item.id === preferredId)
  ) {
    return preferredId;
  }

  const firstEnabled = items.find((item) => !item.isDisabled);
  return firstEnabled?.id ?? items[0]?.id;
}

export type TabsProps<TId extends string = string> = {
  items: readonly TabItem<TId>[];
  value?: TId;
  defaultValue?: TId;
  onValueChange?: (nextValue: TId) => void;
  ariaLabel?: string;
  isFullWidth?: boolean;
  className?: string;
  tabListClassName?: string;
  panelClassName?: string;
};

/**
 * WAI-ARIA horizontal tabs (`ArrowLeft`, `ArrowRight`, `Home`, `End`) supporting
 * both controlled (`value` + `onValueChange`) and uncontrolled (`defaultValue`) modes.
 */
export default function Tabs<TId extends string = string>({
  items,
  value,
  defaultValue,
  onValueChange,
  ariaLabel,
  isFullWidth = false,
  className,
  tabListClassName,
  panelClassName,
}: TabsProps<TId>) {
  const baseId = useId();
  const tabRefs = useRef<Map<TId, HTMLButtonElement>>(new Map());

  const [uncontrolledValue, setUncontrolledValue] = useState<TId | undefined>(
    () => getFallbackTabId(items, defaultValue)
  );

  const isControlled = value !== undefined;
  const activeId = getFallbackTabId(
    items,
    isControlled ? value : uncontrolledValue
  );
  const hasPanels = items.some((item) => item.content !== undefined);

  if (items.length === 0) {
    return null;
  }

  function selectTab(nextId: TId, shouldFocus: boolean): void {
    if (!isControlled) {
      setUncontrolledValue(nextId);
    }
    onValueChange?.(nextId);

    if (shouldFocus) {
      tabRefs.current.get(nextId)?.focus();
    }
  }

  function handleKeyDown(
    event: KeyboardEvent<HTMLButtonElement>,
    currentId: TId
  ): void {
    const enabledItems = items.filter((item) => !item.isDisabled);
    if (enabledItems.length === 0) {
      return;
    }

    const currentIndex = enabledItems.findIndex(
      (item) => item.id === currentId
    );
    let nextItem: TabItem<TId> | undefined;

    if (event.key === "ArrowRight") {
      const nextIndex =
        currentIndex === -1 ? 0 : (currentIndex + 1) % enabledItems.length;
      nextItem = enabledItems[nextIndex];
    } else if (event.key === "ArrowLeft") {
      const prevIndex =
        currentIndex <= 0 ? enabledItems.length - 1 : currentIndex - 1;
      nextItem = enabledItems[prevIndex];
    } else if (event.key === "Home") {
      nextItem = enabledItems[0];
    } else if (event.key === "End") {
      nextItem = enabledItems[enabledItems.length - 1];
    }

    if (!nextItem) {
      return;
    }

    event.preventDefault();
    selectTab(nextItem.id, true);
  }

  return (
    <div className={joinClasses("w-full", className)}>
      <div
        role="tablist"
        aria-label={ariaLabel}
        aria-orientation="horizontal"
        className={joinClasses(
          TABLIST_BASE_CLASSES,
          isFullWidth && "flex w-full",
          tabListClassName
        )}
      >
        {items.map((item) => {
          const isSelected = item.id === activeId;
          const tabDomId = `${baseId}-tab-${item.id}`;
          const panelDomId = `${baseId}-panel-${item.id}`;

          return (
            <button
              key={item.id}
              ref={(node) => {
                if (node) {
                  tabRefs.current.set(item.id, node);
                } else {
                  tabRefs.current.delete(item.id);
                }
              }}
              id={tabDomId}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls={hasPanels ? panelDomId : undefined}
              tabIndex={isSelected ? 0 : -1}
              disabled={item.isDisabled}
              data-active={isSelected ? "true" : "false"}
              onClick={() => {
                if (!item.isDisabled) {
                  selectTab(item.id, false);
                }
              }}
              onKeyDown={(event) => handleKeyDown(event, item.id)}
              className={joinClasses(
                TAB_BASE_CLASSES,
                isSelected ? ACTIVE_TAB_CLASSES : INACTIVE_TAB_CLASSES,
                isFullWidth && "flex-1"
              )}
            >
              {item.icon ? (
                <span
                  className="inline-flex shrink-0 items-center"
                  aria-hidden="true"
                >
                  {item.icon}
                </span>
              ) : null}
              <span>{item.label}</span>
              {item.badge ? (
                <span className="inline-flex shrink-0 items-center">
                  {item.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {hasPanels
        ? items.map((item) => {
            const isSelected = item.id === activeId;
            const tabDomId = `${baseId}-tab-${item.id}`;
            const panelDomId = `${baseId}-panel-${item.id}`;

            return (
              <div
                key={item.id}
                id={panelDomId}
                role="tabpanel"
                aria-labelledby={tabDomId}
                tabIndex={0}
                hidden={!isSelected}
                className={joinClasses(PANEL_BASE_CLASSES, panelClassName)}
              >
                {isSelected ? item.content : null}
              </div>
            );
          })
        : null}
    </div>
  );
}
