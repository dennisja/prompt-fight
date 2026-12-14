"use client";

import {
  Badge,
  Card,
  MASCOT_LIST,
  MascotAvatar,
  Sparkles,
  STAGE_THEME_LIST,
  StagePropSvg,
  StageThemePicker,
  StageThemeProvider,
  useStageTheme,
} from "@/ui";

import UiFormsOverlaysShowcase from "./ui-forms-overlays-showcase";
import UiPrimitivesShowcase from "./ui-primitives-showcase";
import UiStageShowcase from "./ui-stage-showcase";

const TEXT = {
  eyebrow: "/ui Design System",
  pageTitle: "PromptFight Theatrical Stage & Component Gallery",
  tokensHeading: "Semantic Stage Theme Tokens",
  rosterHeading: "Masked Mascot Roster & Theme-Reactive Props",
  rosterSubtitle:
    "Six SVG personas plus single-skeleton stage props (Arena podium, Neon stand-mic, Paper puppet stick).",
  propPreviewLabel: (shortLabel: string) => `${shortLabel} Prop`,
  activeThemeBadge: (emoji: string, label: string) => `${emoji} ${label}`,
} as const;

const TOKEN_SWATCHES = [
  { name: "--pf-canvas", bgClass: "bg-[var(--pf-canvas)]" },
  { name: "--pf-surface", bgClass: "bg-[var(--pf-surface)]" },
  { name: "--pf-surface-raised", bgClass: "bg-[var(--pf-surface-raised)]" },
  { name: "--pf-ink", bgClass: "bg-[var(--pf-ink)]" },
  { name: "--pf-accent", bgClass: "bg-[var(--pf-accent)]" },
  { name: "--pf-accent-2", bgClass: "bg-[var(--pf-accent-2)]" },
  { name: "--pf-gold", bgClass: "bg-[var(--pf-gold)]" },
  { name: "--pf-success", bgClass: "bg-[var(--pf-success)]" },
  { name: "--pf-warning", bgClass: "bg-[var(--pf-warning)]" },
  { name: "--pf-danger", bgClass: "bg-[var(--pf-danger)]" },
] as const;

function UiGalleryContent() {
  const { themeMeta } = useStageTheme();

  return (
    <div className="min-h-screen pb-16">
      <header className="sticky top-0 z-30 border-b border-[color:var(--pf-border-color)] [border-bottom-style:var(--pf-border-style)] bg-[var(--pf-canvas)]/92 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                variant="accent"
                size="sm"
                icon={<Sparkles className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                {TEXT.eyebrow}
              </Badge>
              <Badge variant="gold" size="sm">
                {TEXT.activeThemeBadge(themeMeta.emoji, themeMeta.label)}
              </Badge>
            </div>
            <h1 className="font-[family-name:var(--pf-font-display)] text-xl font-black tracking-tight sm:text-2xl">
              {TEXT.pageTitle}
            </h1>
            <p className="text-xs text-[var(--pf-muted)] sm:text-sm">
              {themeMeta.tagline}
            </p>
          </div>

          <StageThemePicker />
        </div>
      </header>

      <main className="mx-auto mt-8 flex max-w-6xl flex-col gap-8 px-4 sm:px-6">
        <Card as="section" variant="elevated" padding="md">
          <h2 className="font-[family-name:var(--pf-font-display)] text-base font-bold">
            {TEXT.tokensHeading}
          </h2>
          <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
            {TOKEN_SWATCHES.map((swatch) => (
              <div
                key={swatch.name}
                className="flex items-center gap-2.5 rounded-[var(--pf-radius)] border border-[color:var(--pf-border-color)] [border-style:var(--pf-border-style)] bg-[var(--pf-surface)] px-2.5 py-2"
              >
                <span
                  aria-hidden="true"
                  className={`h-6 w-6 shrink-0 rounded-full border border-[color:var(--pf-border-color)] ${swatch.bgClass}`}
                />
                <code className="truncate text-[11px] font-semibold">
                  {swatch.name}
                </code>
              </div>
            ))}
          </div>
        </Card>

        <UiStageShowcase />

        <Card
          as="section"
          variant="elevated"
          padding="lg"
          className="flex flex-col gap-6"
        >
          <div>
            <h2 className="font-[family-name:var(--pf-font-display)] text-xl font-bold">
              {TEXT.rosterHeading}
            </h2>
            <p className="mt-1 text-sm text-[var(--pf-muted)]">
              {TEXT.rosterSubtitle}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {MASCOT_LIST.map((mascot) => (
              <Card
                key={mascot.id}
                variant="subtle"
                padding="sm"
                className="flex flex-col items-center gap-2 text-center"
              >
                <MascotAvatar mascotId={mascot.id} size="md" />
                <div>
                  <p className="font-[family-name:var(--pf-font-display)] text-sm font-bold">
                    {mascot.name}
                  </p>
                  <p className="text-[11px] text-[var(--pf-muted)]">
                    {mascot.archetype}
                  </p>
                </div>
              </Card>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            {STAGE_THEME_LIST.map((themeItem) => (
              <Card
                key={themeItem.id}
                variant="subtle"
                padding="sm"
                className="flex items-center justify-between gap-3"
              >
                <span className="text-xs font-bold">
                  {TEXT.propPreviewLabel(themeItem.shortLabel)}
                </span>
                <StagePropSvg
                  theme={themeItem.id}
                  size="sm"
                  isDecorative={false}
                  label={TEXT.propPreviewLabel(themeItem.shortLabel)}
                />
              </Card>
            ))}
          </div>
        </Card>

        <UiPrimitivesShowcase />
        <UiFormsOverlaysShowcase />
      </main>
    </div>
  );
}

export default function UiKitchenSinkPage() {
  return (
    <StageThemeProvider persistKey="pf-ui-gallery-theme">
      <UiGalleryContent />
    </StageThemeProvider>
  );
}
