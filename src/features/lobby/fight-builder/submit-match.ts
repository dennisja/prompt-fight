import type {
  ArenaId,
  FormatId,
  JudgePersonaId,
  StageThemeId,
} from "@/lib/arenas";
import type { MatchMode } from "@/lib/matches/schemas";

export type SubmitMatchPayload = {
  mode: MatchMode;
  arenaId: ArenaId;
  formatId: FormatId;
  stageTheme: StageThemeId;
  judgePersonaId: JudgePersonaId;
  topic: string;
  totalRounds: number;
};

export type SubmitMatchOutcome =
  | { kind: "created"; matchId: string }
  | { kind: "unauthorized" }
  | { kind: "out_of_credits"; message?: string }
  | { kind: "error"; message?: string };

type MatchApiResponse = {
  match?: { id?: string };
  error?: string;
};

/**
 * Posts a new match configuration to `/api/matches` and maps HTTP outcomes
 * into typed states for the Fight Builder UI.
 */
export async function submitMatchRequest(
  payload: SubmitMatchPayload
): Promise<SubmitMatchOutcome> {
  try {
    const response = await fetch("/api/matches", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (response.status === 401) {
      return { kind: "unauthorized" };
    }

    const body = (await response.json().catch(() => ({}))) as MatchApiResponse;

    if (response.status === 402) {
      return { kind: "out_of_credits", message: body.error };
    }

    if (!response.ok) {
      return { kind: "error", message: body.error };
    }

    if (!body.match?.id) {
      return { kind: "error" };
    }

    return { kind: "created", matchId: body.match.id };
  } catch {
    return { kind: "error" };
  }
}
