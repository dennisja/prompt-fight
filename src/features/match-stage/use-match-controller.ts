"use client";

import { useCallback, useReducer } from "react";

import type {
  ExecuteRoundResult,
  SerializedMatch,
  SerializedMatchRound,
  SubmitHumanJudgmentResult,
} from "@/lib/matches";
import type { ReactionStampId } from "@/ui";

import {
  createInitialMatchStageState,
  deriveMatchStagePhase,
  matchStageReducer,
  type MatchStageState,
} from "./match-stage-reducer";

export {
  createInitialMatchStageState,
  deriveMatchStagePhase,
  matchStageReducer,
};

const TEXT = {
  roundRequestFailed: "Could not start the next round. Please try again.",
  judgmentRequestFailed: "Could not submit your verdict. Please try again.",
  networkError: "Network error — please check your connection and retry.",
} as const;

export type UseMatchControllerOptions = {
  initialMatch: SerializedMatch;
  initialMode2JudgedRoundsCount?: number;
};

export type SubmitJudgmentPayload = {
  roundId?: string;
  winnerContestantId: string;
  whyTags: ReactionStampId[];
  comment?: string;
  nextPromptOverride?: string;
};

export type UseMatchControllerResult = {
  state: MatchStageState;
  activeRound: SerializedMatchRound | null;
  isViewingLatestRound: boolean;
  hasNextRound: boolean;
  nextRoundNumber: number | null;
  triggerNextRound: () => Promise<boolean>;
  submitJudgment: (input: SubmitJudgmentPayload) => Promise<boolean>;
  selectRound: (index: number) => void;
  revealUnmaskedMatch: (match: SerializedMatch) => void;
  clearError: () => void;
};

type ApiErrorPayload = {
  error?: string;
};

async function readErrorMessage(
  response: Response,
  fallback: string
): Promise<string> {
  try {
    const payload = (await response.json()) as ApiErrorPayload;
    if (typeof payload.error === "string" && payload.error.trim().length > 0) {
      return payload.error;
    }
  } catch {
    // Fall through to the caller's friendly default message.
  }
  return fallback;
}

export function useMatchController({
  initialMatch,
  initialMode2JudgedRoundsCount = 0,
}: UseMatchControllerOptions): UseMatchControllerResult {
  const [state, dispatch] = useReducer(matchStageReducer, undefined, () =>
    createInitialMatchStageState(initialMatch, initialMode2JudgedRoundsCount)
  );

  const activeRound = state.match.rounds[state.activeRoundIndex] ?? null;
  const latestRoundIndex = Math.max(0, state.match.rounds.length - 1);
  const isViewingLatestRound =
    state.match.rounds.length === 0 ||
    state.activeRoundIndex === latestRoundIndex;
  const hasNextRound =
    state.match.status === "in_progress" &&
    state.match.rounds.length < state.match.totalRounds &&
    state.phase !== "awaiting_human_judge";
  const nextRoundNumber = hasNextRound ? state.match.rounds.length + 1 : null;

  const triggerNextRound = useCallback(async (): Promise<boolean> => {
    dispatch({ type: "START_ROUND_REQUEST" });
    try {
      const response = await fetch(`/api/matches/${state.match.id}/rounds`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      if (!response.ok) {
        const message = await readErrorMessage(
          response,
          TEXT.roundRequestFailed
        );
        dispatch({ type: "START_ROUND_ERROR", message });
        return false;
      }
      const data = (await response.json()) as ExecuteRoundResult;
      dispatch({
        type: "START_ROUND_SUCCESS",
        match: data.match,
        round: data.round,
      });
      return true;
    } catch {
      dispatch({ type: "START_ROUND_ERROR", message: TEXT.networkError });
      return false;
    }
  }, [state.match.id]);

  const submitJudgment = useCallback(
    async (input: SubmitJudgmentPayload): Promise<boolean> => {
      dispatch({ type: "SUBMIT_JUDGMENT_REQUEST" });
      try {
        const response = await fetch(`/api/matches/${state.match.id}/judge`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });
        if (!response.ok) {
          const message = await readErrorMessage(
            response,
            TEXT.judgmentRequestFailed
          );
          dispatch({ type: "SUBMIT_JUDGMENT_ERROR", message });
          return false;
        }
        const data = (await response.json()) as SubmitHumanJudgmentResult;
        const judgedRound =
          data.match.rounds.find((round) => round.id === input.roundId) ??
          data.match.rounds[data.match.rounds.length - 1];
        dispatch({
          type: "SUBMIT_JUDGMENT_SUCCESS",
          match: data.match,
          earnBack: data.earnBack,
          roundNumber: judgedRound?.roundNumber ?? data.match.rounds.length,
        });
        return true;
      } catch {
        dispatch({ type: "SUBMIT_JUDGMENT_ERROR", message: TEXT.networkError });
        return false;
      }
    },
    [state.match.id]
  );

  const selectRound = useCallback((index: number): void => {
    dispatch({ type: "SELECT_ROUND", index });
  }, []);

  const revealUnmaskedMatch = useCallback((match: SerializedMatch): void => {
    dispatch({ type: "REVEAL_UNMASKED_MATCH", match });
  }, []);

  const clearError = useCallback((): void => {
    dispatch({ type: "CLEAR_ERROR" });
  }, []);

  return {
    state,
    activeRound,
    isViewingLatestRound,
    hasNextRound,
    nextRoundNumber,
    triggerNextRound,
    submitJudgment,
    selectRound,
    revealUnmaskedMatch,
    clearError,
  };
}
