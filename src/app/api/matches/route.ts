import { NextResponse } from "next/server";

import { requireUser } from "@/lib/auth/session";
import {
  CreateMatchSchema,
  assertSameOrigin,
  createMatch,
  mapMatchErrorToResponse,
  parseJsonBody,
} from "@/lib/matches";

export async function POST(request: Request): Promise<NextResponse> {
  const originError = assertSameOrigin(request);
  if (originError) {
    return originError;
  }

  try {
    const user = await requireUser();
    const parsedBody = await parseJsonBody(request);
    if (!parsedBody.ok) {
      return parsedBody.response;
    }

    const validated = CreateMatchSchema.safeParse(parsedBody.data);
    if (!validated.success) {
      return NextResponse.json(
        {
          error: validated.error.issues[0]?.message ?? "Invalid match payload.",
          code: "MATCH_VALIDATION_ERROR",
          issues: validated.error.issues,
        },
        { status: 400 }
      );
    }

    const result = await createMatch(user.id, validated.data);
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return mapMatchErrorToResponse(error);
  }
}
