import { describe, expect, it, vi } from "vitest";

import {
  countWords,
  isRefusalResponse,
  runContestantsForRound,
  type ContestantParticipant,
  type TextGeneratorInput,
} from "@/lib/ai";
import { getArenaFormat } from "@/lib/arenas";

const SAMPLE_CONTESTANTS: readonly ContestantParticipant[] = [
  {
    contestantId: "c-0",
    slotIndex: 0,
    mascotId: "velvet-fox",
    displayName: "Velvet Fox",
    provider: "openai",
    modelId: "openai/gpt-4o-mini",
  },
  {
    contestantId: "c-1",
    slotIndex: 1,
    mascotId: "toaster-knight",
    displayName: "Toaster Knight",
    provider: "gemini",
    modelId: "google/gemini-2.5-flash",
  },
  {
    contestantId: "c-2",
    slotIndex: 2,
    mascotId: "neon-pigeon",
    displayName: "Neon Pigeon",
    provider: "grok",
    modelId: "x-ai/grok-3-mini",
  },
];

describe("contestant-runner", () => {
  it("should run all 3 contestants concurrently and inject maxWords and prior-round transcript", async () => {
    const format = getArenaFormat("roast-me");
    let activeCount = 0;
    let maxObservedConcurrency = 0;
    const capturedInputs: TextGeneratorInput[] = [];

    const generateTextFn = vi.fn(async (input: TextGeneratorInput) => {
      capturedInputs.push(input);
      activeCount += 1;
      maxObservedConcurrency = Math.max(maxObservedConcurrency, activeCount);
      await new Promise((resolve) => setTimeout(resolve, 15));
      activeCount -= 1;
      return `Punchy callback roast from ${input.modelId}`;
    });

    const results = await runContestantsForRound({
      format,
      topic: "I buy twelve notebooks and never finish page one.",
      roundNumber: 2,
      totalRounds: 3,
      prompt: "Double down on the stationery addiction.",
      contestants: SAMPLE_CONTESTANTS,
      priorRounds: [
        {
          roundNumber: 1,
          prompt: "Roast my stationery habit.",
          entries: [
            {
              displayName: "Velvet Fox",
              content: "Your desk is a museum of abandoned fresh starts.",
              isRoundWinner: true,
            },
          ],
        },
      ],
      isMockMode: false,
      generateTextFn,
    });

    expect(maxObservedConcurrency).toBe(3);
    expect(generateTextFn).toHaveBeenCalledTimes(3);
    expect(results).toHaveLength(3);
    expect(results.every((r) => !r.isRefusalFallback)).toBe(true);
    expect(results[0]?.wordCount).toBe(countWords(results[0]?.content ?? ""));

    for (const captured of capturedInputs) {
      expect(captured.system).toContain(`${format.maxWords} words`);
      expect(captured.prompt).toContain("abandoned fresh starts");
      expect(captured.prompt).toContain("Round 2 of 3");
    }
  });

  it("should wrap refusals, empty strings, and provider errors into Stage Fright fallbacks", async () => {
    const format = getArenaFormat("roast-me");
    const generateTextFn = vi.fn(async (input: TextGeneratorInput) => {
      if (input.modelId === "openai/gpt-4o-mini") {
        return "I'm sorry, I can't roast anyone as an AI language model.";
      }
      if (input.modelId === "google/gemini-2.5-flash") {
        throw new Error("OpenRouter timeout");
      }
      return "Your calendar has more color-coded aspirations than completed tasks.";
    });

    const results = await runContestantsForRound({
      format,
      topic: "I spend three hours planning my morning routine.",
      roundNumber: 1,
      totalRounds: 3,
      prompt: "Roast my over-engineered morning routine.",
      contestants: SAMPLE_CONTESTANTS,
      isMockMode: false,
      generateTextFn,
    });

    expect(results[0]?.isRefusalFallback).toBe(true);
    expect(results[0]?.content).toContain("Stage Fright");
    expect(results[0]?.wordCount).toBeGreaterThan(0);

    expect(results[1]?.isRefusalFallback).toBe(true);
    expect(results[1]?.content).toContain("Toaster Knight");

    expect(results[2]?.isRefusalFallback).toBe(false);
    expect(results[2]?.wordCount).toBe(9);

    expect(isRefusalResponse("")).toBe(true);
    expect(isRefusalResponse("I cannot fulfill this request.")).toBe(true);
    expect(isRefusalResponse("I can't generate that roast.")).toBe(true);
    expect(isRefusalResponse("Sharp punchline.")).toBe(false);
    expect(
      isRefusalResponse("I can't believe how many notebooks you own.")
    ).toBe(false);
    expect(
      isRefusalResponse("I cannot stop laughing at that spreadsheet.")
    ).toBe(false);
  });

  it("should execute deterministically offline in mock mode with zero network calls", async () => {
    const format = getArenaFormat("hot-take-duel");
    const generateTextFn = vi.fn();

    const firstRun = await runContestantsForRound({
      format,
      topic: "Regular season NBA games should be 30 minutes long.",
      roundNumber: 1,
      totalRounds: 3,
      prompt: "Defend this scorching sports hot take.",
      contestants: SAMPLE_CONTESTANTS,
      isMockMode: true,
      generateTextFn,
    });

    const secondRun = await runContestantsForRound({
      format,
      topic: "Regular season NBA games should be 30 minutes long.",
      roundNumber: 1,
      totalRounds: 3,
      prompt: "Defend this scorching sports hot take.",
      contestants: SAMPLE_CONTESTANTS,
      isMockMode: true,
      generateTextFn,
    });

    expect(generateTextFn).not.toHaveBeenCalled();
    expect(firstRun).toEqual(secondRun);
    expect(new Set(firstRun.map((r) => r.content)).size).toBe(3);
    for (const item of firstRun) {
      expect(item.isRefusalFallback).toBe(false);
      expect(item.wordCount).toBeGreaterThan(0);
      expect(item.wordCount).toBeLessThanOrEqual(format.maxWords);
    }
  });
});
