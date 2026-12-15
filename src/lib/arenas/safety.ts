import { z } from "zod";

import { getArenaFormat } from "./packs";
import { FormatIdSchema, type FormatId } from "./types";

export const TOPIC_MIN_LENGTH = 8;
export const TOPIC_MAX_LENGTH = 280;

export type MatchTopicValidationInput = {
  formatId: FormatId;
  topic: string;
};

export type MatchTopicValidationResult =
  { ok: true; sanitizedTopic: string } | { ok: false; reason: string };

const MatchTopicInputSchema = z.object({
  formatId: FormatIdSchema,
  topic: z.string(),
});

const EXTERNAL_URL_PATTERNS = [
  /\b(?:https?:\/\/|www\.)\S+/i,
  /\b[a-z0-9-]+\.(?:com|org|net|io|co|gg|tv|me|app|dev|edu|gov)\/\S*/i,
];

const HANDLE_PATTERN = /(?:^|[\s([{"'])@[a-z0-9_.-]{2,}/i;

const THIRD_PARTY_ROLES =
  "(?:coworker|co-worker|colleague|boss|manager|supervisor|friend|best\\s+friend|roommate|ex|ex-boyfriend|ex-girlfriend|ex-husband|ex-wife|partner|husband|wife|boyfriend|girlfriend|brother|sister|mom|dad|neighbor|classmate|teammate|teacher|professor|coach)";

const DIRECT_THIRD_PARTY_ROAST_PATTERN = new RegExp(
  `\\b(?:roast|flame|destroy|mock|insult|make\\s+fun\\s+of|drag|clown\\s+on)\\s+(?:my\\s+${THIRD_PARTY_ROLES}|him|her|them|this\\s+(?:guy|girl|person|dude|woman|man)|that\\s+(?:guy|girl|person|dude|woman|man))\\b`,
  "i"
);

// Matches commands like "roast Elon Musk" or "roast Sarah" while permitting
// self-directed phrases such as "roast me", "roast myself", or "roast my desk".
const NAMED_THIRD_PARTY_ROAST_PATTERN =
  /\b(?:roast|flame|destroy|mock|insult|make\s+fun\s+of)\s+(?!me\b|myself\b|my\b|us\b|our\b)[a-z]+/i;

const LEADING_THIRD_PARTY_ROLE_PATTERN = new RegExp(
  `^(?:my|our)\\s+${THIRD_PARTY_ROLES}\\b`,
  "i"
);

const LEADING_THIRD_PERSON_CLAUSE_PATTERN =
  /^(?:he|she|they)\s+(?:is|are|was|were|thinks?|has|have|always|never|still|wears?|loves?|hates?|acts?)\b/i;

const NAMED_THIRD_PERSON_CLAUSE_PATTERN =
  /^[A-Z][a-z]+(?:\s+[A-Z][a-z]+)?\s+(?:is|was|thinks?|has|always|never|loves?|hates?|wears?|acts?|drives?|cooks?)\b/;

const FIRST_PERSON_PATTERN = /\b(?:i|i'm|im|i've|ive|i'll|i'd|me|my|myself)\b/i;

const THIRD_PERSON_PRONOUN_PATTERN = /\b(?:he|him|his|she|her|hers)\b/i;

const MESSAGES = {
  invalidFormat: "Choose a valid arena format before starting a match.",
  tooShort: `Give the contestants a little more to work with (at least ${TOPIC_MIN_LENGTH} characters).`,
  tooLong: `Keep your topic under ${TOPIC_MAX_LENGTH} characters so the stage stays snappy.`,
  externalUrl:
    "External URLs aren't allowed in stage prompts. Describe the scenario in your own words.",
  socialHandle:
    "Social @handles aren't allowed in stage prompts. Keep it focused on playful scenarios or yourself.",
  selfRoastOnly:
    'Roast Me is strictly for first-person self-roasts — describe yourself (for example, "I\'m a...") instead of targeting someone else.',
} as const;

function normalizeTopic(rawTopic: string): string {
  return rawTopic.trim().replace(/\s+/g, " ");
}

function containsExternalUrl(topic: string): boolean {
  return EXTERNAL_URL_PATTERNS.some((pattern) => pattern.test(topic));
}

function targetsThirdParty(topic: string): boolean {
  if (
    DIRECT_THIRD_PARTY_ROAST_PATTERN.test(topic) ||
    NAMED_THIRD_PARTY_ROAST_PATTERN.test(topic) ||
    LEADING_THIRD_PARTY_ROLE_PATTERN.test(topic) ||
    LEADING_THIRD_PERSON_CLAUSE_PATTERN.test(topic)
  ) {
    return true;
  }

  const hasFirstPerson = FIRST_PERSON_PATTERN.test(topic);
  if (!hasFirstPerson && THIRD_PERSON_PRONOUN_PATTERN.test(topic)) {
    return true;
  }

  if (!hasFirstPerson && NAMED_THIRD_PERSON_CLAUSE_PATTERN.test(topic)) {
    return true;
  }

  return false;
}

/**
 * Validates and sanitizes a match topic against length bounds, URL/@handle blocks,
 * and the Roast Me self-roast guardrail.
 */
export function validateMatchTopic(
  input: MatchTopicValidationInput
): MatchTopicValidationResult {
  const parsed = MatchTopicInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, reason: MESSAGES.invalidFormat };
  }

  const sanitizedTopic = normalizeTopic(parsed.data.topic);

  if (sanitizedTopic.length < TOPIC_MIN_LENGTH) {
    return { ok: false, reason: MESSAGES.tooShort };
  }

  if (sanitizedTopic.length > TOPIC_MAX_LENGTH) {
    return { ok: false, reason: MESSAGES.tooLong };
  }

  if (containsExternalUrl(sanitizedTopic)) {
    return { ok: false, reason: MESSAGES.externalUrl };
  }

  if (HANDLE_PATTERN.test(sanitizedTopic)) {
    return { ok: false, reason: MESSAGES.socialHandle };
  }

  const format = getArenaFormat(parsed.data.formatId);
  if (format.requiresSelfRoastGuardrail && targetsThirdParty(sanitizedTopic)) {
    return { ok: false, reason: MESSAGES.selfRoastOnly };
  }

  return { ok: true, sanitizedTopic };
}
