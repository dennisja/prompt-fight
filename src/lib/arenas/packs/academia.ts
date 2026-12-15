import { ArenaPackConfigSchema } from "../types";

export const ACADEMIA_PACK = ArenaPackConfigSchema.parse({
  id: "academia",
  name: "Academia Arena",
  shortName: "Academia",
  tagline: "Peer-review takedowns and five-year-old-friendly explainers.",
  description:
    "Paper-cutout intellectual sparring where masked scholars roast grandiose abstracts or distill complex ideas to pure gold.",
  defaultStageTheme: "paper",
  defaultJudgePersonaId: "reviewer-two",
  formats: [
    {
      id: "reviewer-two-roast",
      arenaId: "academia",
      name: "Reviewer #2 Abstract Roast",
      tagline: "Devastatingly polite peer-review rejection notes.",
      description:
        "Submit a lofty thesis, startup pitch, or everyday claim and watch three tenured curmudgeons shred it in academic prose.",
      maxWords: 45,
      defaultRounds: 3,
      promptTemplate:
        "Write a witty, deadpan 'Reviewer #2' peer-review critique dismantling the submitted idea or abstract with scholarly poise and surgical humor. Stay under {{maxWords}} words.",
      topicPlaceholder:
        "We propose a novel blockchain-enabled toaster that optimizes crumb entropy via synergistic breakfast paradigms.",
      sampleTopics: [
        "A longitudinal study proving that 'five more minutes of sleep' is statistically indistinguishable from 45 minutes.",
        "Our startup disrupts hydration by putting tap water in a subscription-only matte-black bottle.",
        "An interdisciplinary framework for why nobody actually reads the syllabus.",
      ],
      escalationCurveballs: [
        "Revision round: the authors resubmitted with a bigger font and zero new evidence—deliver your second-round verdict.",
        "Footnote finale: close with a passive-aggressive recommendation that they cite your own obscure 1998 paper.",
      ],
      rubric: {
        punchiness: 0.25,
        originality: 0.25,
        specificity: 0.35,
        brevity: 0.15,
      },
      whyStamps: ["clever", "savage", "specific", "persuasive", "too-ai"],
      requiresSelfRoastGuardrail: false,
    },
    {
      id: "eli5-duel",
      arenaId: "academia",
      name: "Explain Like I'm 5 Duel",
      tagline:
        "Turn mind-bending topics into unforgettable playground metaphors.",
      description:
        "Throw a gnarly concept onto the stage and see which masked explainer makes it click instantly with charm and clarity.",
      maxWords: 45,
      defaultRounds: 3,
      promptTemplate:
        "Explain this complex topic as if speaking to a sharp five-year-old using one vivid, accurate, memorable metaphor. Zero jargon, maximum charm. Stay under {{maxWords}} words.",
      topicPlaceholder:
        "How does public-key encryption keep secrets safe over a public network?",
      sampleTopics: [
        "Why does time move slightly slower near a massive black hole?",
        "How do vaccines train the immune system without causing the full disease?",
        "Why does inflation make the exact same sandwich cost more every year?",
      ],
      escalationCurveballs: [
        "Curious kid follow-up: they just asked 'Wait, why doesn't it break?'—answer inside the exact same metaphor.",
        "Bedtime recap: summarize the entire concept in one unforgettable bedtime-story sentence.",
      ],
      rubric: {
        punchiness: 0.2,
        originality: 0.3,
        specificity: 0.3,
        brevity: 0.2,
      },
      whyStamps: ["clever", "specific", "persuasive", "too-ai"],
      requiresSelfRoastGuardrail: false,
    },
  ],
});
