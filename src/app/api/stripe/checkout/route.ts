import { NextResponse } from "next/server";
import { z } from "zod";

import { requireUser, UnauthorizedError } from "@/lib/auth/session";
import { getEnv } from "@/lib/env";
import { assertSameOrigin, parseJsonBody } from "@/lib/matches";
import {
  buildCheckoutLineItem,
  CreditPackIdSchema,
  getCreditPack,
  getStripeClient,
  StripeNotConfiguredError,
} from "@/lib/stripe";

const CheckoutRequestSchema = z.object({
  packId: CreditPackIdSchema,
});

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

    const validated = CheckoutRequestSchema.safeParse(parsedBody.data);
    if (!validated.success) {
      return NextResponse.json(
        {
          error:
            validated.error.issues[0]?.message ?? "Invalid credit pack ID.",
          code: "STRIPE_CHECKOUT_VALIDATION_ERROR",
          issues: validated.error.issues,
        },
        { status: 400 }
      );
    }

    const pack = getCreditPack(validated.data.packId);
    const stripe = getStripeClient();
    const appUrl = getEnv().NEXT_PUBLIC_APP_URL.replace(/\/+$/, "");

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      client_reference_id: user.id,
      customer_email: user.email,
      line_items: [buildCheckoutLineItem(pack)],
      metadata: {
        userId: user.id,
        packId: pack.id,
        credits: String(pack.credits),
      },
      success_url: `${appUrl}/credits?checkout=success`,
      cancel_url: `${appUrl}/credits?checkout=cancelled`,
    });

    if (!session.url) {
      console.error("Stripe checkout session created without redirect URL", {
        sessionId: session.id,
        packId: pack.id,
      });
      return NextResponse.json(
        {
          error: "Unable to start Stripe Checkout right now. Please try again.",
          code: "STRIPE_CHECKOUT_NO_URL",
        },
        { status: 502 }
      );
    }

    return NextResponse.json(
      { url: session.url, sessionId: session.id },
      { status: 200 }
    );
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json(
        { error: "Authentication required.", code: error.code },
        { status: 401 }
      );
    }

    if (error instanceof StripeNotConfiguredError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: 503 }
      );
    }

    console.error("Unhandled Stripe checkout error:", error);
    return NextResponse.json(
      {
        error: "Something went wrong while starting Stripe Checkout.",
        code: "STRIPE_CHECKOUT_ERROR",
      },
      { status: 500 }
    );
  }
}
