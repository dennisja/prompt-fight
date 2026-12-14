"use client";

import {
  useEffect,
  useId,
  useRef,
  type MouseEvent,
  type ReactNode,
  type RefObject,
} from "react";

import { X } from "@/ui/icons";
import Button from "@/ui/primitives/button";

const TEXT = {
  closeDialog: "Close dialog",
} as const;

export type DialogSize = "sm" | "md" | "lg";

const BACKDROP_CLASSES =
  "fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs";

const PANEL_BASE_CLASSES =
  "relative flex max-h-[90vh] w-full flex-col gap-4 overflow-y-auto rounded-[var(--pf-radius)] bg-[var(--pf-surface)] p-6 text-[var(--pf-ink)] border-[color:var(--pf-border-color)] [border-width:var(--pf-border-width)] [border-style:var(--pf-border-style)] [box-shadow:var(--pf-shadow)] focus:outline-none";

const SIZE_CLASSES: Record<DialogSize, string> = {
  sm: "max-w-sm",
  md: "max-w-lg",
  lg: "max-w-2xl",
};

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "textarea:not([disabled])",
  "select:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

function joinClasses(...parts: Array<string | undefined | false>): string {
  return parts.filter(Boolean).join(" ");
}

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(
    container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
  ).filter((element) => !element.hasAttribute("disabled"));
}

export type DialogProps = {
  isOpen: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  size?: DialogSize;
  closeLabel?: string;
  canCloseOnBackdrop?: boolean;
  canCloseOnEscape?: boolean;
  initialFocusRef?: RefObject<HTMLElement | null>;
  className?: string;
};

/**
 * Accessible modal dialog (`role="dialog"`, `aria-modal="true"`) with keyboard
 * focus trapping, `Escape` dismissal, and backdrop click handling that works
 * identically in browsers and jsdom tests without relying on `showModal()`.
 */
export default function Dialog({
  isOpen,
  onClose,
  title,
  description,
  children,
  footer,
  size = "md",
  closeLabel = TEXT.closeDialog,
  canCloseOnBackdrop = true,
  canCloseOnEscape = true,
  initialFocusRef,
  className,
}: DialogProps) {
  const baseId = useId();
  const titleId = `${baseId}-title`;
  const descriptionId = `${baseId}-description`;

  const panelRef = useRef<HTMLDivElement>(null);
  // Keep latest callbacks/options in refs so parent re-renders don't reset focus inside open inputs.
  const onCloseRef = useRef(onClose);
  const canCloseOnEscapeRef = useRef(canCloseOnEscape);

  useEffect(() => {
    onCloseRef.current = onClose;
    canCloseOnEscapeRef.current = canCloseOnEscape;
  });

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const previousFocusedElement =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const previousBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const panelElement = panelRef.current;
    if (panelElement) {
      const preferredTarget = initialFocusRef?.current;
      if (preferredTarget) {
        preferredTarget.focus();
      } else {
        const focusable = getFocusableElements(panelElement);
        if (focusable.length > 0) {
          focusable[0].focus();
        } else {
          panelElement.focus();
        }
      }
    }

    function handleKeyDown(event: globalThis.KeyboardEvent): void {
      if (event.key === "Escape") {
        if (canCloseOnEscapeRef.current) {
          event.preventDefault();
          onCloseRef.current();
        }
        return;
      }

      if (event.key !== "Tab" || !panelRef.current) {
        return;
      }

      const focusable = getFocusableElements(panelRef.current);
      if (focusable.length === 0) {
        event.preventDefault();
        panelRef.current.focus();
        return;
      }

      const firstElement = focusable[0];
      const lastElement = focusable[focusable.length - 1];
      const activeElement = document.activeElement;
      const isInsidePanel = panelRef.current.contains(activeElement);

      if (event.shiftKey) {
        if (!isInsidePanel || activeElement === firstElement) {
          event.preventDefault();
          lastElement.focus();
        }
        return;
      }

      if (!isInsidePanel || activeElement === lastElement) {
        event.preventDefault();
        firstElement.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousBodyOverflow;
      if (previousFocusedElement && previousFocusedElement.isConnected) {
        previousFocusedElement.focus();
      }
    };
  }, [isOpen, initialFocusRef]);

  if (!isOpen) {
    return null;
  }

  function handleBackdropClick(event: MouseEvent<HTMLDivElement>): void {
    if (canCloseOnBackdrop && event.target === event.currentTarget) {
      onClose();
    }
  }

  return (
    <div
      data-testid="dialog-backdrop"
      onClick={handleBackdropClick}
      className={BACKDROP_CLASSES}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        data-size={size}
        tabIndex={-1}
        className={joinClasses(
          PANEL_BASE_CLASSES,
          SIZE_CLASSES[size],
          className
        )}
      >
        <div className="flex items-start justify-between gap-4">
          <h2
            id={titleId}
            className="font-[family-name:var(--pf-font-display)] text-xl font-bold text-[var(--pf-ink)]"
          >
            {title}
          </h2>
          <Button
            variant="ghost"
            size="sm"
            iconOnly
            aria-label={closeLabel}
            onClick={onClose}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>

        {description ? (
          <div id={descriptionId} className="text-sm text-[var(--pf-muted)]">
            {description}
          </div>
        ) : null}

        <div className="text-sm text-[var(--pf-ink)]">{children}</div>

        {footer ? (
          <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}
