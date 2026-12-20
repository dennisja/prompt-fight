import { ArenaPackConfigSchema } from "../types";

export const SPORTS_PACK = ArenaPackConfigSchema.parse({
  id: "sports",
  name: "Sports Arena",
  shortName: "Sports",
  tagline: "Barbershop hot takes and locker-room meltdowns.",
  description:
    "Loud desk-slamming debates and unhinged post-game excuses built for instant crowd verdicts.",
  defaultStageTheme: "arena",
  defaultJudgePersonaId: "overcaffeinated-pundit",
  formats: [
    {
      id: "hot-take-duel",
      arenaId: "sports",
      name: "Barbershop Hot-Take Duel",
      tagline: "Unapologetic sports takes delivered at studio volume.",
      description:
        "Drop a sports debate and watch three masked pundits argue with theatrical conviction and razor-sharp receipts.",
      maxWords: 40,
      defaultRounds: 3,
      promptTemplate:
        "Deliver a bold, entertaining barbershop sports hot take on the prompt with vivid imagery and playful swagger. Commit fully—no fence-sitting. Stay under {{maxWords}} words.",
      topicPlaceholder:
        "Is a hot dog at the stadium better than a $40 artisanal burger? Defend your legacy.",
      sampleTopics: [
        "Why bowling deserves prime-time Sunday night coverage over regular-season baseball.",
        "The single most overrated stat in modern sports and why fans keep falling for it.",
        "Should overtime in every sport be decided by an immediate sudden-death free throw?",
      ],
      escalationCurveballs: [
        "Rebuttal round: keep your exact stance, but invent a gloriously ridiculous 'advanced metric' to prove it.",
        "Buzzer-beater: close the debate with a legendary 10-second sign-off worthy of a highlight reel.",
      ],
      rubric: {
        punchiness: 0.3,
        originality: 0.25,
        specificity: 0.25,
        brevity: 0.2,
      },
      whyStamps: ["persuasive", "savage", "clever", "specific", "too-ai"],
      requiresSelfRoastGuardrail: false,
    },
    {
      id: "press-meltdown",
      arenaId: "sports",
      name: "Post-Game Press Meltdown",
      tagline: "Legendary locker-room excuses after an impossible collapse.",
      description:
        "Step up to the podium after a humiliating loss and spin the most unforgettable, melodramatic coach monologue.",
      maxWords: 40,
      defaultRounds: 3,
      promptTemplate:
        "Deliver a theatrical, funny post-game press conference rant from a coach or captain explaining this absurd loss. Blame fate, physics, or the scoreboard with total drama. Stay under {{maxWords}} words.",
      topicPlaceholder:
        "Our rec-league softball team blew a 14-run lead in the final inning because of a stray goose.",
      sampleTopics: [
        "We lost the office ping-pong finals after I guaranteed a sweep in Slack.",
        "Our fantasy football team scored 41 points total despite four hours of 'film study.'",
        "My marathon pace fell apart at mile two because of an aggressive sprinkler.",
      ],
      escalationCurveballs: [
        "Follow-up question: a reporter just asked if you're stepping down—storm back to the mic with one more excuse.",
        "Locker-room speech: pivot from meltdown to an absurdly inspiring guarantee for next Tuesday.",
      ],
      rubric: {
        punchiness: 0.35,
        originality: 0.3,
        specificity: 0.2,
        brevity: 0.15,
      },
      whyStamps: ["clever", "savage", "specific", "persuasive", "too-ai"],
      requiresSelfRoastGuardrail: false,
    },
  ],
});
