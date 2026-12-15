import { NextResponse } from "next/server";
import { ZodError } from "zod";

import { UnauthorizedError } from "@/lib/auth/session";
import { InsufficientCreditsError } from "@/lib/credits";
import { getEnv } from "@/lib/env";

import {
  MatchConflictError,
  MatchNotFoundError,
  MatchValidationError,
} from "./errors";

export type ParsedJsonResult =
  { ok: true; data: unknown } | { ok: false; response: NextResponse };

function collectAllowedOrigins(
  request: Request,
  rawEnv: NodeJS.ProcessEnv
): Set<string> {
  const allowed = new Set<string>();

  try {
    allowed.add(new URL(getEnv(rawEnv).NEXT_PUBLIC_APP_URL).origin);
  } catch {
    // Ignore malformed env URL here; getEnv enforces validity elsewhere.
  }

  const host = request.headers.get("host")?.trim();
  if (host) {
    allowed.add(`http://${host}`);
    allowed.add(`https://${host}`);
  }

  try {
    const requestUrl = new URL(request.url);
    if (requestUrl.protocol === "http:" || requestUrl.protocol === "https:") {
      allowed.add(requestUrl.origin);
    }
  } catch {
    // Some synthetic Request objects may omit a full URL.
  }

  return allowed;
}

/**
 * Enforces same-origin CSRF protection on mutating API requests. Returns a 403
 * `NextResponse` when the request originates from a foreign site, or `null` when allowed.
 */
export function assertSameOrigin(
  request: Request,
  rawEnv: NodeJS.ProcessEnv = process.env
): NextResponse | null {
  const fetchSite = request.headers.get("sec-fetch-site")?.trim().toLowerCase();
  if (fetchSite === "cross-site") {
    return NextResponse.json(
      {
        error: "Cross-origin requests are not allowed.",
        code: "FORBIDDEN_ORIGIN",
      },
      { status: 403 }
    );
  }

  const originHeader = request.headers.get("origin")?.trim();
  if (!originHeader) {
    return null;
  }

  let parsedOrigin: string;
  try {
    parsedOrigin = new URL(originHeader).origin;
  } catch {
    return NextResponse.json(
      { error: "Invalid request origin.", code: "FORBIDDEN_ORIGIN" },
      { status: 403 }
    );
  }

  const allowedOrigins = collectAllowedOrigins(request, rawEnv);
  if (!allowedOrigins.has(parsedOrigin)) {
    return NextResponse.json(
      {
        error: "Cross-origin requests are not allowed.",
        code: "FORBIDDEN_ORIGIN",
      },
      { status: 403 }
    );
  }

  return null;
}

export async function parseJsonBody(
  request: Request
): Promise<ParsedJsonResult> {
  try {
    const data: unknown = await request.json();
    return { ok: true, data };
  } catch {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Request body must be valid JSON.", code: "INVALID_JSON" },
        { status: 400 }
      ),
    };
  }
}

/**
 * Maps domain and auth errors to sanitized HTTP responses without leaking
 * stack traces, database errors, or internal implementation details.
 */
export function mapMatchErrorToResponse(error: unknown): NextResponse {
  if (error instanceof UnauthorizedError) {
    return NextResponse.json(
      { error: "Authentication required.", code: error.code },
      { status: 401 }
    );
  }

  if (error instanceof InsufficientCreditsError) {
    return NextResponse.json(
      {
        error:
          "You have 0 Fight Credits left. Judge 3 rounds in Mode 2 or top up to start an AI Show.",
        code: error.code,
        balance: error.balance,
        required: error.required,
      },
      { status: 402 }
    );
  }

  if (error instanceof MatchValidationError) {
    return NextResponse.json(
      {
        error: error.message,
        code: error.code,
        ...(error.issues ? { issues: error.issues } : {}),
      },
      { status: 400 }
    );
  }

  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        error: error.issues[0]?.message ?? "Invalid request payload.",
        code: "MATCH_VALIDATION_ERROR",
        issues: error.issues,
      },
      { status: 400 }
    );
  }

  if (error instanceof MatchNotFoundError) {
    return NextResponse.json(
      { error: error.message, code: error.code },
      { status: 404 }
    );
  }

  if (error instanceof MatchConflictError) {
    return NextResponse.json(
      { error: error.message, code: error.code },
      { status: 409 }
    );
  }

  console.error("Unhandled match API error:", error);
  return NextResponse.json(
    {
      error: "Something went wrong while processing your match.",
      code: "INTERNAL_ERROR",
    },
    { status: 500 }
  );
}
