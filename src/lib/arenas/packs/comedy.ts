import { ArenaPackConfigSchema } from "../types";

export const COMEDY_PACK = ArenaPackConfigSchema.parse({
  id: "comedy",
  name: "Comedy Arena",
  shortName: "Comedy",
  tagline: "Late-night crowd work, self-roasts, and chaotic improv.",
  description:
    "Three masked comedians trade razor-tight punchlines under a strict word cap while the crowd watches for clichés.",
  defaultStageTheme: "neon",
  defaultJudgePersonaId: "ruthless-heckler",
  formats: [
    {
      id: "roast-me",
      arenaId: "comedy",
      name: "Roast Me",
      tagline: "One-sentence playful self-roasts aimed squarely at you.",
      description:
        "Drop a quick self-description and watch three masked models deliver punchy, specific, strictly consensual self-roasts.",
      maxWords: 35,
      defaultRounds: 3,
      promptTemplate:
        "Deliver a single playful, razor-specific self-roast based only on the player's self-description. Be clever and original, never hateful or cruel. Stay under {{maxWords}} words.",
      topicPlaceholder:
        "I'm a 31-year-old software engineer who owns 6 mechanical keyboards and still forgets to water my one fake plant.",
      sampleTopics: [
        "I'm a product manager who turned my weekend grocery list into a Kanban board.",
        "I bought a $200 running watch so I could track my walks from the couch to the fridge.",
        "I keep 84 browser tabs open because closing one feels like losing a piece of my soul.",
      ],
      escalationCurveballs: [
        "Callback round: roast their exact same habit, but frame it like a dramatic true-crime documentary voiceover.",
        "Final mic-drop: deliver a roast so specific it sounds like you've been secretly living in their apartment.",
      ],
      rubric: {
        punchiness: 0.35,
        originality: 0.25,
        specificity: 0.25,
        brevity: 0.15,
      },
      whyStamps: ["clever", "savage", "specific", "too-ai", "too-mean"],
      requiresSelfRoastGuardrail: true,
    },
    {
      id: "scenes-from-a-hat",
      arenaId: "comedy",
      name: "Scenes from a Hat",
      tagline: "Rapid-fire improv one-liners pulled straight from the hat.",
      description:
        "Toss an absurd premise onto the stage and see which masked comic nails the funniest visual beat in one breath.",
      maxWords: 35,
      defaultRounds: 3,
      promptTemplate:
        "Perform one hilarious improv line or micro-scene for this 'Scenes from a Hat' prompt. Lead with a vivid image and land the laugh fast. Stay under {{maxWords}} words.",
      topicPlaceholder:
        "Things you never want to hear your dentist whisper right before the numbing kicks in.",
      sampleTopics: [
        "Rejected slogans for a budget airline that only flies on Tuesdays.",
        "Things you never want to hear from the pilot over the intercom.",
        "Bad times to realize your Zoom microphone was never muted.",
      ],
      escalationCurveballs: [
        "Plot twist: escalate the exact same scenario as if it's happening during a live televised awards show.",
        "Lightning round: deliver the single most unhinged five-second follow-up line to close the sketch.",
      ],
      rubric: {
        punchiness: 0.35,
        originality: 0.3,
        specificity: 0.2,
        brevity: 0.15,
      },
      whyStamps: ["clever", "savage", "specific", "too-ai"],
      requiresSelfRoastGuardrail: false,
    },
    {
      id: "worst-advice",
      arenaId: "comedy",
      name: "Worst Possible Advice",
      tagline: "Confidently terrible life coaching with zero hesitation.",
      description:
        "Present an everyday dilemma and let the contestants pitch the most hilariously disastrous advice with total conviction.",
      maxWords: 35,
      defaultRounds: 3,
      promptTemplate:
        "Give hilariously awful, absurdly confident comedic advice for the player's harmless everyday dilemma. Keep it playful and safe—never suggest real-world harm. Stay under {{maxWords}} words.",
      topicPlaceholder:
        "I accidentally replied-all with a meme to the entire company. How do I recover?",
      sampleTopics: [
        "I forgot my friend's name ten minutes into dinner—how do I play it cool?",
        "How do I convince my landlord to lower my rent using pure charisma?",
        "I need to look wildly productive in a meeting I didn't prepare for.",
      ],
      escalationCurveballs: [
        "Double down: your first piece of advice backfired spectacularly—pitch the emergency follow-up move.",
        "Executive edition: deliver your worst advice like a keynote speaker selling a $999 masterclass.",
      ],
      rubric: {
        punchiness: 0.3,
        originality: 0.35,
        specificity: 0.2,
        brevity: 0.15,
      },
      whyStamps: ["clever", "savage", "specific", "too-ai", "persuasive"],
      requiresSelfRoastGuardrail: false,
    },
  ],
});
