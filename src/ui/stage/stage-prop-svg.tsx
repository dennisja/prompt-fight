import type { SVGAttributes } from "react";

import type { StageThemeId } from "@/ui/tokens/stage-themes";

const TEXT = {
  stagePropDefaultLabel: "Stage prop",
} as const;

export type StagePropSize = "sm" | "md" | "lg";

const PROP_SIZE_CLASSES: Record<StagePropSize, string> = {
  sm: "h-10 w-20",
  md: "h-14 w-28",
  lg: "h-18 w-36",
};

function joinClasses(...parts: Array<string | undefined | false>): string {
  return parts.filter(Boolean).join(" ");
}

function getPropVariantClasses(
  variant: StageThemeId,
  forcedTheme: StageThemeId | undefined
): string {
  if (forcedTheme !== undefined) {
    return forcedTheme === variant ? "block" : "hidden";
  }

  // Keep all three prop layers in one shared SVG skeleton so ancestor
  // `[data-stage-theme]` switches podium, stand-mic, and puppet-stick via CSS.
  if (variant === "arena") {
    return "block [[data-stage-theme=neon]_&]:hidden [[data-stage-theme=paper]_&]:hidden";
  }
  if (variant === "neon") {
    return "hidden [[data-stage-theme=neon]_&]:block";
  }
  return "hidden [[data-stage-theme=paper]_&]:block";
}

export type StagePropSvgProps = Omit<
  SVGAttributes<SVGSVGElement>,
  "title" | "children"
> & {
  theme?: StageThemeId;
  size?: StagePropSize;
  label?: string;
  isDecorative?: boolean;
};

/**
 * Single-skeleton stage prop SVG that displays a championship podium in `arena`,
 * a vintage stand-mic in `neon`, and a craft puppet stick in `paper`.
 */
export default function StagePropSvg({
  theme,
  size = "md",
  label,
  isDecorative = true,
  className,
  ...restProps
}: StagePropSvgProps) {
  const shouldExposeLabel = !isDecorative || Boolean(label);

  return (
    <svg
      {...restProps}
      viewBox="0 0 120 60"
      role={shouldExposeLabel ? "img" : undefined}
      aria-label={
        shouldExposeLabel ? (label ?? TEXT.stagePropDefaultLabel) : undefined
      }
      aria-hidden={shouldExposeLabel ? undefined : "true"}
      data-forced-theme={theme}
      data-size={size}
      className={joinClasses(
        "shrink-0 overflow-visible select-none",
        PROP_SIZE_CLASSES[size],
        className
      )}
    >
      <g
        data-prop-variant="arena"
        className={getPropVariantClasses("arena", theme)}
      >
        <path
          d="M14 10 Q14 6 18 6 H102 Q106 6 106 10 V16 H14 Z"
          fill="var(--pf-gold)"
          stroke="var(--pf-border-color)"
          strokeWidth="3"
        />
        <path
          d="M22 16 H98 L90 56 H30 Z"
          fill="var(--pf-accent)"
          stroke="var(--pf-border-color)"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path
          d="M60 23 L63 31 H72 L65 36 L68 44 L60 39 L52 44 L55 36 L48 31 H57 Z"
          fill="var(--pf-gold)"
          stroke="var(--pf-border-color)"
          strokeWidth="2"
        />
      </g>

      <g
        data-prop-variant="neon"
        className={getPropVariantClasses("neon", theme)}
      >
        <rect
          x="49"
          y="4"
          width="22"
          height="26"
          rx="11"
          fill="var(--pf-surface-raised)"
          stroke="var(--pf-accent)"
          strokeWidth="2.5"
        />
        <path
          d="M52 13 H68 M51 18 H69"
          stroke="var(--pf-accent)"
          strokeWidth="2"
        />
        <path
          d="M44 18 C44 33 76 33 76 18 M60 30 V52"
          fill="none"
          stroke="var(--pf-accent-2)"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <ellipse
          cx="60"
          cy="54"
          rx="24"
          ry="4"
          fill="var(--pf-surface-raised)"
          stroke="var(--pf-accent-2)"
          strokeWidth="2.5"
        />
      </g>

      <g
        data-prop-variant="paper"
        className={getPropVariantClasses("paper", theme)}
      >
        <rect
          x="52"
          y="4"
          width="16"
          height="54"
          rx="7"
          fill="#deb887"
          stroke="var(--pf-border-color)"
          strokeWidth="2.5"
          strokeDasharray="5 3"
        />
        <path
          d="M36 9 L84 7 L84 18 L36 20 Z"
          fill="var(--pf-surface-raised)"
          stroke="var(--pf-border-color)"
          strokeWidth="2"
        />
      </g>
    </svg>
  );
}
