import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import MatchStageClient from "@/features/match-stage/match-stage-client";
import { getCurrentUser } from "@/lib/auth/session";
import { getMatchForUser } from "@/lib/matches";

const TEXT = {
  pageTitle: "Live Match Stage — PromptFight",
  pageDescription:
    "Watch three masked frontier models battle across escalating short-form rounds.",
} as const;

export const metadata: Metadata = {
  title: TEXT.pageTitle,
  description: TEXT.pageDescription,
};

type MatchStagePageProps = {
  params: Promise<{ id: string }>;
};

export default async function MatchStagePage({ params }: MatchStagePageProps) {
  const { id } = await params;
  const user = await getCurrentUser();

  if (!user) {
    redirect(`/sign-in?next=${encodeURIComponent(`/matches/${id}`)}`);
  }

  const match = await getMatchForUser(user.id, id);
  if (!match) {
    notFound();
  }

  return (
    <MatchStageClient
      initialMatch={match}
      initialMode2JudgedRoundsCount={user.mode2JudgedRoundsCount}
    />
  );
}
