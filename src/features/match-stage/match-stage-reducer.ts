import type { Mode2EarnBackResult } from "@/lib/credits/types";
import type { SerializedMatch, SerializedMatchRound } from "@/lib/matches";

export type MatchStagePhase =
  | "ready"
  | "generating"
  | "round_verdict"
  | "awaiting_human_judge"
  | "completed";

export type EarnBackGrantNotice = {
  balance: number;
  judgedRoundsCount: number;
  roundNumber: number;
};

export type MatchStageState = {
  match: SerializedMatch;
  activeRoundIndex: number;
  animatedRoundId: string | null;
  phase: MatchStagePhase;
  isSubmitting: boolean;
  errorMessage: string | null;
  mode2JudgedRoundsCount: number;
  lastEarnBackGrant: EarnBackGrantNotice | null;
};

export type MatchStageAction =
  | { type: "START_ROUND_REQUEST" }
  | {
      type: "START_ROUND_SUCCESS";
      match: SerializedMatch;
      round: SerializedMatchRound;
    }
  | { type: "START_ROUND_ERROR"; message: string }
  | { type: "SUBMIT_JUDGMENT_REQUEST" }
  | {
      type: "SUBMIT_JUDGMENT_SUCCESS";
      match: SerializedMatch;
      earnBack: Mode2EarnBackResult;
      roundNumber: number;
    }
  | { type: "SUBMIT_JUDGMENT_ERROR"; message: string }
  | { type: "SELECT_ROUND"; index: number }
  | { type: "REVEAL_UNMASKED_MATCH"; match: SerializedMatch }
  | { type: "CLEAR_ERROR" };

export function deriveMatchStagePhase(match: SerializedMatch): MatchStagePhase {
  if (match.status === "completed") {
    return "completed";
  }

  const latestRound = match.rounds[match.rounds.length - 1];
  if (!latestRound) {
    return "ready";
  }

  if (latestRound.status === "awaiting_human_judge") {
    return "awaiting_human_judge";
  }

  return "round_verdict";
}

export function createInitialMatchStageState(
  initialMatch: SerializedMatch,
  initialMode2JudgedRoundsCount = 0
): MatchStageState {
  return {
    match: initialMatch,
    activeRoundIndex: Math.max(0, initialMatch.rounds.length - 1),
    animatedRoundId: null,
    phase: deriveMatchStagePhase(initialMatch),
    isSubmitting: false,
    errorMessage: null,
    mode2JudgedRoundsCount: Math.max(0, initialMode2JudgedRoundsCount),
    lastEarnBackGrant: null,
  };
}

export function matchStageReducer(
  state: MatchStageState,
  action: MatchStageAction
): MatchStageState {
  switch (action.type) {
    case "START_ROUND_REQUEST":
      return {
        ...state,
        phase: "generating",
        isSubmitting: true,
        errorMessage: null,
      };
    case "START_ROUND_SUCCESS":
      return {
        ...state,
        match: action.match,
        activeRoundIndex: Math.max(0, action.match.rounds.length - 1),
        animatedRoundId: action.round.id,
        phase: deriveMatchStagePhase(action.match),
        isSubmitting: false,
        errorMessage: null,
      };
    case "START_ROUND_ERROR":
      return {
        ...state,
        phase: deriveMatchStagePhase(state.match),
        isSubmitting: false,
        errorMessage: action.message,
      };
    case "SUBMIT_JUDGMENT_REQUEST":
      return {
        ...state,
        isSubmitting: true,
        errorMessage: null,
      };
    case "SUBMIT_JUDGMENT_SUCCESS":
      return {
        ...state,
        match: action.match,
        phase: deriveMatchStagePhase(action.match),
        isSubmitting: false,
        errorMessage: null,
        mode2JudgedRoundsCount: action.earnBack.judgedRoundsCount,
        lastEarnBackGrant: action.earnBack.hasEarnedCredit
          ? {
              balance: action.earnBack.balance,
              judgedRoundsCount: action.earnBack.judgedRoundsCount,
              roundNumber: action.roundNumber,
            }
          : null,
      };
    case "SUBMIT_JUDGMENT_ERROR":
      return {
        ...state,
        phase: deriveMatchStagePhase(state.match),
        isSubmitting: false,
        errorMessage: action.message,
      };
    case "SELECT_ROUND": {
      const maxIndex = Math.max(0, state.match.rounds.length - 1);
      const clampedIndex = Math.max(0, Math.min(maxIndex, action.index));
      return {
        ...state,
        activeRoundIndex: clampedIndex,
        animatedRoundId: null,
      };
    }
    case "REVEAL_UNMASKED_MATCH":
      return {
        ...state,
        match: action.match,
      };
    case "CLEAR_ERROR":
      return {
        ...state,
        errorMessage: null,
      };
  }
}
