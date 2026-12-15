import type { Metadata } from "next";
import Link from "next/link";

import CreditPackCards from "@/features/credits/credit-pack-cards";
import CreditsWalletSummary, {
  type CheckoutBannerKind,
} from "@/features/credits/credits-wallet-summary";
import LedgerHistoryList, {
  type LedgerHistoryEntry,
} from "@/features/credits/ledger-history-list";
import { getCurrentUser, type AuthenticatedUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { Badge, StageThemeProvider } from "@/ui";
import { Coins, ShieldCheck } from "@/ui/icons";

const TEXT = {
  pageTitle: "Fight Credits — PromptFight",
  pageDescription:
    "Check your Fight Credit balance, track your Mode 2 earn-back meter, buy credit packs, and review recent credit activity.",
  eyebrow: "Fight Credits Wallet",
  heading: "Fuel the Stage",
  subtitle:
    "Mode 1 AI Shows cost 1 Fight Credit. Judge 3 Mode 2 rounds for free to earn +1 credit automatically, or stock up with non-expiring packs.",
  packs: {
    heading: "Credit Packs",
    subtitle:
      "One-time Stripe Checkout purchases. Credits never expire and there are no subscriptions.",
  },
  history: {
    heading: "Recent Credit Activity",
    subtitle: "Your latest 25 credit ledger entries in UTC.",
  },
  footer: {
    termsNote: "Non-expiring digital credits · Secure Stripe Checkout",
    termsLink: "Credits Terms & Refund Policy",
  },
} as const;

export const metadata: Metadata = {
  title: TEXT.pageTitle,
  description: TEXT.pageDescription,
};

type CreditsSearchParams = {
  checkout?: string | string[];
};

function readCheckoutStatus(
  raw: string | string[] | undefined
): CheckoutBannerKind {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (value === "success" || value === "cancelled") {
    return value;
  }
  return null;
}

async function loadCreditsWallet(): Promise<{
  user: AuthenticatedUser | null;
  entries: LedgerHistoryEntry[];
}> {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return { user: null, entries: [] };
    }

    const entries = await prisma.creditLedgerEntry.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 25,
      select: {
        id: true,
        delta: true,
        balanceAfter: true,
        reason: true,
        createdAt: true,
      },
    });

    return { user, entries };
  } catch {
    return { user: null, entries: [] };
  }
}

type CreditsPageProps = {
  searchParams: Promise<CreditsSearchParams>;
};

export default async function CreditsPage({ searchParams }: CreditsPageProps) {
  const [params, wallet] = await Promise.all([
    searchParams,
    loadCreditsWallet(),
  ]);
  const checkoutStatus = readCheckoutStatus(params.checkout);
  const { user, entries } = wallet;

  return (
    <StageThemeProvider initialTheme="arena" className="flex flex-1 flex-col">
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-4 py-8 sm:px-6 sm:py-10">
        <div className="flex flex-col gap-2">
          <Badge
            variant="gold"
            size="sm"
            icon={<Coins className="h-3.5 w-3.5" aria-hidden="true" />}
            className="w-fit"
          >
            {TEXT.eyebrow}
          </Badge>
          <h1 className="font-[family-name:var(--pf-font-display)] text-3xl font-black tracking-tight text-[var(--pf-ink)] sm:text-4xl">
            {TEXT.heading}
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-[var(--pf-muted)] sm:text-base">
            {TEXT.subtitle}
          </p>
        </div>

        <CreditsWalletSummary user={user} checkoutStatus={checkoutStatus} />

        <section
          aria-labelledby="credit-packs-heading"
          className="flex flex-col gap-4"
        >
          <div className="flex flex-col gap-1">
            <h2
              id="credit-packs-heading"
              className="font-[family-name:var(--pf-font-display)] text-2xl font-black tracking-tight text-[var(--pf-ink)]"
            >
              {TEXT.packs.heading}
            </h2>
            <p className="text-sm text-[var(--pf-muted)]">
              {TEXT.packs.subtitle}
            </p>
          </div>
          <CreditPackCards />
        </section>

        {user ? (
          <section
            aria-labelledby="credit-history-heading"
            className="flex flex-col gap-4"
          >
            <div className="flex flex-col gap-1">
              <h2
                id="credit-history-heading"
                className="font-[family-name:var(--pf-font-display)] text-2xl font-black tracking-tight text-[var(--pf-ink)]"
              >
                {TEXT.history.heading}
              </h2>
              <p className="text-sm text-[var(--pf-muted)]">
                {TEXT.history.subtitle}
              </p>
            </div>
            <LedgerHistoryList entries={entries} />
          </section>
        ) : null}

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[color:var(--pf-border-color)] pt-5 text-xs text-[var(--pf-muted)]">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            {TEXT.footer.termsNote}
          </span>
          <Link
            href="/terms"
            className="font-semibold text-[var(--pf-ink)] underline underline-offset-4 hover:text-[var(--pf-accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pf-accent)]"
          >
            {TEXT.footer.termsLink}
          </Link>
        </footer>
      </main>
    </StageThemeProvider>
  );
}
