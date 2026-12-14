"use client";

import {
  Badge,
  Button,
  Card,
  Coins,
  Flame,
  Sparkles,
  Tooltip,
  Trophy,
  type BadgeVariant,
  type ButtonSize,
  type ButtonVariant,
} from "@/ui";

const TEXT = {
  actionsHeading: "Actions, Badges & Surfaces",
  actionsSubtitle:
    "Buttons, status badges, and surface cards adapt borders, shadows, and fonts via semantic CSS tokens.",
  buttonVariants: {
    primary: "Primary Fight",
    secondary: "Secondary",
    ghost: "Ghost",
    danger: "Forfeit",
    stamp: "Stamp CTA",
  },
  buttonSizes: { sm: "Small", md: "Medium", lg: "Large" },
  loadingButton: "Summoning",
  tooltipHint: "Spark bonus round",
  iconButtonAria: "Spark bonus round",
  badges: {
    neutral: "3 Rounds",
    accent: "Live Arena",
    gold: "3 Credits",
    success: "Verified",
    warning: "Curveball",
    danger: "0 Credits",
  },
  cards: {
    elevatedTitle: "Elevated Surface",
    elevatedBody: "Standard card reading --pf-surface and --pf-shadow.",
    stageTitle: "Stage Spotlight",
    stageBody: "Accent-framed raised card for featured matchups.",
    subtleTitle: "Tilted Subtle Note",
    subtleBody: "Applies --pf-card-tilt in Paper Cutout Stage.",
  },
} as const;

const BUTTON_VARIANTS: readonly ButtonVariant[] = [
  "primary",
  "secondary",
  "ghost",
  "danger",
  "stamp",
];

const BUTTON_SIZES: readonly ButtonSize[] = ["sm", "md", "lg"];

const BADGE_VARIANTS: readonly BadgeVariant[] = [
  "neutral",
  "accent",
  "gold",
  "success",
  "warning",
  "danger",
];

export default function UiPrimitivesShowcase() {
  return (
    <Card
      as="section"
      variant="elevated"
      padding="lg"
      className="flex flex-col gap-6"
    >
      <div>
        <h2 className="font-[family-name:var(--pf-font-display)] text-xl font-bold">
          {TEXT.actionsHeading}
        </h2>
        <p className="mt-1 text-sm text-[var(--pf-muted)]">
          {TEXT.actionsSubtitle}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {BUTTON_VARIANTS.map((variant) => (
          <Button key={variant} variant={variant}>
            {TEXT.buttonVariants[variant]}
          </Button>
        ))}
        <Button
          variant="secondary"
          isLoading
          loadingText={TEXT.loadingButton}
        />
        <Tooltip content={TEXT.tooltipHint}>
          <Button variant="secondary" iconOnly aria-label={TEXT.iconButtonAria}>
            <Sparkles className="h-4 w-4" aria-hidden="true" />
          </Button>
        </Tooltip>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {BUTTON_SIZES.map((size) => (
          <Button
            key={size}
            variant="secondary"
            size={size}
            leftIcon={<Trophy className="h-4 w-4" aria-hidden="true" />}
          >
            {TEXT.buttonSizes[size]}
          </Button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {BADGE_VARIANTS.map((variant) => (
          <Badge
            key={variant}
            variant={variant}
            icon={
              variant === "gold" ? (
                <Coins className="h-3.5 w-3.5" />
              ) : variant === "accent" ? (
                <Flame className="h-3.5 w-3.5" />
              ) : undefined
            }
          >
            {TEXT.badges[variant]}
          </Badge>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card variant="elevated" padding="md">
          <h3 className="font-[family-name:var(--pf-font-display)] font-bold">
            {TEXT.cards.elevatedTitle}
          </h3>
          <p className="mt-1 text-xs text-[var(--pf-muted)]">
            {TEXT.cards.elevatedBody}
          </p>
        </Card>
        <Card variant="stage" padding="md" isInteractive>
          <h3 className="font-[family-name:var(--pf-font-display)] font-bold">
            {TEXT.cards.stageTitle}
          </h3>
          <p className="mt-1 text-xs text-[var(--pf-muted)]">
            {TEXT.cards.stageBody}
          </p>
        </Card>
        <Card variant="subtle" padding="md" isTilted>
          <h3 className="font-[family-name:var(--pf-font-display)] font-bold">
            {TEXT.cards.subtleTitle}
          </h3>
          <p className="mt-1 text-xs text-[var(--pf-muted)]">
            {TEXT.cards.subtleBody}
          </p>
        </Card>
      </div>
    </Card>
  );
}
