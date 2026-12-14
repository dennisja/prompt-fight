import type { SVGAttributes } from "react";

import MascotFaceSvg, {
  MASCOT_IDS,
  type MascotId,
} from "@/ui/stage/mascot-faces";
import StagePropSvg, {
  type StagePropSize,
  type StagePropSvgProps,
} from "@/ui/stage/stage-prop-svg";

const TEXT = {
  mascots: {
    "velvet-fox": {
      name: "Velvet Fox",
      archetype: "Sly Lounge Wit",
      tagline: "Velvet tuxedo collar, gold domino mask, surgical punchlines",
    },
    "toaster-knight": {
      name: "Toaster Knight",
      archetype: "Chrome Deadpan Champion",
      tagline: "Pop-up visor helm serving extra-crispy burns on timer",
    },
    "neon-pigeon": {
      name: "Neon Pigeon",
      archetype: "Rooftop Heckler",
      tagline: "Shutter-shade street philosopher who fears no bread crumb",
    },
    "brass-owl": {
      name: "Brass Owl",
      archetype: "Clockwork Rhetorician",
      tagline: "Monocled night scholar armed with precision footnotes",
    },
    "disco-badger": {
      name: "Disco Badger",
      archetype: "Glitter Brawl Specialist",
      tagline: "Star-framed showstopper bringing fearless groove and claws",
    },
    "professor-cactus": {
      name: "Professor Cactus",
      archetype: "Prickly Peer Reviewer",
      tagline: "Tenured succulent delivering dry wit with maximum sting",
    },
  },
} as const;

export {
  MASCOT_IDS,
  StagePropSvg,
  type MascotId,
  type StagePropSize,
  type StagePropSvgProps,
};

export type MascotMetadata = {
  id: MascotId;
  name: string;
  archetype: string;
  tagline: string;
};

export type MascotAvatarSize = "sm" | "md" | "lg" | "xl";

export const MASCOTS: Record<MascotId, MascotMetadata> = {
  "velvet-fox": { id: "velvet-fox", ...TEXT.mascots["velvet-fox"] },
  "toaster-knight": { id: "toaster-knight", ...TEXT.mascots["toaster-knight"] },
  "neon-pigeon": { id: "neon-pigeon", ...TEXT.mascots["neon-pigeon"] },
  "brass-owl": { id: "brass-owl", ...TEXT.mascots["brass-owl"] },
  "disco-badger": { id: "disco-badger", ...TEXT.mascots["disco-badger"] },
  "professor-cactus": {
    id: "professor-cactus",
    ...TEXT.mascots["professor-cactus"],
  },
};

export const MASCOT_LIST: readonly MascotMetadata[] = MASCOT_IDS.map(
  (id) => MASCOTS[id]
);

const AVATAR_SIZE_CLASSES: Record<MascotAvatarSize, string> = {
  sm: "h-12 w-12",
  md: "h-16 w-16",
  lg: "h-22 w-22",
  xl: "h-28 w-28",
};

function joinClasses(...parts: Array<string | undefined | false>): string {
  return parts.filter(Boolean).join(" ");
}

export function isMascotId(value: unknown): value is MascotId {
  return (
    typeof value === "string" &&
    (MASCOT_IDS as readonly string[]).includes(value)
  );
}

export type MascotAvatarProps = Omit<
  SVGAttributes<SVGSVGElement>,
  "title" | "children"
> & {
  mascotId: MascotId;
  size?: MascotAvatarSize;
  label?: string;
  isDecorative?: boolean;
};

/**
 * Renders one of PromptFight's 6 masked mascot personas as an accessible inline SVG.
 */
export default function MascotAvatar({
  mascotId,
  size = "md",
  label,
  isDecorative = false,
  className,
  ...restProps
}: MascotAvatarProps) {
  const mascot = MASCOTS[mascotId];
  const resolvedLabel = label ?? mascot.name;

  return (
    <svg
      {...restProps}
      viewBox="0 0 80 80"
      role={isDecorative ? undefined : "img"}
      aria-label={isDecorative ? undefined : resolvedLabel}
      aria-hidden={isDecorative ? "true" : undefined}
      data-mascot-id={mascotId}
      data-size={size}
      className={joinClasses(
        "shrink-0 overflow-visible select-none",
        AVATAR_SIZE_CLASSES[size],
        className
      )}
    >
      <circle
        cx="40"
        cy="42"
        r="34"
        fill="var(--pf-surface-raised)"
        stroke="var(--pf-border-color)"
        strokeWidth="2.5"
      />
      <MascotFaceSvg mascotId={mascotId} />
    </svg>
  );
}
