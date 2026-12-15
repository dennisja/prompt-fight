import type { ZodIssue } from "zod";

/**
 * Thrown when a match API input fails domain validation or safety checks.
 * A class is used so route handlers can map it to HTTP 400 via `instanceof`.
 */
export class MatchValidationError extends Error {
  readonly code = "MATCH_VALIDATION_ERROR";

  constructor(
    message: string,
    readonly issues?: readonly ZodIssue[]
  ) {
    super(message);
    this.name = "MatchValidationError";
  }
}

/**
 * Thrown when a requested match does not exist or is not owned by the caller.
 * A class is used so route handlers can map it to HTTP 404 via `instanceof`.
 */
export class MatchNotFoundError extends Error {
  readonly code = "MATCH_NOT_FOUND";

  constructor(message = "Match not found.") {
    super(message);
    this.name = "MatchNotFoundError";
  }
}

/**
 * Thrown when a round or judgment transition is invalid for the match's current state.
 * A class is used so route handlers can map it to HTTP 409 via `instanceof`.
 */
export class MatchConflictError extends Error {
  readonly code = "MATCH_CONFLICT";

  constructor(message: string) {
    super(message);
    this.name = "MatchConflictError";
  }
}
