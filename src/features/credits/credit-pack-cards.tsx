"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import {
  navigateToCheckoutUrl,
  startStripeCheckout,
} from "@/features/credits/start-checkout";
import { CREDIT_PACK_LIST, type CreditPackId } from "@/lib/stripe/packs";
import { Badge, Button, Card } from "@/ui";
import { AlertCircle, Coins, Crown, Sparkles } from "@/ui/icons";

const TEXT = {
  featuredBadge: "Best Value",
  fightsCount: (credits: number) => `${credits} Fights`,
  buyPack: "Buy Pack",
  redirecting: "Opening Checkout...",
  stripeUnavailable:
    "Stripe Checkout is not configured in this environment yet. You can still earn free Fight Credits by judging Mode 2 rounds.",
  genericError:
    "We couldn't start Stripe Checkout right now. Please try again in a moment.",
} as const;

export type CreditPackCardsProps = {
  onRedirect?: (url: string) => void;
};

export default function CreditPackCards({ onRedirect }: CreditPackCardsProps) {
  const router = useRouter();
  const [loadingPackId, setLoadingPackId] = useState<CreditPackId | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleBuyPack(packId: CreditPackId): Promise<void> {
    setErrorMessage(null);
    setLoadingPackId(packId);

    const outcome = await startStripeCheckout(packId);

    if (outcome.kind === "unauthorized") {
      setLoadingPackId(null);
      router.push("/sign-in?next=/credits");
      return;
    }

    if (outcome.kind === "unavailable") {
      setLoadingPackId(null);
      setErrorMessage(outcome.message ?? TEXT.stripeUnavailable);
      return;
    }

    if (outcome.kind === "error") {
      setLoadingPackId(null);
      setErrorMessage(outcome.message ?? TEXT.genericError);
      return;
    }

    if (onRedirect) {
      onRedirect(outcome.url);
    } else {
      navigateToCheckoutUrl(outcome.url);
    }
    setLoadingPackId(null);
  }

  return (
    <div className="flex flex-col gap-4">
      {errorMessage ? (
        <Card
          role="alert"
          variant="subtle"
          padding="md"
          className="flex items-start gap-2.5 border-[color:var(--pf-danger)]"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-[var(--pf-danger)]"
            aria-hidden="true"
          />
          <p className="text-sm font-semibold text-[var(--pf-danger)]">
            {errorMessage}
          </p>
        </Card>
      ) : null}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {CREDIT_PACK_LIST.map((pack) => {
          const isPackLoading = loadingPackId === pack.id;
          const isAnyLoading = loadingPackId !== null;

          return (
            <Card
              key={pack.id}
              as="article"
              variant={pack.isFeatured ? "stage" : "elevated"}
              padding="lg"
              className="flex flex-col justify-between gap-5"
            >
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-[family-name:var(--pf-font-display)] text-xl font-black tracking-tight text-[var(--pf-ink)]">
                    {pack.name}
                  </h3>
                  {pack.isFeatured ? (
                    <Badge
                      variant="gold"
                      size="sm"
                      icon={<Crown className="h-3 w-3" aria-hidden="true" />}
                    >
                      {TEXT.featuredBadge}
                    </Badge>
                  ) : null}
                </div>

                <div className="flex flex-wrap items-baseline gap-2">
                  <span className="font-[family-name:var(--pf-font-display)] text-4xl font-black tracking-tight text-[var(--pf-ink)]">
                    {pack.priceDisplay}
                  </span>
                  <span className="text-sm font-bold text-[var(--pf-muted)]">
                    / {TEXT.fightsCount(pack.credits)}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="neutral" size="sm">
                    {pack.unitPriceLabel}
                  </Badge>
                  {pack.bonusLabel ? (
                    <Badge
                      variant="success"
                      size="sm"
                      icon={<Sparkles className="h-3 w-3" aria-hidden="true" />}
                    >
                      {pack.bonusLabel}
                    </Badge>
                  ) : null}
                </div>

                <p className="text-sm leading-relaxed text-[var(--pf-muted)]">
                  {pack.tagline}
                </p>
              </div>

              <Button
                variant={pack.isFeatured ? "primary" : "secondary"}
                size="lg"
                isLoading={isPackLoading}
                loadingText={TEXT.redirecting}
                disabled={isAnyLoading && !isPackLoading}
                leftIcon={<Coins className="h-4 w-4" aria-hidden="true" />}
                onClick={() => handleBuyPack(pack.id)}
                className="w-full"
              >
                {TEXT.buyPack}
              </Button>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
