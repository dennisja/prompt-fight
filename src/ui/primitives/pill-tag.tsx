import type { ButtonHTMLAttributes, MouseEvent, ReactNode, Ref } from "react";

export type PillTagSize = "sm" | "md";

const BASE_CLASSES =
  "inline-flex cursor-pointer items-center justify-center rounded-full font-semibold select-none [border-width:var(--pf-border-width)] [border-style:var(--pf-border-style)] border-[color:var(--pf-border-color)] transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pf-accent)] active:translate-y-0.5 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none motion-reduce:active:translate-y-0";

const UNSELECTED_CLASSES =
  "bg-[var(--pf-surface)] text-[var(--pf-ink)] hover:bg-[var(--pf-surface-raised)]";

const SELECTED_CLASSES =
  "bg-[var(--pf-accent)] text-[var(--pf-accent-ink)] [box-shadow:var(--pf-shadow)] hover:brightness-105";

const SIZE_CLASSES: Record<PillTagSize, string> = {
  sm: "min-h-7 gap-1 px-2.5 py-1 text-xs",
  md: "min-h-9 gap-1.5 px-3.5 py-1.5 text-sm",
};

function joinClasses(...parts: Array<string | undefined | false>): string {
  return parts.filter(Boolean).join(" ");
}

export type PillTagProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "title"
> & {
  isSelected?: boolean;
  size?: PillTagSize;
  icon?: ReactNode;
  onSelectedChange?: (nextSelected: boolean) => void;
  ref?: Ref<HTMLButtonElement>;
};

export default function PillTag({
  isSelected = false,
  size = "md",
  icon,
  type = "button",
  className,
  children,
  onClick,
  onSelectedChange,
  ref,
  ...restProps
}: PillTagProps) {
  function handleClick(event: MouseEvent<HTMLButtonElement>): void {
    onClick?.(event);
    if (!event.defaultPrevented) {
      onSelectedChange?.(!isSelected);
    }
  }

  const resolvedClassName = joinClasses(
    BASE_CLASSES,
    isSelected ? SELECTED_CLASSES : UNSELECTED_CLASSES,
    SIZE_CLASSES[size],
    className
  );

  return (
    <button
      {...restProps}
      ref={ref}
      type={type}
      aria-pressed={isSelected}
      data-selected={isSelected ? "true" : "false"}
      data-size={size}
      onClick={handleClick}
      className={resolvedClassName}
    >
      {icon ? (
        <span className="inline-flex shrink-0 items-center" aria-hidden="true">
          {icon}
        </span>
      ) : null}
      {children}
    </button>
  );
}
