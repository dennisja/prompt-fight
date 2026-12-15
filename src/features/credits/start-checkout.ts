import type { CreditPackId } from "@/lib/stripe/packs";

export type StartCheckoutOutcome =
  | { kind: "redirect"; url: string }
  | { kind: "unauthorized" }
  | { kind: "unavailable"; message?: string }
  | { kind: "error"; message?: string };

type CheckoutApiResponse = {
  url?: string;
  error?: string;
};

/**
 * Starts a Stripe Checkout session for a credit pack and maps HTTP outcomes
 * into typed states for the credits storefront and out-of-credits modal.
 */
export async function startStripeCheckout(
  packId: CreditPackId
): Promise<StartCheckoutOutcome> {
  try {
    const response = await fetch("/api/stripe/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ packId }),
    });

    if (response.status === 401) {
      return { kind: "unauthorized" };
    }

    const body = (await response
      .json()
      .catch(() => ({}))) as CheckoutApiResponse;

    if (response.status === 503) {
      return { kind: "unavailable", message: body.error };
    }

    if (!response.ok || !body.url) {
      return { kind: "error", message: body.error };
    }

    return { kind: "redirect", url: body.url };
  } catch {
    return { kind: "error" };
  }
}

export function navigateToCheckoutUrl(url: string): void {
  window.location.assign(url);
}
