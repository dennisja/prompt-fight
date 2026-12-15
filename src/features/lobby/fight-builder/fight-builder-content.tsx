"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

import OutOfCreditsDialog from "@/features/credits/out-of-credits-dialog";
import ArenaFormatSteps from "@/features/lobby/fight-builder/arena-format-steps";
import {
  clearFightBuilderDraft,
  saveFightBuilderDraft,
} from "@/features/lobby/fight-builder/draft-storage";
import ModeTopicSteps from "@/features/lobby/fight-builder/mode-topic-steps";
import StagePreview from "@/features/lobby/fight-builder/stage-preview";
import SubmitActions from "@/features/lobby/fight-builder/submit-actions";
import { submitMatchRequest } from "@/features/lobby/fight-builder/submit-match";
import {
  getArenaFormat,
  getArenaPack,
  getJudgePersona,
  listFormatsForArena,
  validateMatchTopic,
  type ArenaId,
  type FormatId,
  type JudgePersonaId,
} from "@/lib/arenas";
import type { MatchMode } from "@/lib/matches/schemas";
import { Badge, useStageTheme } from "@/ui";
import { Sparkles } from "@/ui/icons";

const TEXT = {
  eyebrow: "Fight Builder",
  heading: "Set Up Your Masked Showdown",
  subtitle:
    "Choose an arena, format, game mode, and prompt. Your stage theme snaps to the arena automatically — override it live anytime.",
  outOfCreditsFallback:
    "You are out of Fight Credits for Mode 1. Top up credits or switch to Mode 2 to judge for free and earn credits.",
  genericError: "Could not start the match. Please try again.",
} as const;

type SubmitFeedback = {
  kind: "out_of_credits" | "error";
  message: string;
} | null;

export type FightBuilderContentProps = {
  arenaId: ArenaId;
  onArenaChange: (nextArenaId: ArenaId) => void;
  initialFormatId: FormatId;
  initialMode: MatchMode;
  initialJudgePersonaId?: JudgePersonaId;
  initialTopic?: string;
};

