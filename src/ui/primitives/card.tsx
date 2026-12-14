import type { HTMLAttributes, Ref } from "react";

export type CardVariant = "elevated" | "stage" | "subtle";

export type CardPadding = "none" | "sm" | "md" | "lg";

export type CardElement = "div" | "section" | "article" | "aside";

const BASE_CLASSES = "rounded-[var(--pf-radius)] text-[var(--pf-ink)]";

const VARIANT_CLASSES: Record<CardVariant, string> = {
  elevated:
    "bg-[var(--pf-surface)] border-[color:var(--pf-border-color)] [border-width:var(--pf-border-width)] [border-style:var(--pf-border-style)] [box-shadow:var(--pf-shadow)]",
  stage:
    "bg-[var(--pf-surface-raised)] border-[color:var(--pf-accent)] [border-width:var(--pf-border-width)] [border-style:var(--pf-border-style)] [box-shadow:var(--pf-shadow)]",
  subtle:
    "bg-[var(--pf-surface-raised)] border border-[color:var(--pf-border-color)] [border-style:var(--pf-border-style)] shadow-none",
};

const PADDING_CLASSES: Record<CardPadding, string> = {
  none: "p-0",
  sm: "p-3",
  md: "p-5",
  lg: "p-7",
};

const TILTED_CLASSES =
  "[transform:rotate(var(--pf-card-tilt))] motion-reduce:transform-none";

const INTERACTIVE_CLASSES =
  "transition-all duration-150 hover:-translate-y-0.5 hover:[box-shadow:var(--pf-shadow-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pf-accent)] motion-reduce:transition-none motion-reduce:hover:translate-y-0";

function joinClasses(...parts: Array<string | undefined | false>): string {
  return parts.filter(Boolean).join(" ");
}

function assignElementRef(
  ref: Ref<HTMLDivElement> | Ref<HTMLElement> | undefined,
  node: HTMLElement | null
): void {
  if (!ref) {
    return;
  }

  if (typeof ref === "function") {
    (ref as (instance: HTMLElement | null) => void)(node);
    return;
  }

  (ref as { current: HTMLElement | null }).current = node;
}

export type CardProps = Omit<HTMLAttributes<HTMLElement>, "title"> & {
  as?: CardElement;
  variant?: CardVariant;
  padding?: CardPadding;
  isTilted?: boolean;
  isInteractive?: boolean;
  ref?: Ref<HTMLDivElement> | Ref<HTMLElement>;
};

export default function Card({
  as: Component = "div",
  variant = "elevated",
  padding = "md",
  isTilted = false,
  isInteractive = false,
  className,
  children,
  ref,
  ...restProps
}: CardProps) {
  const resolvedClassName = joinClasses(
    BASE_CLASSES,
    VARIANT_CLASSES[variant],
    PADDING_CLASSES[padding],
    isTilted && TILTED_CLASSES,
    isInteractive && INTERACTIVE_CLASSES,
    className
  );

  return (
    <Component
      {...restProps}
      ref={
        ref
          ? (node: HTMLElement | null) => assignElementRef(ref, node)
          : undefined
      }
      data-variant={variant}
      data-padding={padding}
      data-tilted={isTilted ? "true" : undefined}
      data-interactive={isInteractive ? "true" : undefined}
      className={resolvedClassName}
    >
      {children}
    </Component>
  );
}
