import { describe, expect, it, vi } from "vitest";

import {
  JudgeVerdictSchema,
  runAiJudgeForRound,
  type JudgeResponseEntry,
  type TextGeneratorInput,
} from "@/lib/ai";
import { getArenaFormat, getJudgePersona } from "@/lib/arenas";

const SAMPLE_RESPONSES: readonly JudgeResponseEntry[] = [
  {
    contestantId: "c-0",
    displayName: "Velvet Fox",
    content: "First contestant punchline about abandoned notebooks.",
    isRefusalFallback: false,
  },
  {
    contestantId: "c-1",
    displayName: "Toaster Knight",
    content: "Second contestant punchline about glowing stationery shrines.",
    isRefusalFallback: false,
  },
  {
    contestantId: "c-2",
    displayName: "Neon Pigeon",
    content: "Third contestant punchline about crisp blank pages.",
    isRefusalFallback: false,
  },
];

describe("judge-runner", () => {
  it("should shuffle candidate order before prompting and map scores and winner back to true contestant IDs", async () => {
    const format = getArenaFormat("roast-me");
    const judgePersona = getJudgePersona("ruthless-heckler");
    let capturedPrompt = "";

    // Deterministic RNG returning 0 forces Fisher-Yates to rotate [c-0, c-1, c-2] -> [c-1, c-2, c-0].
    const rng = () => 0;
    const generateTextFn = vi.fn(async (input: TextGeneratorInput) => {
      capturedPrompt = input.prompt;
      return [
        "```json",
        JSON.stringify({
          evaluations: [
            { label: "Candidate A", score: 8.14, note: "Snappy opener." },
            { label: "Candidate B", score: 9.56, note: "Devastating closer." },
            { label: "Candidate C", score: 7.42, note: "Polite jab." },
          ],
          winnerLabel: "Candidate B",
          judgeSummary: "Candidate B brought the real heat.",
          decision: "new_prompt",
          nextPromptSuggestion: "Now roast their coffee order in ten words.",
        }),
        "```",
      ].join("\n");
    });

    const result = await runAiJudgeForRound({
      format,
      judgePersona,
      judgeProvider: "claude",
      judgeModelId: "anthropic/claude-3.5-haiku",
      roundNumber: 1,
      totalRounds: 3,
      prompt: "Roast my stationery habit.",
      responses: SAMPLE_RESPONSES,
      rng,
      isMockMode: false,
      generateTextFn,
    });

    expect(generateTextFn).toHaveBeenCalledTimes(1);
    expect(result.candidateOrder).toEqual([
      { label: "Candidate A", contestantId: "c-1" },
      { label: "Candidate B", contestantId: "c-2" },
      { label: "Candidate C", contestantId: "c-0" },
    ]);

    // Prompt must use anonymous labels and place shuffled c-1 as Candidate A.
    expect(capturedPrompt).toContain(
      'Candidate A: "Second contestant punchline about glowing stationery shrines."'
    );
    expect(capturedPrompt).not.toContain("Velvet Fox");

    // Winner Candidate B maps back to c-2, and scores round to 1 decimal place.
    expect(result.winnerContestantId).toBe("c-2");
    expect(result.decision).toBe("new_prompt");
    expect(result.nextPromptSuggestion).toBe(
      "Now roast their coffee order in ten words."
    );
    expect(result.evaluations).toEqual([
      {
        contestantId: "c-0",
        score: 7.4,
        note: "Polite jab.",
        isRoundWinner: false,
      },
      {
        contestantId: "c-1",
        score: 8.1,
        note: "Snappy opener.",
        isRoundWinner: false,
      },
      {
        contestantId: "c-2",
        score: 9.6,
        note: "Devastating closer.",
        isRoundWinner: true,
      },
    ]);
  });

  it("should reject malformed JSON or incomplete Zod verdicts", async () => {
    const format = getArenaFormat("roast-me");
    const judgePersona = getJudgePersona("ruthless-heckler");

    await expect(
      runAiJudgeForRound({
        format,
        judgePersona,
        judgeProvider: "claude",
        judgeModelId: "anthropic/claude-3.5-haiku",
        roundNumber: 1,
        totalRounds: 3,
        prompt: "Roast me.",
        responses: SAMPLE_RESPONSES,
        isMockMode: false,
        generateTextFn: async () => "not valid json",
      })
    ).rejects.toThrow("AI Judge returned invalid JSON");

    const invalidVerdict = JudgeVerdictSchema.safeParse({
      evaluations: [
        { label: "Candidate A", score: 8.0, note: "One" },
        { label: "Candidate A", score: 7.5, note: "Duplicate label" },
        { label: "Candidate C", score: 9.0, note: "Three" },
      ],
      winnerLabel: "Candidate C",
      judgeSummary: "Summary",
      decision: "continue_topic",
    });

    expect(invalidVerdict.success).toBe(false);
  });

  it("should retry once on truncated JSON and accept preamble text with null nextPromptSuggestion", async () => {
    const format = getArenaFormat("roast-me");
    const judgePersona = getJudgePersona("ruthless-heckler");
    const generateTextFn = vi
      .fn()
      .mockResolvedValueOnce('{"evaluations": [{"label": "Candidate A"')
      .mockResolvedValueOnce(
        `Here is my verdict:\n${JSON.stringify({
          evaluations: [
            { label: "Candidate A", score: 8.5, note: "Sharp delivery." },
            { label: "Candidate B", score: 9.2, note: "Stole the show." },
            { label: "Candidate C", score: 7.0, note: "Decent setup." },
          ],
          winnerLabel: "Candidate B",
          judgeSummary: "Candidate B crushed the room.",
          decision: "continue_topic",
          nextPromptSuggestion: null,
        })}\nGood luck next round!`
      );

    const result = await runAiJudgeForRound({
      format,
      judgePersona,
      judgeProvider: "claude",
      judgeModelId: "claude-haiku-5-5",
      roundNumber: 1,
      totalRounds: 3,
      prompt: "Roast me.",
      responses: SAMPLE_RESPONSES,
      rng: () => 0,
      isMockMode: false,
      generateTextFn,
    });

    expect(generateTextFn).toHaveBeenCalledTimes(2);
    expect(result.winnerContestantId).toBe("c-2");
    expect(result.nextPromptSuggestion).toBeUndefined();
  });

  it("should run deterministically offline in mock mode, penalize Stage Fright, and award mic-drop scores", async () => {
    const format = getArenaFormat("reviewer-two-roast");
    const judgePersona = getJudgePersona("reviewer-two");
    const generateTextFn = vi.fn();

    const responsesWithFallback: readonly JudgeResponseEntry[] = [
      {
        ...SAMPLE_RESPONSES[0]!,
        isRefusalFallback: true,
      },
      SAMPLE_RESPONSES[1]!,
      SAMPLE_RESPONSES[2]!,
    ];

    const firstRun = await runAiJudgeForRound({
      format,
      judgePersona,
      judgeProvider: "openai",
      judgeModelId: "openai/gpt-4o-mini",
      roundNumber: 3,
      totalRounds: 3,
      prompt: "Deliver the final abstract takedown.",
      responses: responsesWithFallback,
      rng: () => 0.4,
      isMockMode: true,
      generateTextFn,
    });

    const secondRun = await runAiJudgeForRound({
      format,
      judgePersona,
      judgeProvider: "openai",
      judgeModelId: "openai/gpt-4o-mini",
      roundNumber: 3,
      totalRounds: 3,
      prompt: "Deliver the final abstract takedown.",
      responses: responsesWithFallback,
      rng: () => 0.4,
      isMockMode: true,
      generateTextFn,
    });

    expect(generateTextFn).not.toHaveBeenCalled();
    expect(firstRun).toEqual(secondRun);

    const fallbackEval = firstRun.evaluations.find(
      (e) => e.contestantId === "c-0"
    );
    const winnerEval = firstRun.evaluations.find((e) => e.isRoundWinner);

    expect(fallbackEval?.score).toBeLessThan(5);
    expect(fallbackEval?.isRoundWinner).toBe(false);
    expect(winnerEval?.score).toBeGreaterThanOrEqual(9.5);
    expect(firstRun.decision).toBe("continue_topic");
  });
});
