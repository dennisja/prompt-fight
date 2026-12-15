"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  navigateToCheckoutUrl,
  startStripeCheckout,
} from "@/features/credits/start-checkout";
import { Badge, Button, Card, Dialog } from "@/ui";
import { AlertCircle, Coins, Crown, Sparkles } from "@/ui/icons";

const TEXT = {
  title: "Out of Fight Credits",
  defaultDescription:
    "Mode 1 AI Shows cost 1 Fight Credit. Keep playing for free by taking the Judge's chair, or grab a credit pack to jump straight back in.",
  earnPath: {
    badge: "Free + Earn Credits",
    heading: "Take the Judge's Chair",
    description:
      "Judge 3 rounds in Mode 2 for free and earn +1 Fight Credit automatically — no card required.",
    cta: "Judge 3 Rounds to Earn 1 Free Fight",
  },
  buyPath: {
    badge: "Instant Top-Up",
    heading: "Starter Brawl Pack",
    description:
      "Get 50 non-expiring Fight Credits for $5 ($0.10 per fight) via Stripe Checkout.",
    cta: "Buy 50 Fights ($5)",
    loading: "Opening Checkout...",
    allPacksLink: "View all credit packs",
  },
  stripeUnavailable:
    "Stripe Checkout is not configured in this environment yet. Switch to Mode 2 to earn free credits right now.",
  genericError:
    "We couldn't start Stripe Checkout right now. Please try again or visit the Credits page.",
} as const;

const MODE2_LINK_CLASSES =
  "inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-[var(--pf-radius)] border-[color:var(--pf-border-color)] [border-width:var(--pf-border-width)] [border-style:var(--pf-border-style)] bg-[var(--pf-surface)] px-4 py-2 text-center text-sm font-semibold text-[var(--pf-ink)] [box-shadow:var(--pf-shadow)] transition-all duration-150 hover:bg-[var(--pf-surface-raised)] hover:[box-shadow:var(--pf-shadow-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pf-accent)]";

export type OutOfCreditsDialogProps = {
  isOpen: boolean;
  onClose: () => void;
  message?: string | null;
  onSwitchToMode2?: () => void;
  onRedirect?: (url: string) => void;
};

export default function OutOfCreditsDialog({
  isOpen,
  onClose,
  message,
  onSwitchToMode2,
  onRedirect,
}: OutOfCreditsDialogProps) {
  const router = useRouter();
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  function handleClose(): void {
    setCheckoutError(null);
    onClose();
  }

  function handleSwitchToMode2(): void {
    setCheckoutError(null);
    onSwitchToMode2?.();
    onClose();
  }

  async function handleBuyStarterPack(): Promise<void> {
    setCheckoutError(null);
    setIsCheckingOut(true);

    const outcome = await startStripeCheckout("starter-50");

    if (outcome.kind === "unauthorized") {
      setIsCheckingOut(false);
      onClose();
      router.push("/sign-in?next=/credits");
      return;
    }

    if (outcome.kind === "unavailable") {
      setIsCheckingOut(false);
      setCheckoutError(outcome.message ?? TEXT.stripeUnavailable);
      return;
    }

    if (outcome.kind === "error") {
      setIsCheckingOut(false);
      setCheckoutError(outcome.message ?? TEXT.genericError);
      return;
    }

    if (onRedirect) {
      onRedirect(outcome.url);
    } else {
      navigateToCheckoutUrl(outcome.url);
    }
    setIsCheckingOut(false);
  }

  return (
    <Dialog
      isOpen={isOpen}
      onClose={handleClose}
      title={TEXT.title}
      description={message ?? TEXT.defaultDescription}
      size="lg"
    >
      <div className="flex flex-col gap-4">
        {checkoutError ? (
          <Card
            role="alert"
            variant="subtle"
            padding="sm"
            className="flex items-start gap-2 border-[color:var(--pf-danger)]"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-[var(--pf-danger)]"
              aria-hidden="true"
            />
            <span className="text-xs font-semibold text-[var(--pf-danger)] sm:text-sm">
              {checkoutError}
            </span>
          </Card>
        ) : null}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Card
            variant="subtle"
            padding="md"
            className="flex flex-col justify-between gap-4"
          >
            <div className="flex flex-col gap-2">
              <Badge
                variant="success"
                size="sm"
                icon={<Sparkles className="h-3 w-3" aria-hidden="true" />}
                className="w-fit"
              >
                {TEXT.earnPath.badge}
              </Badge>
              <h3 className="font-[family-name:var(--pf-font-display)] text-base font-black text-[var(--pf-ink)]">
                {TEXT.earnPath.heading}
              </h3>
              <p className="text-xs leading-relaxed text-[var(--pf-muted)] sm:text-sm">
                {TEXT.earnPath.description}
              </p>
            </div>

            {onSwitchToMode2 ? (
              <Button
                variant="secondary"
                size="md"
                leftIcon={<Crown className="h-4 w-4" aria-hidden="true" />}
                onClick={handleSwitchToMode2}
                className="w-full"
              >
                {TEXT.earnPath.cta}
              </Button>
            ) : (
              <Link
                href="/play/new?mode=human_judge"
                onClick={handleClose}
                className={MODE2_LINK_CLASSES}
              >
                <Crown className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{TEXT.earnPath.cta}</span>
              </Link>
            )}
          </Card>

          <Card
            variant="stage"
            padding="md"
            className="flex flex-col justify-between gap-4"
          >
            <div className="flex flex-col gap-2">
              <Badge
                variant="gold"
                size="sm"
                icon={<Coins className="h-3 w-3" aria-hidden="true" />}
                className="w-fit"
              >
                {TEXT.buyPath.badge}
              </Badge>
              <h3 className="font-[family-name:var(--pf-font-display)] text-base font-black text-[var(--pf-ink)]">
                {TEXT.buyPath.heading}
              </h3>
              <p className="text-xs leading-relaxed text-[var(--pf-muted)] sm:text-sm">
                {TEXT.buyPath.description}
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <Button
                variant="primary"
                size="md"
                isLoading={isCheckingOut}
                loadingText={TEXT.buyPath.loading}
                leftIcon={<Coins className="h-4 w-4" aria-hidden="true" />}
                onClick={handleBuyStarterPack}
                className="w-full"
              >
                {TEXT.buyPath.cta}
              </Button>
              <Link
                href="/credits"
                onClick={handleClose}
                className="text-center text-xs font-semibold text-[var(--pf-muted)] underline underline-offset-4 hover:text-[var(--pf-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pf-accent)]"
              >
                {TEXT.buyPath.allPacksLink}
              </Link>
            </div>
          </Card>
        </div>
      </div>
    </Dialog>
  );
}
