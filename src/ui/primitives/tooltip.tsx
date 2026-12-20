"use client";

import {
  cloneElement,
  isValidElement,
  useEffect,
  useId,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
} from "react";

export type TooltipSide = "top" | "bottom" | "left" | "right";

const WRAPPER_CLASSES = "relative inline-flex items-center";

const TOOLTIP_BASE_CLASSES =
  "pointer-events-none absolute z-50 rounded-[var(--pf-radius)] border border-[color:var(--pf-border-color)] bg-[var(--pf-ink)] px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-[var(--pf-canvas)] [box-shadow:var(--pf-shadow)]";

const SIDE_CLASSES: Record<TooltipSide, string> = {
  top: "bottom-full left-1/2 mb-2 -translate-x-1/2",
  bottom: "top-full left-1/2 mt-2 -translate-x-1/2",
  left: "right-full top-1/2 mr-2 -translate-y-1/2",
  right: "left-full top-1/2 ml-2 -translate-y-1/2",
};

function joinClasses(...parts: Array<string | undefined | false>): string {
  return parts.filter(Boolean).join(" ");
}

function hasRenderableContent(content: ReactNode): boolean {
  if (
    content === null ||
    content === undefined ||
    typeof content === "boolean"
  ) {
    return false;
  }
  if (typeof content === "string") {
    return content.trim().length > 0;
  }
  return true;
}

export type TooltipProps = {
  content: ReactNode;
  children: ReactNode;
  side?: TooltipSide;
  isDisabled?: boolean;
  className?: string;
};

/**
 * Accessible hover and keyboard-focus hint (`role="tooltip"`) that replaces
 * the native HTML `title` attribute across PromptFight.
 */
export default function Tooltip({
  content,
  children,
  side = "top",
  isDisabled = false,
  className,
}: TooltipProps) {
  const tooltipId = useId();
  const [isOpen, setIsOpen] = useState(false);

  const canShow = !isDisabled && hasRenderableContent(content);
  const isVisible = canShow && isOpen;

  useEffect(() => {
    if (!isVisible) {
      return;
    }

    function handleDocumentKeyDown(event: globalThis.KeyboardEvent): void {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }

    document.addEventListener("keydown", handleDocumentKeyDown);
    return () => {
      document.removeEventListener("keydown", handleDocumentKeyDown);
    };
  }, [isVisible]);

  if (!canShow) {
    return <>{children}</>;
  }

  function handleOpen(): void {
    setIsOpen(true);
  }

  function handleMouseLeave(): void {
    setIsOpen(false);
  }

  function handleBlur(event: FocusEvent<HTMLSpanElement>): void {
    const nextFocused = event.relatedTarget as Node | null;
    if (!nextFocused || !event.currentTarget.contains(nextFocused)) {
      setIsOpen(false);
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLSpanElement>): void {
    if (event.key === "Escape" && isVisible) {
      setIsOpen(false);
    }
  }

  let triggerNode: ReactNode;
  if (isValidElement<Record<string, unknown>>(children)) {
    const childElement = children as ReactElement<Record<string, unknown>>;
    const existingDescribedBy =
      typeof childElement.props["aria-describedby"] === "string"
        ? childElement.props["aria-describedby"]
        : undefined;
    const mergedDescribedBy = joinClasses(
      existingDescribedBy,
      isVisible && tooltipId
    );

    triggerNode = cloneElement(childElement, {
      "aria-describedby": mergedDescribedBy || undefined,
    });
  } else {
    triggerNode = (
      <span tabIndex={0} aria-describedby={isVisible ? tooltipId : undefined}>
        {children}
      </span>
    );
  }

  return (
    <span
      className={WRAPPER_CLASSES}
      onMouseEnter={handleOpen}
      onMouseLeave={handleMouseLeave}
      onFocus={handleOpen}
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
    >
      {triggerNode}
      {isVisible ? (
        <span
          id={tooltipId}
          role="tooltip"
          data-side={side}
          className={joinClasses(
            TOOLTIP_BASE_CLASSES,
            SIDE_CLASSES[side],
            className
          )}
        >
          {content}
        </span>
      ) : null}
    </span>
  );
}
