import { NextResponse } from "next/server";

import { requireUser } from "@/lib/auth/session";
import {
  assertSameOrigin,
  executeNextRound,
  mapMatchErrorToResponse,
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
    const user = await requireUser();
    const { id } = await context.params;
    const result = await executeNextRound(user.id, id);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return mapMatchErrorToResponse(error);
  }
}
