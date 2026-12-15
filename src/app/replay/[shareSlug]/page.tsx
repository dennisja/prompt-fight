import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";

import ReplayTheater from "@/features/replay/replay-theater";
import {
  getArenaFormat,
  getArenaPack,
  type ArenaId,
  type FormatId,
} from "@/lib/arenas";
import { getCurrentUser } from "@/lib/auth/session";
import {
  getPublicReplayByShareSlug,
  resolveVoterKeyFromCookieValue,
  VOTER_COOKIE_NAME,
} from "@/lib/matches";

const TEXT = {
  fallbackTitle: "Replay Not Found — PromptFight",
  fallbackDescription:
    "Watch masked frontier AI models battle across escalating short-form rounds.",
  titleTemplate: (topic: string) => `${topic} — PromptFight Replay`,
  descriptionTemplate: (
    arenaName: string,
    formatName: string,
    mascots: string
  ) =>
    `${arenaName} · ${formatName}: ${mascots} went head-to-head. Vote to overrule the judge and guess which AI model is behind each mask.`,
} as const;

type ReplayPageProps = {
  params: Promise<{ shareSlug: string }>;
};

async function resolveViewerVoterKey(): Promise<string | null> {
  try {
    const user = await getCurrentUser();
    if (user) {
      return `user:${user.id}`;
    }
  } catch {
    // Public replay pages remain accessible even if session lookup fails.
  }

  try {
    const cookieStore = await cookies();
    const rawCookie = cookieStore.get(VOTER_COOKIE_NAME)?.value;
    return resolveVoterKeyFromCookieValue(rawCookie);
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: ReplayPageProps): Promise<Metadata> {
  const { shareSlug } = await params;
  const replay = await getPublicReplayByShareSlug(shareSlug);

  if (!replay) {
    return {
      title: TEXT.fallbackTitle,
      description: TEXT.fallbackDescription,
    };
  }

  const { match } = replay;
  const arena = getArenaPack(match.arenaId as ArenaId);
  const format = getArenaFormat(match.formatId as FormatId);
  const mascotNames = match.contestants.map((c) => c.displayName).join(" vs. ");
  const title = TEXT.titleTemplate(match.topic);
  const description = TEXT.descriptionTemplate(
    arena.shortName,
    format.name,
    mascotNames
  );

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "article",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function PublicReplayPage({ params }: ReplayPageProps) {
  const { shareSlug } = await params;
  const voterKey = await resolveViewerVoterKey();
  const replay = await getPublicReplayByShareSlug(shareSlug, voterKey);

  if (!replay) {
    notFound();
  }

  return (
    <ReplayTheater
      initialMatch={replay.match}
      initialOverruleStats={replay.overruleStatsByRoundId}
    />
  );
}
