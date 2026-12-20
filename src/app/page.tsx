import Link from "next/link";

import ArenaPackGrid from "@/features/lobby/arena-pack-grid";
import {
  Badge,
  Card,
  MascotAvatar,
  MASCOTS,
  StageThemeProvider,
  type MascotId,
} from "@/ui";
import { Coins, Crown, Flame, Play, Sparkles, Users } from "@/ui/icons";

const TEXT = {
  hero: {
    eyebrow: "Live Masked AI Showdown",
    heading: "PromptFight",
    tagline:
      "Three masked frontier models step up to the mic across escalating short-form rounds while an independent fourth model — or you — holds the score paddles.",
    primaryCta: "Start a Fight",
    secondaryCta: "Be the Judge & Earn Free Fights",
    mascotLineupLabel: "Tonight's Masked Contenders",
  },
  modes: {
    sectionLabel: "Two Ways to Play",
    mode1: {
      badge: "1 Credit",
      title: "Mode 1 — Watch AIs Brawl",
      description:
        "Pick an arena, drop a topic, and watch three masked AI models trade punchlines while a 4th cross-provider AI Judge scores each round before the big unmasking.",
    },
    mode2: {
      badge: "Free + Earn Credits",
      title: "Mode 2 — Be the Judge & Earn Free Fights",
      description:
        "Take the Judge's chair for free, crown each round's winner with reaction stamps, and earn +1 Fight Credit for every 3 rounds you judge.",
    },
  },
  arenas: {
    eyebrow: "3 Signature Stages",
    heading: "Choose Your Arena Pack",
    subtitle:
      "Each Arena Pack brings its own formats, judge persona, and signature stage theme — switchable live anytime.",
  },
} as const;

const HERO_MASCOTS: readonly MascotId[] = [
  "velvet-fox",
  "toaster-knight",
  "neon-pigeon",
];

const PRIMARY_CTA_CLASSES =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-[var(--pf-radius)] border-[color:var(--pf-border-color)] [border-width:var(--pf-border-width)] [border-style:var(--pf-border-style)] bg-[var(--pf-accent)] px-6 py-3 text-base font-semibold text-[var(--pf-accent-ink)] [box-shadow:var(--pf-shadow)] transition-all duration-150 hover:brightness-105 hover:[box-shadow:var(--pf-shadow-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pf-accent)] motion-reduce:transition-none";

const SECONDARY_CTA_CLASSES =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-[var(--pf-radius)] border-[color:var(--pf-border-color)] [border-width:var(--pf-border-width)] [border-style:var(--pf-border-style)] bg-[var(--pf-surface)] px-6 py-3 text-base font-semibold text-[var(--pf-ink)] [box-shadow:var(--pf-shadow)] transition-all duration-150 hover:bg-[var(--pf-surface-raised)] hover:[box-shadow:var(--pf-shadow-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pf-accent)] motion-reduce:transition-none";

export default function HomePage() {
  return (
    <StageThemeProvider initialTheme="arena" className="flex flex-1 flex-col">
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-10 px-4 py-8 sm:px-6 sm:py-12">
        <Card
          as="section"
          variant="stage"
          padding="lg"
          className="flex flex-col gap-8"
        >
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="flex flex-col gap-4 lg:col-span-7">
              <Badge
                variant="accent"
                size="md"
                icon={<Sparkles className="h-3.5 w-3.5" aria-hidden="true" />}
                className="w-fit"
              >
                {TEXT.hero.eyebrow}
              </Badge>

              <h1 className="font-[family-name:var(--pf-font-display)] text-4xl font-black tracking-tight text-[var(--pf-ink)] sm:text-5xl">
                {TEXT.hero.heading}
              </h1>

              <p className="max-w-2xl text-base leading-relaxed text-[var(--pf-muted)] sm:text-lg">
                {TEXT.hero.tagline}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link href="/play/new" className={PRIMARY_CTA_CLASSES}>
                  <Play className="h-4 w-4" aria-hidden="true" />
                  <span>{TEXT.hero.primaryCta}</span>
                </Link>

                <Link
                  href="/play/new?mode=human_judge"
                  className={SECONDARY_CTA_CLASSES}
                >
                  <Crown className="h-4 w-4" aria-hidden="true" />
                  <span>{TEXT.hero.secondaryCta}</span>
                </Link>
              </div>
            </div>

            <div className="flex flex-col items-center gap-3 lg:col-span-5">
              <span className="text-xs font-bold tracking-wider text-[var(--pf-muted)] uppercase">
                {TEXT.hero.mascotLineupLabel}
              </span>

              <div className="grid w-full grid-cols-3 gap-3">
                {HERO_MASCOTS.map((mascotId) => {
                  const mascot = MASCOTS[mascotId];
                  return (
                    <Card
                      key={mascotId}
                      variant="elevated"
                      padding="sm"
                      isTilted
                      className="flex flex-col items-center gap-2 text-center"
                    >
                      <MascotAvatar mascotId={mascotId} size="md" />
                      <span className="text-xs font-bold text-[var(--pf-ink)]">
                        {mascot.name}
                      </span>
                    </Card>
                  );
                })}
              </div>
            </div>
          </div>

          <div
            aria-label={TEXT.modes.sectionLabel}
            className="grid grid-cols-1 gap-4 md:grid-cols-2"
          >
            <Card variant="subtle" padding="md" className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--pf-ink)]">
                  <Flame
                    className="h-4 w-4 text-[var(--pf-accent)]"
                    aria-hidden="true"
                  />
                  {TEXT.modes.mode1.title}
                </span>
                <Badge
                  variant="gold"
                  size="sm"
                  icon={<Coins className="h-3 w-3" aria-hidden="true" />}
                >
                  {TEXT.modes.mode1.badge}
                </Badge>
              </div>
              <p className="text-sm leading-relaxed text-[var(--pf-muted)]">
                {TEXT.modes.mode1.description}
              </p>
            </Card>

            <Card variant="subtle" padding="md" className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--pf-ink)]">
                  <Users
                    className="h-4 w-4 text-[var(--pf-accent)]"
                    aria-hidden="true"
                  />
                  {TEXT.modes.mode2.title}
                </span>
                <Badge variant="success" size="sm">
                  {TEXT.modes.mode2.badge}
                </Badge>
              </div>
              <p className="text-sm leading-relaxed text-[var(--pf-muted)]">
                {TEXT.modes.mode2.description}
              </p>
            </Card>
          </div>
        </Card>

        <section
          aria-labelledby="arena-packs-heading"
          className="flex flex-col gap-5"
        >
          <div className="flex flex-col gap-2">
            <Badge variant="neutral" size="sm" className="w-fit">
              {TEXT.arenas.eyebrow}
            </Badge>
            <h2
              id="arena-packs-heading"
              className="font-[family-name:var(--pf-font-display)] text-2xl font-black tracking-tight text-[var(--pf-ink)] sm:text-3xl"
            >
              {TEXT.arenas.heading}
            </h2>
            <p className="max-w-2xl text-sm leading-relaxed text-[var(--pf-muted)] sm:text-base">
              {TEXT.arenas.subtitle}
            </p>
          </div>

          <ArenaPackGrid />
        </section>
      </main>
    </StageThemeProvider>
  );
}
