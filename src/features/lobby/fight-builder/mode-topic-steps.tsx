"use client";

import {
  JUDGE_PERSONA_LIST,
  type ArenaFormatConfig,
  type JudgePersonaConfig,
  type JudgePersonaId,
} from "@/lib/arenas";
import type { MatchMode } from "@/lib/matches/schemas";
import { Card, PillTag, Tabs, Textarea, type TabItem } from "@/ui";

const TEXT = {
  modeStep: "3. Game Mode & Judge Persona",
  topicStep: "4. Topic or Self-Roast Bio",
  modeTabsAriaLabel: "Game mode",
  modes: {
    autonomous: "Mode 1 — AI Judge Show (1 Credit)",
    human_judge: "Mode 2 — You Are The Judge (Free + Earn 1 Credit / 3 Rounds)",
  },
  judgeSectionLabel: "Judge Persona",
  topicLabel: "Stage Prompt",
  topicHelperDefault:
    "Keep it punchy, specific, and free of URLs or social @handles.",
  topicHelperSelfRoast:
    'Self-roast only — describe yourself in first person (for example, "I\'m a...") rather than someone else.',
  sampleTopicsLabel: "Try a 1-click sample topic",
} as const;

const MODE_TABS: readonly TabItem<MatchMode>[] = [
  { id: "autonomous", label: TEXT.modes.autonomous },
  { id: "human_judge", label: TEXT.modes.human_judge },
];

export type ModeTopicStepsProps = {
  mode: MatchMode;
  selectedJudge: JudgePersonaConfig;
  selectedFormat: ArenaFormatConfig;
  topic: string;
  topicError?: string;
  isSubmitting: boolean;
  onModeChange: (nextMode: MatchMode) => void;
  onSelectJudge: (nextJudgeId: JudgePersonaId) => void;
  onTopicChange: (nextTopic: string) => void;
  onTopicBlur: () => void;
  onPickSampleTopic: (sample: string) => void;
};

export default function ModeTopicSteps({
  mode,
  selectedJudge,
  selectedFormat,
  topic,
  topicError,
  isSubmitting,
  onModeChange,
  onSelectJudge,
  onTopicChange,
  onTopicBlur,
  onPickSampleTopic,
}: ModeTopicStepsProps) {
  return (
    <>
      <Card variant="elevated" padding="md" className="flex flex-col gap-4">
        <h2 className="text-base font-extrabold text-[var(--pf-ink)]">
          {TEXT.modeStep}
        </h2>
        <Tabs
          items={MODE_TABS}
          value={mode}
          onValueChange={onModeChange}
          ariaLabel={TEXT.modeTabsAriaLabel}
          isFullWidth
        />
        <div className="flex flex-col gap-2">
          <span className="text-xs font-bold tracking-wide text-[var(--pf-muted)] uppercase">
            {TEXT.judgeSectionLabel}
          </span>
          <div className="flex flex-wrap gap-2">
            {JUDGE_PERSONA_LIST.map((persona) => (
              <PillTag
                key={persona.id}
                size="sm"
                isSelected={persona.id === selectedJudge.id}
                onClick={() => onSelectJudge(persona.id)}
              >
                {persona.name}
              </PillTag>
            ))}
          </div>
          <p className="text-xs text-[var(--pf-muted)]">
            {selectedJudge.tagline}
          </p>
        </div>
      </Card>

      <Card variant="elevated" padding="md" className="flex flex-col gap-3">
        <h2 className="text-base font-extrabold text-[var(--pf-ink)]">
          {TEXT.topicStep}
        </h2>
        <Textarea
          name="topic"
          label={TEXT.topicLabel}
          placeholder={selectedFormat.topicPlaceholder}
          helperText={
            selectedFormat.requiresSelfRoastGuardrail
              ? TEXT.topicHelperSelfRoast
              : TEXT.topicHelperDefault
          }
          maxWords={selectedFormat.maxWords}
          value={topic}
          onChange={(event) => onTopicChange(event.target.value)}
          onBlur={onTopicBlur}
          errorMessage={topicError}
          disabled={isSubmitting}
          required
        />
        <div className="flex flex-col gap-2">
          <span className="text-xs font-semibold text-[var(--pf-muted)]">
            {TEXT.sampleTopicsLabel}
          </span>
          <div className="flex flex-wrap gap-1.5">
            {selectedFormat.sampleTopics.map((sample) => (
              <PillTag
                key={sample}
                size="sm"
                isSelected={topic === sample}
                onClick={() => onPickSampleTopic(sample)}
              >
                {sample}
              </PillTag>
            ))}
          </div>
        </div>
      </Card>
    </>
  );
}
