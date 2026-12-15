import Link from "next/link";

import EarnBackMeter from "@/features/match-stage/earn-back-meter";
import { Badge, Card } from "@/ui";
import { Check, Coins, Crown, Info, Sparkles } from "@/ui/icons";

const TEXT = {
  checkoutSuccess: {
    badge: "Payment Confirmed",
    heading: "Thanks for topping up your Fight Credits!",
    description:
      "Your credit pack is being applied automatically via Stripe webhook. If your updated balance isn't shown yet, refresh in a few seconds.",
  },
  checkoutCancelled: {
    badge: "Checkout Cancelled",
    heading: "No charge was made.",
    description:
      "Changed your mind? You can pick up a pack anytime or jump into Mode 2 to earn free credits.",
  },
  signedOut: {
    badge: "Sign In to Manage Credits",
    heading: "Claim 3 Free Fight Credits When You Sign In",
    description:
      "Create a free account to see your balance, track Mode 2 earn-back progress, view ledger history, and purchase credit packs.",
    cta: "Sign In or Sign Up",
  },
  balance: {
    label: "Current Balance",
    unit: (count: number) => (count === 1 ? "Fight Credit" : "Fight Credits"),
    earnBackHeading: "Mode 2 Earn-Back Progress",
    judgeCta: "Judge a Match (Free)",
    newFightCta: "Start a Fight",
  },
} as const;

const PRIMARY_LINK_CLASSES =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-[var(--pf-radius)] border-[color:var(--pf-border-color)] [border-width:var(--pf-border-width)] [border-style:var(--pf-border-style)] bg-[var(--pf-accent)] px-4 py-2 text-sm font-semibold text-[var(--pf-accent-ink)] [box-shadow:var(--pf-shadow)] transition-all duration-150 hover:brightness-105 hover:[box-shadow:var(--pf-shadow-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pf-accent)]";

const SECONDARY_LINK_CLASSES =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-[var(--pf-radius)] border-[color:var(--pf-border-color)] [border-width:var(--pf-border-width)] [border-style:var(--pf-border-style)] bg-[var(--pf-surface)] px-4 py-2 text-sm font-semibold text-[var(--pf-ink)] [box-shadow:var(--pf-shadow)] transition-all duration-150 hover:bg-[var(--pf-surface-raised)] hover:[box-shadow:var(--pf-shadow-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pf-accent)]";

export type CheckoutBannerKind = "success" | "cancelled" | null;

type CreditsWalletSummaryUser = {
  creditBalance: number;
  mode2JudgedRoundsCount: number;
};

export type CreditsWalletSummaryProps = {
  user: CreditsWalletSummaryUser | null;
  checkoutStatus: CheckoutBannerKind;
};

export default function CreditsWalletSummary({
  user,
  checkoutStatus,
}: CreditsWalletSummaryProps) {
  return (
    <div className="flex flex-col gap-6">
      {checkoutStatus === "success" ? (
        <Card
          role="status"
          variant="stage"
          padding="md"
          className="flex flex-col gap-2"
        >
          <Badge
            variant="success"
            size="sm"
            icon={<Check className="h-3.5 w-3.5" aria-hidden="true" />}
            className="w-fit"
          >
            {TEXT.checkoutSuccess.badge}
          </Badge>
          <h2 className="font-[family-name:var(--pf-font-display)] text-lg font-black text-[var(--pf-ink)]">
            {TEXT.checkoutSuccess.heading}
          </h2>
          <p className="text-sm leading-relaxed text-[var(--pf-muted)]">
            {TEXT.checkoutSuccess.description}
          </p>
        </Card>
      ) : null}

      {checkoutStatus === "cancelled" ? (
        <Card
          role="status"
          variant="subtle"
          padding="md"
          className="flex flex-col gap-2"
        >
          <Badge
            variant="neutral"
            size="sm"
            icon={<Info className="h-3.5 w-3.5" aria-hidden="true" />}
            className="w-fit"
          >
            {TEXT.checkoutCancelled.badge}
          </Badge>
          <h2 className="font-[family-name:var(--pf-font-display)] text-lg font-black text-[var(--pf-ink)]">
            {TEXT.checkoutCancelled.heading}
          </h2>
          <p className="text-sm leading-relaxed text-[var(--pf-muted)]">
            {TEXT.checkoutCancelled.description}
          </p>
        </Card>
      ) : null}

      {user ? (
        <section
          aria-label={TEXT.balance.label}
          className="grid grid-cols-1 gap-4 md:grid-cols-12"
        >
          <Card
            variant="stage"
            padding="lg"
            className="flex flex-col justify-between gap-4 md:col-span-5"
          >
            <div className="flex flex-col gap-1">
              <span className="text-xs font-bold tracking-wider text-[var(--pf-muted)] uppercase">
                {TEXT.balance.label}
              </span>
              <div className="flex items-baseline gap-2">
                <span className="font-[family-name:var(--pf-font-display)] text-5xl font-black tracking-tight text-[var(--pf-ink)]">
                  {user.creditBalance}
                </span>
                <span className="text-sm font-bold text-[var(--pf-muted)]">
                  {TEXT.balance.unit(user.creditBalance)}
                </span>
              </div>
            </div>

            <Link href="/play/new" className={PRIMARY_LINK_CLASSES}>
              <Coins className="h-4 w-4" aria-hidden="true" />
              <span>{TEXT.balance.newFightCta}</span>
            </Link>
          </Card>

          <Card
            variant="elevated"
            padding="lg"
            className="flex flex-col justify-between gap-4 md:col-span-7"
          >
            <div className="flex flex-col gap-3">
              <h2 className="font-[family-name:var(--pf-font-display)] text-lg font-black text-[var(--pf-ink)]">
                {TEXT.balance.earnBackHeading}
              </h2>
              <EarnBackMeter
                judgedRoundsCount={user.mode2JudgedRoundsCount}
                lastEarnBackGrant={null}
              />
            </div>

            <Link
              href="/play/new?mode=human_judge"
              className={SECONDARY_LINK_CLASSES}
            >
              <Crown className="h-4 w-4" aria-hidden="true" />
              <span>{TEXT.balance.judgeCta}</span>
            </Link>
          </Card>
        </section>
      ) : (
        <Card
          as="section"
          variant="stage"
          padding="lg"
          className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex flex-col gap-2">
            <Badge
              variant="accent"
              size="sm"
              icon={<Sparkles className="h-3.5 w-3.5" aria-hidden="true" />}
              className="w-fit"
            >
              {TEXT.signedOut.badge}
            </Badge>
            <h2 className="font-[family-name:var(--pf-font-display)] text-xl font-black text-[var(--pf-ink)]">
              {TEXT.signedOut.heading}
            </h2>
            <p className="max-w-xl text-sm leading-relaxed text-[var(--pf-muted)]">
              {TEXT.signedOut.description}
            </p>
          </div>
          <Link href="/sign-in?next=/credits" className={PRIMARY_LINK_CLASSES}>
            {TEXT.signedOut.cta}
          </Link>
        </Card>
      )}
    </div>
  );
}