export default function FightBuilderContent({
  arenaId,
  onArenaChange,
  initialFormatId,
  initialMode,
  initialJudgePersonaId,
  initialTopic = "",
}: FightBuilderContentProps) {
  const router = useRouter();
  const { theme } = useStageTheme();
  const arena = getArenaPack(arenaId);
  const formats = listFormatsForArena(arenaId);

  const [formatId, setFormatId] = useState<FormatId>(initialFormatId);
  const [mode, setMode] = useState<MatchMode>(initialMode);
  const [judgePersonaId, setJudgePersonaId] = useState<JudgePersonaId>(
    initialJudgePersonaId ?? arena.defaultJudgePersonaId
  );
  const [topic, setTopic] = useState(initialTopic);
  const [topicError, setTopicError] = useState<string | undefined>();
  const [feedback, setFeedback] = useState<SubmitFeedback>(null);
  const [isOutOfCreditsOpen, setIsOutOfCreditsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const hasMountedRef = useRef(false);

  const selectedFormat = getArenaFormat(formatId);
  const selectedJudge = getJudgePersona(judgePersonaId);

  // Persist user edits so navigating to Sign In (via header or 401) keeps their setup.
  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    saveFightBuilderDraft({
      arenaId,
      formatId,
      mode,
      judgePersonaId,
      stageTheme: theme,
      topic,
    });
  }, [arenaId, formatId, mode, judgePersonaId, theme, topic]);

  function validateTopicFor(nextFormatId: FormatId, nextTopic: string): void {
    const check = validateMatchTopic({
      formatId: nextFormatId,
      topic: nextTopic,
    });
    setTopicError(check.ok ? undefined : check.reason);
  }

  function handleSelectArena(nextArenaId: ArenaId): void {
    const nextArena = getArenaPack(nextArenaId);
    const firstFormat = listFormatsForArena(nextArenaId)[0];
    onArenaChange(nextArenaId);
    if (firstFormat) {
      setFormatId(firstFormat.id);
    }
    setJudgePersonaId(nextArena.defaultJudgePersonaId);
    setTopicError(undefined);
    setFeedback(null);
  }

  function handleSelectFormat(nextFormatId: FormatId): void {
    setFormatId(nextFormatId);
    if (topic.trim().length > 0) {
      validateTopicFor(nextFormatId, topic);
      return;
    }
    setTopicError(undefined);
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ): Promise<void> {
    event.preventDefault();
    setFeedback(null);

    const validation = validateMatchTopic({ formatId, topic });
    if (!validation.ok) {
      setTopicError(validation.reason);
      return;
    }

    setTopicError(undefined);
    setIsSubmitting(true);

    const outcome = await submitMatchRequest({
      mode,
      arenaId,
      formatId,
      stageTheme: theme,
      judgePersonaId,
      topic: validation.sanitizedTopic,
      totalRounds: selectedFormat.defaultRounds,
    });

    setIsSubmitting(false);

    if (outcome.kind === "unauthorized") {
      saveFightBuilderDraft({
        arenaId,
        formatId,
        mode,
        judgePersonaId,
        stageTheme: theme,
        topic: validation.sanitizedTopic,
      });
      router.push(`/sign-in?next=${encodeURIComponent("/play/new?resume=1")}`);
      return;
    }
    if (outcome.kind === "out_of_credits") {
      setFeedback({
        kind: "out_of_credits",
        message: outcome.message ?? TEXT.outOfCreditsFallback,
      });
      setIsOutOfCreditsOpen(true);
      return;
    }
    if (outcome.kind === "error") {
      setFeedback({
        kind: "error",
        message: outcome.message ?? TEXT.genericError,
      });
      return;
    }
    clearFightBuilderDraft();
    router.push(`/matches/${outcome.matchId}`);
  }

  function handleSwitchToMode2(): void {
    setMode("human_judge");
    setFeedback(null);
    setIsOutOfCreditsOpen(false);
  }

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-col gap-2">
        <Badge
          variant="accent"
          size="sm"
          icon={<Sparkles className="h-3.5 w-3.5" aria-hidden="true" />}
          className="w-fit"
        >
          {TEXT.eyebrow}
        </Badge>
        <h1 className="font-[family-name:var(--pf-font-display)] text-3xl font-black tracking-tight text-[var(--pf-ink)] sm:text-4xl">
          {TEXT.heading}
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-[var(--pf-muted)] sm:text-base">
          {TEXT.subtitle}
        </p>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          noValidate
          className="flex flex-col gap-5 lg:col-span-7"
        >
          <ArenaFormatSteps
            arena={arena}
            formats={formats}
            selectedFormat={selectedFormat}
            onSelectArena={handleSelectArena}
            onSelectFormat={handleSelectFormat}
          />
          <ModeTopicSteps
            mode={mode}
            selectedJudge={selectedJudge}
            selectedFormat={selectedFormat}
            topic={topic}
            topicError={topicError}
            isSubmitting={isSubmitting}
            onModeChange={(nextMode) => {
              setMode(nextMode);
              setFeedback(null);
            }}
            onSelectJudge={setJudgePersonaId}
            onTopicChange={(nextTopic) => {
              setTopic(nextTopic);
              if (topicError) {
                validateTopicFor(formatId, nextTopic);
              }
            }}
            onTopicBlur={() => {
              if (topic.trim().length > 0) {
                validateTopicFor(formatId, topic);
              }
            }}
            onPickSampleTopic={(sample) => {
              setTopic(sample);
              setTopicError(undefined);
              setFeedback(null);
            }}
          />
          <SubmitActions
            mode={mode}
            isSubmitting={isSubmitting}
            outOfCreditsMessage={
              feedback?.kind === "out_of_credits" ? feedback.message : null
            }
            submitError={feedback?.kind === "error" ? feedback.message : null}
            onSwitchToMode2={handleSwitchToMode2}
          />
        </form>
        <aside className="lg:sticky lg:top-20 lg:col-span-5">
          <StagePreview
            arena={arena}
            format={selectedFormat}
            mode={mode}
            judge={selectedJudge}
            topic={topic}
          />
        </aside>
      </div>

      <OutOfCreditsDialog
        isOpen={isOutOfCreditsOpen}
        onClose={() => setIsOutOfCreditsOpen(false)}
        message={feedback?.kind === "out_of_credits" ? feedback.message : null}
        onSwitchToMode2={handleSwitchToMode2}
      />
    </main>
  );
}
