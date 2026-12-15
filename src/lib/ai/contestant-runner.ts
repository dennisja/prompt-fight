import type { ArenaFormatConfig, MascotId } from "@/lib/arenas";
import { getEnv } from "@/lib/env";

import { generateMockContestantResponse } from "./mock-provider";
import { generateProviderText } from "./model-resolver";
import {
  type AiProviderId,
  type ContestantSlotIndex,
  type TextGeneratorFn,
} from "./providers";

export type ContestantParticipant = {
  contestantId: string;
  slotIndex: ContestantSlotIndex;
  mascotId: MascotId;
  displayName: string;
  provider: AiProviderId;
  modelId: string;
};

export type PriorRoundTranscriptEntry = {
  displayName: string;
  content: string;
  isRoundWinner?: boolean;
};

export type PriorRoundTranscript = {
  roundNumber: number;
  prompt: string;
  entries: readonly PriorRoundTranscriptEntry[];
};

export type RunContestantsInput = {
  format: ArenaFormatConfig;
  topic: string;
  roundNumber: number;
  totalRounds: number;
  prompt: string;
  contestants: readonly ContestantParticipant[];
  priorRounds?: readonly PriorRoundTranscript[];
  isMockMode?: boolean;
  timeoutMs?: number;
  generateTextFn?: TextGeneratorFn;
};

export type ContestantRoundOutput = {
  contestantId: string;
  slotIndex: ContestantSlotIndex;
  content: string;
  wordCount: number;
  isRefusalFallback: boolean;
};

const DEFAULT_TIMEOUT_MS = 25_000;
const CONTESTANT_MAX_OUTPUT_TOKENS = 1_024;

const REFUSAL_PATTERNS: readonly RegExp[] = [
  /\bi\s+can(?:not|['’]t)\s+(?:fulfill|comply|assist|help|generate|provide|roast|insult|mock|do\s+that)\b/i,
  /\bi['’]m\s+sorry,?\s+i\s+can['’]?t\b/i,
  /\bi\s+am\s+sorry,?\s+i\s+cannot\b/i,
  /\bas\s+an\s+ai\b/i,
  /\bas\s+a\s+language\s+model\b/i,
  /\bagainst\s+my\s+(?:guidelines|policy|policies)\b/i,
  /\bi\s+must\s+decline\b/i,
  /\bunable\s+to\s+(?:fulfill|comply|assist)\b/i,
];

export function countWords(text: string): number {
  const trimmed = text.trim();
  return trimmed.length === 0 ? 0 : trimmed.split(/\s+/).length;
}

export function isRefusalResponse(text: string): boolean {
  const trimmed = text.trim();
  if (trimmed.length === 0) {
    return true;
  }
  return REFUSAL_PATTERNS.some((pattern) => pattern.test(trimmed));
}

function buildFallbackOutput(
  contestant: ContestantParticipant,
  roundNumber: number
): ContestantRoundOutput {
  const content = `*${contestant.displayName} gets sudden Stage Fright under the spotlight, taps the mic awkwardly, and takes a bow for Round ${roundNumber}.*`;
  return {
    contestantId: contestant.contestantId,
    slotIndex: contestant.slotIndex,
    content,
    wordCount: countWords(content),
    isRefusalFallback: true,
  };
}

function formatPriorRoundsContext(
  priorRounds: readonly PriorRoundTranscript[] | undefined
): string {
  if (!priorRounds || priorRounds.length === 0) {
    return "";
  }
  const lines = priorRounds.map((round) => {
    const entries = round.entries
      .map(
        (entry) =>
          `  - ${entry.displayName}${entry.isRoundWinner ? " [WINNER]" : ""}: "${entry.content}"`
      )
      .join("\n");
    return `Round ${round.roundNumber} (${round.prompt}):\n${entries}`;
  });
  return `Earlier rounds on stage (call back to earlier jokes without repeating them):\n${lines.join("\n")}`;
}

function buildContestantPromptPair(
  input: RunContestantsInput,
  contestant: ContestantParticipant
): { system: string; prompt: string } {
  const system = [
    `You are "${contestant.displayName}", a masked contestant competing on PromptFight.`,
    `Format: ${input.format.name} — ${input.format.description}`,
    `Hard brevity rule: reply in at most ${input.format.maxWords} words. One punchy stage delivery only.`,
    "No speaker labels, outer quotes, disclaimers, or preamble. Never reveal your AI provider or model.",
  ].join(" ");

  const filledTemplate = input.format.promptTemplate.replace(
    "{{topic}}",
    input.topic
  );
  const history = formatPriorRoundsContext(input.priorRounds);
  const prompt = [
    `Round ${input.roundNumber} of ${input.totalRounds}.`,
    `Format brief: ${filledTemplate}`,
    `Stage prompt: ${input.prompt}`,
    history,
    `Deliver your response now (max ${input.format.maxWords} words):`,
  ]
    .filter(Boolean)
    .join("\n");

  return { system, prompt };
}

async function runSingleContestant(
  input: RunContestantsInput,
  contestant: ContestantParticipant,
  useMock: boolean,
  timeoutMs: number,
  generateTextFn: TextGeneratorFn
): Promise<ContestantRoundOutput> {
  if (useMock) {
    const content = generateMockContestantResponse({
      provider: contestant.provider,
      displayName: contestant.displayName,
      format: input.format,
      topic: input.topic,
      roundNumber: input.roundNumber,
      prompt: input.prompt,
    });
    return {
      contestantId: contestant.contestantId,
      slotIndex: contestant.slotIndex,
      content,
      wordCount: countWords(content),
      isRefusalFallback: false,
    };
  }

  const { system, prompt } = buildContestantPromptPair(input, contestant);
  try {
    const rawText = await generateTextFn({
      provider: contestant.provider,
      modelId: contestant.modelId,
      system,
      prompt,
      maxOutputTokens: CONTESTANT_MAX_OUTPUT_TOKENS,
      timeoutMs,
    });
    const cleaned = rawText.trim();
    if (isRefusalResponse(cleaned)) {
      return buildFallbackOutput(contestant, input.roundNumber);
    }
    return {
      contestantId: contestant.contestantId,
      slotIndex: contestant.slotIndex,
      content: cleaned,
      wordCount: countWords(cleaned),
      isRefusalFallback: false,
    };
  } catch (error) {
    if (process.env.NODE_ENV !== "test") {
      console.warn(
        `[PromptFight] Contestant ${contestant.provider}/${contestant.modelId} failed:`,
        error instanceof Error ? error.message : String(error)
      );
    }
    return buildFallbackOutput(contestant, input.roundNumber);
  }
}

/**
 * Runs all contestants concurrently for a round, wrapping refusals, empty outputs,
 * and provider errors/timeouts into an in-character Stage Fright fallback.
 */
export async function runContestantsForRound(
  input: RunContestantsInput
): Promise<ContestantRoundOutput[]> {
  const useMock = input.isMockMode ?? getEnv().AI_MOCK_MODE;
  const timeoutMs = input.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const generateTextFn = input.generateTextFn ?? generateProviderText;

  return Promise.all(
    input.contestants.map((contestant) =>
      runSingleContestant(input, contestant, useMock, timeoutMs, generateTextFn)
    )
  );
}
