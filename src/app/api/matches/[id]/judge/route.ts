import { NextResponse } from "next/server";

import { requireUser } from "@/lib/auth/session";
import {
  SubmitHumanJudgmentSchema,
  assertSameOrigin,
  mapMatchErrorToResponse,
  parseJsonBody,
  submitHumanJudgment,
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
    const parsedBody = await parseJsonBody(request);
    if (!parsedBody.ok) {
      return parsedBody.response;
    }

    const validated = SubmitHumanJudgmentSchema.safeParse(parsedBody.data);
    if (!validated.success) {
      return NextResponse.json(
        {
          error:
            validated.error.issues[0]?.message ??
            "Invalid human judgment payload.",
          code: "MATCH_VALIDATION_ERROR",
          issues: validated.error.issues,
        },
        { status: 400 }
      );
    }

    const result = await submitHumanJudgment(user.id, id, validated.data);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return mapMatchErrorToResponse(error);
  }
}
