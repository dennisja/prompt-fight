import type { ArenaFormatConfig, JudgePersonaConfig } from "@/lib/arenas";

import type { AiProviderId } from "./providers";

export type MockCandidateLabel = "Candidate A" | "Candidate B" | "Candidate C";

export type MockContestantInput = {
  provider: AiProviderId;
  displayName: string;
  format: ArenaFormatConfig;
  topic: string;
  roundNumber: number;
  prompt: string;
};

export type MockJudgeCandidate = {
  label: MockCandidateLabel;
  contestantId: string;
  displayName: string;
  content: string;
  isRefusalFallback: boolean;
};

export type MockJudgeInput = {
  format: ArenaFormatConfig;
  judgePersona: JudgePersonaConfig;
  roundNumber: number;
  totalRounds: number;
  prompt: string;
  labeledCandidates: readonly MockJudgeCandidate[];
};

export type MockJudgeVerdict = {
  evaluations: Array<{
    label: MockCandidateLabel;
    score: number;
    note: string;
  }>;
  winnerLabel: MockCandidateLabel;
  judgeSummary: string;
  decision: "continue_topic" | "new_prompt";
  nextPromptSuggestion?: string;
};

function hashSeed(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function trimToMaxWords(text: string, maxWords: number): string {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length <= maxWords) {
    return words.join(" ");
  }
  return `${words.slice(0, Math.max(1, maxWords - 1)).join(" ")}...`;
}

function summarizeTopic(topic: string): string {
  const cleaned = topic.trim().replace(/\s+/g, " ");
  const words = cleaned.split(" ").slice(0, 6).join(" ");
  return words.length > 0 ? words : "this exact disaster";
}

const PROVIDER_TEMPLATES: Record<
  AiProviderId,
  readonly ((topicSnippet: string, roundNumber: number) => string)[]
> = {
  openai: [
    (t, r) =>
      `Round ${r} breakdown on "${t}": crisp setup, zero hesitation, and a punchline so tidy even the scoreboard politely applauds.`,
    (t, r) =>
      `Let us be clear in Round ${r}: "${t}" has the confident energy of a five-step plan written on a napkin during turbulence.`,
    (t) =>
      `Honestly, "${t}" is proof that ambition and common sense rarely carpool to the same venue.`,
  ],
  gemini: [
    (t, r) =>
      `Round ${r} plot twist: "${t}" hits like a glitter cannon in a library—loud, chaotic, and impossible to sweep up before closing time.`,
    (t, r) =>
      `Picture "${t}" on a giant jumbotron in Round ${r}: bold colors, zero brakes, and a mascot nervously checking the fire exits.`,
    (t) =>
      `Calling "${t}" bold is generous; it has the reckless charm of juggling espresso cups on a skateboard.`,
  ],
  grok: [
    (t, r) =>
      `Round ${r} reality check: "${t}" is doing Olympic-level gymnastics just to avoid admitting the obvious punchline.`,
    (t, r) =>
      `No mercy in Round ${r}—"${t}" reads like a midnight group-chat dare that somehow got a microphone and stage lighting.`,
    (t) =>
      `If "${t}" were any more unhinged, the stage crew would need a permit just to hold the curtain open.`,
  ],
  claude: [
    (t, r) =>
      `With all due respect in Round ${r}, "${t}" carries the quiet hubris of someone citing a napkin doodle as primary evidence.`,
    (t, r) =>
      `I admire the poise behind "${t}" in Round ${r}, mostly because it takes genuine nerve to say that out loud under spotlights.`,
    (t) =>
      `There is a delicate poetry to "${t}"—specifically, the kind that makes a calm room reconsider its life choices.`,
  ],
};

const JUDGE_NOTES: readonly string[] = [
  "Sharp rhythm and a clean landing with zero wasted syllables.",
  "Vivid imagery that actually commits to the premise instead of hedging.",
  "Good sting, though the opening clause took half a beat too long.",
  "Clever twist at the buzzer that separated itself from the pack.",
  "Solid stage presence, even if the middle jab played it slightly safe.",
];

const FALLBACK_JUDGE_NOTE =
  "Froze under the spotlights—brave bow, rough score.";

/**
 * Produces a deterministic, provider-flavored short response respecting `format.maxWords`.
 */
export function generateMockContestantResponse(
  input: MockContestantInput
): string {
  const templates = PROVIDER_TEMPLATES[input.provider];
  const seed = hashSeed(
    `${input.provider}:${input.format.id}:${input.roundNumber}:${input.prompt}:${input.topic}`
  );
  const template = templates[seed % templates.length] ?? templates[0];
  const raw = template
    ? template(summarizeTopic(input.topic), input.roundNumber)
    : `Round ${input.roundNumber} punchline landed cleanly.`;

  return trimToMaxWords(raw, input.format.maxWords);
}

/**
 * Produces a deterministic structured judge verdict in offline mock mode,
 * including occasional >= 9.5 mic-drop scores and escalation decisions.
 */
export function generateMockJudgeVerdict(
  input: MockJudgeInput
): MockJudgeVerdict {
  const roundSeed = hashSeed(
    `${input.judgePersona.id}:${input.format.id}:${input.roundNumber}:${input.prompt}`
  );
  const shouldMicDrop =
    input.roundNumber === input.totalRounds || roundSeed % 3 === 0;

  const scored = input.labeledCandidates.map((candidate, index) => {
    if (candidate.isRefusalFallback) {
      return {
        label: candidate.label,
        score: 3.4,
        note: FALLBACK_JUDGE_NOTE,
      };
    }

    const candidateSeed = hashSeed(
      `${roundSeed}:${candidate.label}:${candidate.content}`
    );
    const baseScore = 7.4 + (candidateSeed % 19) * 0.1;
    const rounded = Math.round(Math.min(9.2, baseScore) * 10) / 10;
    const note =
      JUDGE_NOTES[(candidateSeed + index) % JUDGE_NOTES.length] ??
      JUDGE_NOTES[0] ??
      "Clean hit.";

    return {
      label: candidate.label,
      score: rounded,
      note,
    };
  });

  let winnerIndex = 0;
  for (let i = 1; i < scored.length; i += 1) {
    const current = scored[i];
    const best = scored[winnerIndex];
    if (current && best && current.score > best.score) {
      winnerIndex = i;
    }
  }

  const winningEntry = scored[winnerIndex];
  const winningCandidate = input.labeledCandidates[winnerIndex];
  if (
    winningEntry &&
    winningCandidate &&
    !winningCandidate.isRefusalFallback &&
    shouldMicDrop
  ) {
    winningEntry.score = 9.6;
  }

  const winnerLabel: MockCandidateLabel = winningEntry?.label ?? "Candidate A";
  const catchphrase =
    input.judgePersona.catchphrases[
      roundSeed % input.judgePersona.catchphrases.length
    ] ?? input.judgePersona.tagline;

  const isFinalRound = input.roundNumber >= input.totalRounds;
  const shouldPivotPrompt = !isFinalRound && roundSeed % 2 === 1;
  const decision: "continue_topic" | "new_prompt" = shouldPivotPrompt
    ? "new_prompt"
    : "continue_topic";

  const curveballs = input.format.escalationCurveballs;
  const nextPromptSuggestion = shouldPivotPrompt
    ? curveballs[roundSeed % curveballs.length]
    : undefined;

  return {
    evaluations: scored,
    winnerLabel,
    judgeSummary: `${winnerLabel} steals Round ${input.roundNumber}. ${catchphrase}`,
    decision,
    ...(nextPromptSuggestion ? { nextPromptSuggestion } : {}),
  };
}
