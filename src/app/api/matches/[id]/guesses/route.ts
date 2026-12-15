import {
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";
import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth/session";
import { getEnv } from "@/lib/env";
import {
  assertSameOrigin,
  mapMatchErrorToResponse,
  parseJsonBody,
  submitModelGuesses,
} from "@/lib/matches";

const VOTER_COOKIE_NAME = "pf_voter";
const VOTER_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 180;
const DEV_FALLBACK_SECRET = "pf-local-voter-cookie-secret";

type RouteContext = {
  params: Promise<{ id: string }>;
};

type AnonymousVoterIdentity = {
  guesserKey: string;
  cookieValueToSet: string | null;
};

function getCookieSecret(): string {
  return getEnv().BETTER_AUTH_SECRET ?? DEV_FALLBACK_SECRET;
}

function signVoterToken(token: string, secret: string): string {
  return createHmac("sha256", secret).update(token).digest("base64url");
}

function hashAnonymousToken(token: string): string {
  return `anon:${createHash("sha256").update(token).digest("hex").slice(0, 32)}`;
}

function readCookieValue(request: Request, name: string): string | null {
  const header = request.headers.get("cookie");
  if (!header) return null;
  for (const part of header.split(";")) {
    const trimmed = part.trim();
    if (!trimmed.startsWith(`${name}=`)) continue;
    const rawValue = trimmed.slice(name.length + 1);
    return rawValue.length > 0 ? decodeURIComponent(rawValue) : null;
  }
  return null;
}

function verifySignedCookie(rawValue: string, secret: string): string | null {
  const dotIndex = rawValue.indexOf(".");
  if (dotIndex <= 0 || dotIndex === rawValue.length - 1) return null;

  const token = rawValue.slice(0, dotIndex);
  const signature = rawValue.slice(dotIndex + 1);
  const expected = signVoterToken(token, secret);

  const actualBuf = Buffer.from(signature);
  const expectedBuf = Buffer.from(expected);
  if (actualBuf.length !== expectedBuf.length) return null;
  return timingSafeEqual(actualBuf, expectedBuf) ? token : null;
}

function resolveAnonymousVoter(request: Request): AnonymousVoterIdentity {
  const secret = getCookieSecret();
  const rawCookie = readCookieValue(request, VOTER_COOKIE_NAME);
  if (rawCookie) {
    const verifiedToken = verifySignedCookie(rawCookie, secret);
    if (verifiedToken) {
      return {
        guesserKey: hashAnonymousToken(verifiedToken),
        cookieValueToSet: null,
      };
    }
  }

  const freshToken = randomBytes(18).toString("base64url");
  const signedCookie = `${freshToken}.${signVoterToken(freshToken, secret)}`;
  return {
    guesserKey: hashAnonymousToken(freshToken),
    cookieValueToSet: signedCookie,
  };
}

export async function POST(
  request: Request,
  context: RouteContext
): Promise<NextResponse> {
  const originError = assertSameOrigin(request);
  if (originError) {
    return originError;
  }

  try {
    const { id } = await context.params;
    const parsedBody = await parseJsonBody(request);
    if (!parsedBody.ok) {
      return parsedBody.response;
    }

    const user = await getCurrentUser();
    let guesserKey: string;
    let cookieValueToSet: string | null = null;

    if (user) {
      guesserKey = `user:${user.id}`;
    } else {
      const anonymous = resolveAnonymousVoter(request);
      guesserKey = anonymous.guesserKey;
      cookieValueToSet = anonymous.cookieValueToSet;
    }

    const result = await submitModelGuesses({
      matchId: id,
      userId: user?.id ?? null,
      guesserKey,
      input: parsedBody.data,
    });

    const response = NextResponse.json(result, { status: 200 });
    if (cookieValueToSet) {
      response.cookies.set(VOTER_COOKIE_NAME, cookieValueToSet, {
        httpOnly: true,
        sameSite: "lax",
        secure: getEnv().NODE_ENV === "production",
        path: "/",
        maxAge: VOTER_COOKIE_MAX_AGE_SECONDS,
      });
    }
    return response;
  } catch (error) {
    return mapMatchErrorToResponse(error);
  }
}
