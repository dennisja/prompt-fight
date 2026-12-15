import { describe, expect, it } from "vitest";

import {
  ARENA_FORMATS,
  TOPIC_MAX_LENGTH,
  TOPIC_MIN_LENGTH,
  validateMatchTopic,
  type FormatId,
} from "@/lib/arenas";

describe("validateMatchTopic", () => {
  it("should trim and collapse whitespace for valid topics across all formats", () => {
    const result = validateMatchTopic({
      formatId: "scenes-from-a-hat",
      topic: "   Things   you never want to hear\n  from your dentist   ",
    });

    expect(result).toEqual({
      ok: true,
      sanitizedTopic: "Things you never want to hear from your dentist",
    });
  });

  it("should validate every built-in sample topic across all 7 formats", () => {
    for (const format of Object.values(ARENA_FORMATS)) {
      for (const sample of format.sampleTopics) {
        const result = validateMatchTopic({
          formatId: format.id,
          topic: sample,
        });
        expect(result.ok).toBe(true);
      }
    }
  });

  it("should reject topics that are too short, too long, or have an invalid format", () => {
    const tooShort = validateMatchTopic({
      formatId: "hot-take-duel",
      topic: "   short  ",
    });
    expect(tooShort.ok).toBe(false);
    if (!tooShort.ok) {
      expect(tooShort.reason).toContain(String(TOPIC_MIN_LENGTH));
    }

    const tooLong = validateMatchTopic({
      formatId: "eli5-duel",
      topic: "a".repeat(TOPIC_MAX_LENGTH + 1),
    });
    expect(tooLong.ok).toBe(false);
    if (!tooLong.ok) {
      expect(tooLong.reason).toContain(String(TOPIC_MAX_LENGTH));
    }

    const invalidFormat = validateMatchTopic({
      formatId: "not-a-format" as FormatId,
      topic: "I am a software engineer who loves coffee",
    });
    expect(invalidFormat.ok).toBe(false);
  });

  it("should block external URLs and @handles across all formats", () => {
    const urlCases = [
      "Check out https://example.com/profile and roast my bio",
      "Look at http://weird-site.org for inspiration",
      "Visit www.myblog.com for my worst hot takes",
      "Read example.com/my-paper and tear it apart",
    ];

    for (const topic of urlCases) {
      const result = validateMatchTopic({
        formatId: "reviewer-two-roast",
        topic,
      });
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.reason).toMatch(/URL/i);
      }
    }

    const handleCases = [
      "Roast @johndoe for his LinkedIn posts",
      "Debate (@sportsguy99) on whether hot dogs are sandwiches",
      "@celebrity thinks pineapple belongs on pizza",
    ];

    for (const topic of handleCases) {
      const result = validateMatchTopic({
        formatId: "hot-take-duel",
        topic,
      });
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.reason).toMatch(/@handles/i);
      }
    }
  });

  it("should permit first-person self-roasts and neutral self-facts on Roast Me", () => {
    const allowedTopics = [
      "I'm a 31-year-old developer who owns 6 mechanical keyboards and zero ironed shirts.",
      "Roast me: I still print out driving directions before road trips.",
      "Roast my terrible sleep schedule — I drink cold brew at 9pm and wonder why I'm awake.",
      "I'm so bad at cooking that even my roommate orders takeout when I touch the stove.",
      "30-year-old software engineer with 47 houseplants and 92 open browser tabs.",
    ];

    for (const topic of allowedTopics) {
      const result = validateMatchTopic({ formatId: "roast-me", topic });
      expect(result.ok).toBe(true);
    }
  });

  it("should reject third-party targeting on Roast Me with a clear self-roast message", () => {
    const blockedTopics = [
      "Roast my coworker John who microwaves fish at noon",
      "Roast my boss for scheduling 7am Monday standups",
      "Roast Elon Musk for his latest keynote",
      "Roast Sarah for owning twelve Stanley cups",
      "My friend Dave never splits the dinner bill",
      "My ex thinks astrology explains every parking ticket",
      "Roast him for wearing Crocs to a formal wedding",
      "Roast her for her 18-step morning routine",
      "Roast them for always showing up 40 minutes late",
      "He thinks his sourdough starter deserves a podcast",
      "John Doe is the worst fantasy football manager alive",
    ];

    for (const topic of blockedTopics) {
      const result = validateMatchTopic({ formatId: "roast-me", topic });
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.reason).toMatch(/self-roast/i);
      }
    }
  });
});
