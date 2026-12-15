import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth/session";
import {
  applyVoterCookie,
  assertSameOrigin,
  mapMatchErrorToResponse,
  parseJsonBody,
  resolveRequestVoterIdentity,
  submitModelGuesses,
} from "@/lib/matches";

type RouteContext = {
  params: Promise<{ id: string }>;
};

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
    const { voterKey, cookieValueToSet } = resolveRequestVoterIdentity(
      request,
      user?.id ?? null
    );

    const result = await submitModelGuesses({
      matchId: id,
      userId: user?.id ?? null,
      guesserKey: voterKey,
      input: parsedBody.data,
    });

    const response = NextResponse.json(result, { status: 200 });
    applyVoterCookie(response, cookieValueToSet);
    return response;
  } catch (error) {
    return mapMatchErrorToResponse(error);
  }
}
