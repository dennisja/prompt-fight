import type { HTMLAttributes, ReactNode, Ref } from "react";

export type BadgeVariant =
  "neutral" | "accent" | "gold" | "success" | "warning" | "danger";

export type BadgeSize = "sm" | "md";

const BASE_CLASSES =
  "inline-flex items-center gap-1.5 rounded-full border [border-style:var(--pf-border-style)] font-semibold tracking-wide whitespace-nowrap";

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  neutral:
    "bg-[var(--pf-surface-raised)] text-[var(--pf-ink)] border-[color:var(--pf-border-color)]",
  accent:
    "bg-[var(--pf-accent)] text-[var(--pf-accent-ink)] border-[color:var(--pf-border-color)]",
  gold: "bg-[var(--pf-gold)] text-[var(--pf-gold-ink)] border-[color:var(--pf-border-color)]",
  success:
    "bg-[var(--pf-success)] text-[var(--pf-success-ink)] border-[color:var(--pf-border-color)]",
  warning:
    "bg-[var(--pf-warning)] text-[var(--pf-warning-ink)] border-[color:var(--pf-border-color)]",
  danger:
    "bg-[var(--pf-danger)] text-[var(--pf-danger-ink)] border-[color:var(--pf-border-color)]",
};

const SIZE_CLASSES: Record<BadgeSize, string> = {
  sm: "px-2 py-0.5 text-xs",
  md: "px-3 py-1 text-xs sm:text-sm",
};

function joinClasses(...parts: Array<string | undefined | false>): string {
  return parts.filter(Boolean).join(" ");
}

export type BadgeProps = Omit<HTMLAttributes<HTMLSpanElement>, "title"> & {
  variant?: BadgeVariant;
  size?: BadgeSize;
  icon?: ReactNode;
  ref?: Ref<HTMLSpanElement>;
};

export default function Badge({
  variant = "neutral",
  size = "md",
  icon,
  className,
  children,
  ref,
  ...restProps
}: BadgeProps) {
  const resolvedClassName = joinClasses(
    BASE_CLASSES,
    VARIANT_CLASSES[variant],
    SIZE_CLASSES[size],
    className
  );

  return (
    <span
      {...restProps}
      ref={ref}
      data-variant={variant}
      data-size={size}
      className={resolvedClassName}
    >
      {icon ? (
        <span className="inline-flex shrink-0 items-center" aria-hidden="true">
          {icon}
        </span>
      ) : null}
      {children}
    </span>
  );
}
