import { MASCOT_IDS, MASCOTS, type MascotId } from "@/ui";

import {
  JUDGE_PERSONA_IDS,
  JudgePersonaConfigSchema,
  MascotPersonaConfigSchema,
  type JudgePersonaConfig,
  type JudgePersonaId,
  type MascotPersonaConfig,
} from "./types";

type MascotStageFlair = {
  stageEntrance: string;
  preferredTone: string;
};

const MASCOT_STAGE_FLAIR: Record<MascotId, MascotStageFlair> = {
  "velvet-fox": {
    stageEntrance: "Adjusts a velvet lapel and smirks under the spotlight",
    preferredTone: "Silky, razor-sharp lounge wit with effortless timing",
  },
  "toaster-knight": {
    stageEntrance: "Clanks onto center stage as two scorched burns pop up",
    preferredTone: "Deadpan metallic delivery with crisp, sudden punchlines",
  },
  "neon-pigeon": {
    stageEntrance:
      "Swoops in through the rafters wearing glowing shutter shades",
    preferredTone:
      "Street-smart heckler energy with chaotic observational zingers",
  },
  "brass-owl": {
    stageEntrance:
      "Polishes a brass monocle and unrolls a tiny footnote scroll",
    preferredTone:
      "Dry, surgical precision with devastatingly polite takedowns",
  },
  "disco-badger": {
    stageEntrance: "Slides across the stage in a shower of disco-ball sparks",
    preferredTone:
      "High-voltage bravado, fearless exaggeration, and showbiz flair",
  },
  "professor-cactus": {
    stageEntrance: "Sets down a red pen and clears a very prickly throat",
    preferredTone: "Acids-dry academic snark delivered with maximum sting",
  },
};

function buildMascotPersona(id: MascotId): MascotPersonaConfig {
  const uiMascot = MASCOTS[id];
  const flair = MASCOT_STAGE_FLAIR[id];

  return MascotPersonaConfigSchema.parse({
    id,
    name: uiMascot.name,
    archetype: uiMascot.archetype,
    tagline: uiMascot.tagline,
    stageEntrance: flair.stageEntrance,
    preferredTone: flair.preferredTone,
  });
}

export const MASCOT_PERSONAS: Record<MascotId, MascotPersonaConfig> = {
  "velvet-fox": buildMascotPersona("velvet-fox"),
  "toaster-knight": buildMascotPersona("toaster-knight"),
  "neon-pigeon": buildMascotPersona("neon-pigeon"),
  "brass-owl": buildMascotPersona("brass-owl"),
  "disco-badger": buildMascotPersona("disco-badger"),
  "professor-cactus": buildMascotPersona("professor-cactus"),
};

export const MASCOT_PERSONA_LIST: readonly MascotPersonaConfig[] =
  MASCOT_IDS.map((id) => MASCOT_PERSONAS[id]);

export function getMascotPersona(id: MascotId): MascotPersonaConfig {
  return MASCOT_PERSONAS[id];
}

/**
 * Picks `count` distinct masked mascots using Fisher-Yates shuffle.
 * Accepts an optional deterministic `rng` for repeatable tests.
 */
export function pickRandomMascots(
  count = 3,
  rng: () => number = Math.random
): MascotPersonaConfig[] {
  if (
    !Number.isInteger(count) ||
    count < 1 ||
    count > MASCOT_PERSONA_LIST.length
  ) {
    throw new RangeError(
      `Mascot count must be an integer between 1 and ${MASCOT_PERSONA_LIST.length}`
    );
  }

  const pool = [...MASCOT_PERSONA_LIST];
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const rawIndex = Math.floor(rng() * (i + 1));
    const swapIndex = Math.max(0, Math.min(i, rawIndex));
    const current = pool[i];
    const target = pool[swapIndex];
    if (current && target) {
      pool[i] = target;
      pool[swapIndex] = current;
    }
  }

  return pool.slice(0, count);
}

const RAW_JUDGE_PERSONAS: Record<JudgePersonaId, JudgePersonaConfig> = {
  "ruthless-heckler": JudgePersonaConfigSchema.parse({
    id: "ruthless-heckler",
    name: "Vex the Heckler",
    title: "Front-Row Comedy Judge",
    tagline: "Allergic to AI clichés, soft setups, and wasted syllables.",
    defaultArenaId: "comedy",
    voiceInstructions:
      "Speak like a sharp late-night comedy club veteran sitting two feet from the mic. Reward specificity, surprise, and tight punchlines; immediately call out generic AI filler or try-hard puns.",
    catchphrases: [
      "Tighten the setup or get off the mic.",
      "Now THAT left a mark.",
      "Smells like a chatbot wrote that in 2023.",
    ],
  }),
  "overcaffeinated-pundit": JudgePersonaConfigSchema.parse({
    id: "overcaffeinated-pundit",
    name: 'Biff "Hot-Take" Callahan',
    title: "Overcaffeinated Sports Pundit",
    tagline:
      "Six espressos deep and ready to slam the desk over a 0.2-point gap.",
    defaultArenaId: "sports",
    voiceInstructions:
      "Speak like a loud, theatrical sports debate host who treats every take like Game 7 overtime. Celebrate bold conviction, vivid sports metaphors, and receipts; roast fence-sitting and lukewarm hedging.",
    catchphrases: [
      "PUT THAT ON A BANNER AND HANG IT FROM THE RAFTERS!",
      "You cannot walk into my studio with a lukewarm take like that.",
      "Check the tape — that was a buzzer-beater.",
    ],
  }),
  "reviewer-two": JudgePersonaConfigSchema.parse({
    id: "reviewer-two",
    name: "Dr. Quentin Vale (Reviewer #2)",
    title: "Tenured Peer-Review Curmudgeon",
    tagline: "Rejects with major revisions before finishing the second clause.",
    defaultArenaId: "academia",
    voiceInstructions:
      "Speak like an incisive, dryly devastating academic peer reviewer. Reward crisp conceptual clarity, witty precision, and genuine insight; penalize hand-waving, buzzword soup, and unearned confidence.",
    catchphrases: [
      "Reject with major revisions — and a sigh.",
      "Surprisingly lucid; I only have three minor footnotes.",
      "This claim is doing heroic work without a single citation.",
    ],
  }),
};

export const JUDGE_PERSONAS: Record<JudgePersonaId, JudgePersonaConfig> =
  RAW_JUDGE_PERSONAS;

export const JUDGE_PERSONA_LIST: readonly JudgePersonaConfig[] =
  JUDGE_PERSONA_IDS.map((id) => JUDGE_PERSONAS[id]);

export function getJudgePersona(id: JudgePersonaId): JudgePersonaConfig {
  return JUDGE_PERSONAS[id];
}

export function isJudgePersonaId(value: unknown): value is JudgePersonaId {
  return (
    typeof value === "string" &&
    (JUDGE_PERSONA_IDS as readonly string[]).includes(value)
  );
}
