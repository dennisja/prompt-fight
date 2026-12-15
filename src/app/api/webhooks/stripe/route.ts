import { NextResponse } from "next/server";
import type Stripe from "stripe";

import {
  getStripeClient,
  getStripeWebhookSecret,
  processStripeWebhookEvent,
  StripeNotConfiguredError,
  StripeWebhookMetadataError,
} from "@/lib/stripe";

export async function POST(request: Request): Promise<NextResponse> {
  const signature = request.headers.get("stripe-signature")?.trim();
  if (!signature) {
    return NextResponse.json(
      {
        error: "Missing stripe-signature header.",
        code: "STRIPE_SIGNATURE_MISSING",
      },
      { status: 400 }
    );
  }

  // Signature verification requires the exact unparsed request body bytes.
  const rawBody = await request.text();

  let stripe: Stripe;
  let webhookSecret: string;
  try {
    stripe = getStripeClient();
    webhookSecret = getStripeWebhookSecret();
  } catch (error) {
    if (error instanceof StripeNotConfiguredError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: 503 }
      );
    }
    throw error;
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch {
    return NextResponse.json(
      {
        error: "Invalid Stripe webhook signature.",
        code: "STRIPE_SIGNATURE_INVALID",
      },
      { status: 400 }
    );
  }

  try {
    const result = await processStripeWebhookEvent(event);
    return NextResponse.json(
      { received: true, status: result.status },
      { status: 200 }
    );
  } catch (error) {
    if (error instanceof StripeWebhookMetadataError) {
      console.error("Invalid Stripe webhook metadata:", error.message);
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: 400 }
      );
    }

    console.error("Unhandled Stripe webhook processing error:", error);
    return NextResponse.json(
      {
        error: "Failed to process Stripe webhook event.",
        code: "STRIPE_WEBHOOK_ERROR",
      },
      { status: 500 }
    );
  }
}
