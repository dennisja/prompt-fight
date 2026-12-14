import type { ButtonHTMLAttributes, ReactNode, Ref } from "react";

import { Loader2 } from "@/ui/icons";

const TEXT = {
  loadingFallback: "Loading",
  missingIconOnlyLabelError:
    "Button with `iconOnly` requires a non-empty `aria-label` for accessibility.",
} as const;

export type ButtonVariant =
  "primary" | "secondary" | "ghost" | "danger" | "stamp";

export type ButtonSize = "sm" | "md" | "lg";

const BASE_CLASSES =
  "inline-flex cursor-pointer items-center justify-center rounded-[var(--pf-radius)] font-semibold select-none transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pf-accent)] active:translate-y-0.5 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none motion-reduce:active:translate-y-0";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-[var(--pf-accent)] text-[var(--pf-accent-ink)] border-[color:var(--pf-border-color)] [border-width:var(--pf-border-width)] [border-style:var(--pf-border-style)] [box-shadow:var(--pf-shadow)] hover:brightness-105 hover:[box-shadow:var(--pf-shadow-hover)]",
  secondary:
    "bg-[var(--pf-surface)] text-[var(--pf-ink)] border-[color:var(--pf-border-color)] [border-width:var(--pf-border-width)] [border-style:var(--pf-border-style)] [box-shadow:var(--pf-shadow)] hover:bg-[var(--pf-surface-raised)] hover:[box-shadow:var(--pf-shadow-hover)]",
  ghost:
    "bg-transparent text-[var(--pf-ink)] border-transparent [border-width:var(--pf-border-width)] border-solid shadow-none hover:bg-[var(--pf-surface-raised)]",
  danger:
    "bg-[var(--pf-danger)] text-[var(--pf-danger-ink)] border-[color:var(--pf-border-color)] [border-width:var(--pf-border-width)] [border-style:var(--pf-border-style)] [box-shadow:var(--pf-shadow)] hover:brightness-105 hover:[box-shadow:var(--pf-shadow-hover)]",
  stamp:
    "bg-[var(--pf-gold)] text-[var(--pf-gold-ink)] border-[color:var(--pf-border-color)] [border-width:var(--pf-border-width)] [border-style:var(--pf-border-style)] [box-shadow:var(--pf-shadow)] [transform:rotate(var(--pf-card-tilt))] font-[family-name:var(--pf-font-display)] uppercase tracking-wider hover:[box-shadow:var(--pf-shadow-hover)] motion-reduce:transform-none",
};

const STANDARD_SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "min-h-8 px-3 py-1.5 text-xs gap-1.5",
  md: "min-h-10 px-4 py-2 text-sm gap-2",
  lg: "min-h-12 px-6 py-3 text-base gap-2.5",
};

const ICON_ONLY_SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "h-8 w-8 p-0 text-xs",
  md: "h-10 w-10 p-0 text-sm",
  lg: "h-12 w-12 p-0 text-base",
};

const SPINNER_SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "h-3.5 w-3.5 shrink-0 animate-spin",
  md: "h-4 w-4 shrink-0 animate-spin",
  lg: "h-5 w-5 shrink-0 animate-spin",
};

type SharedButtonProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "title"
> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  loadingText?: string;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  ref?: Ref<HTMLButtonElement>;
};

type StandardButtonProps = SharedButtonProps & {
  iconOnly?: false;
};

type IconOnlyButtonProps = SharedButtonProps & {
  iconOnly: true;
  "aria-label": string;
};

function joinClasses(...parts: Array<string | undefined | false>): string {
  return parts.filter(Boolean).join(" ");
}

export type ButtonProps = StandardButtonProps | IconOnlyButtonProps;

export default function Button({
  variant = "primary",
  size = "md",
  iconOnly = false,
  isLoading = false,
  loadingText,
  leftIcon,
  rightIcon,
  disabled,
  type = "button",
  className,
  children,
  ref,
  ...restProps
}: ButtonProps) {
  const ariaLabel = restProps["aria-label"];

  if (iconOnly && (!ariaLabel || ariaLabel.trim().length === 0)) {
    throw new Error(TEXT.missingIconOnlyLabelError);
  }

  const isDisabled = Boolean(disabled || isLoading);
  const sizeClass = iconOnly
    ? ICON_ONLY_SIZE_CLASSES[size]
    : STANDARD_SIZE_CLASSES[size];

  const resolvedClassName = joinClasses(
    BASE_CLASSES,
    VARIANT_CLASSES[variant],
    sizeClass,
    className
  );

  const spinner = (
    <Loader2
      className={SPINNER_SIZE_CLASSES[size]}
      aria-hidden="true"
      data-testid="button-loading-spinner"
    />
  );

  if (iconOnly) {
    return (
      <button
        {...restProps}
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-busy={isLoading || undefined}
        data-variant={variant}
        data-size={size}
        data-icon-only="true"
        className={resolvedClassName}
      >
        {isLoading ? spinner : children}
      </button>
    );
  }

  const visibleLabel = isLoading && loadingText ? loadingText : children;
  const needsScreenReaderFallback =
    isLoading && !visibleLabel && (!ariaLabel || ariaLabel.trim().length === 0);

  return (
    <button
      {...restProps}
      ref={ref}
      type={type}
      disabled={isDisabled}
      aria-busy={isLoading || undefined}
      data-variant={variant}
      data-size={size}
      className={resolvedClassName}
    >
      {isLoading ? spinner : leftIcon}
      {visibleLabel}
      {needsScreenReaderFallback ? (
        <span className="sr-only">{TEXT.loadingFallback}</span>
      ) : null}
      {!isLoading ? rightIcon : null}
    </button>
  );
}
