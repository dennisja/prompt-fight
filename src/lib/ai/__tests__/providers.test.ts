import { describe, expect, it } from "vitest";

import {
  AI_PROVIDER_IDS,
  AI_PROVIDERS,
  assignMatchLineup,
  createOpenRouterModel,
  getAiProvider,
  isAiProviderId,
  type AiProviderId,
} from "@/lib/ai";

function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

describe("AI providers and cross-judge lineup", () => {
  it("should expose metadata and guards for all 4 providers", () => {
    expect(AI_PROVIDER_IDS).toEqual(["openai", "gemini", "grok", "claude"]);
    expect(AI_PROVIDERS.openai.defaultModelId).toBe("openai/gpt-4o-mini");
    expect(AI_PROVIDERS.gemini.defaultModelId).toBe("google/gemini-2.5-flash");
    expect(AI_PROVIDERS.grok.defaultModelId).toBe("x-ai/grok-3-mini");
    expect(AI_PROVIDERS.claude.defaultModelId).toBe(
      "anthropic/claude-3.5-haiku"
    );

    expect(isAiProviderId("claude")).toBe(true);
    expect(isAiProviderId("unknown")).toBe(false);
    expect(isAiProviderId(42)).toBe(false);
    expect(getAiProvider("grok").displayName).toBe("xAI Grok");
  });

  it("should assign 3 distinct masked contestants and seat the 4th provider as judge with 0% self-judging across 100 iterations", () => {
    const rng = createSeededRng(20261215);
    const observedJudges = new Set<AiProviderId>();

    for (let i = 0; i < 100; i += 1) {
      const lineup = assignMatchLineup(rng);
      const contestantProviders = lineup.contestants.map((c) => c.provider);
      const contestantMascots = lineup.contestants.map((c) => c.mascotId);
      const slots = lineup.contestants.map((c) => c.slotIndex);

      expect(slots).toEqual([0, 1, 2]);
      expect(new Set(contestantProviders).size).toBe(3);
      expect(new Set(contestantMascots).size).toBe(3);
      expect(contestantProviders).not.toContain(lineup.judge.provider);

      const allFour = new Set([...contestantProviders, lineup.judge.provider]);
      expect(allFour.size).toBe(4);
      expect(lineup.judge.modelId).toBe(
        AI_PROVIDERS[lineup.judge.provider].defaultModelId
      );
      observedJudges.add(lineup.judge.provider);
    }

    expect(observedJudges.size).toBe(4);
  });

  it("should throw a clear error when OPENROUTER_API_KEY is missing and create a model when set", () => {
    expect(() =>
      createOpenRouterModel("openai/gpt-4o-mini", {
        NODE_ENV: "test",
        AI_MOCK_MODE: "false",
      })
    ).toThrow("OPENROUTER_API_KEY is required");

    const model = createOpenRouterModel("anthropic/claude-3.5-haiku", {
      NODE_ENV: "test",
      OPENROUTER_API_KEY: "sk-or-test-key",
      NEXT_PUBLIC_APP_URL: "https://promptfight.example",
    });

    expect(model).toBeDefined();
  });
});
