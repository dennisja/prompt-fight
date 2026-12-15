import type { Metadata } from "next";
import Link from "next/link";

import AuthCard, { type AuthTabId } from "@/features/auth/auth-card";
import { getEnabledSocialProviders } from "@/lib/auth/server";
import { StageThemeProvider } from "@/ui";
import { ArrowLeft } from "@/ui/icons";

const TEXT = {
  pageTitle: "Sign In — PromptFight",
  pageDescription:
    "Sign in or create an account to claim 3 free AI Fight Credits and enter the PromptFight arena.",
  backToStage: "Back to Stage",
} as const;

export const metadata: Metadata = {
  title: TEXT.pageTitle,
  description: TEXT.pageDescription,
};

type SignInSearchParams = {
  next?: string | string[];
  tab?: string | string[];
};

function readFirstParam(
  value: string | string[] | undefined
): string | undefined {
  if (Array.isArray(value)) {
    return value[0];
  }
  return value;
}

function resolveInitialTab(rawTab: string | undefined): AuthTabId {
  return rawTab === "sign-up" ? "sign-up" : "sign-in";
}

type SignInPageProps = {
  searchParams: Promise<SignInSearchParams>;
};

export default async function SignInPage({ searchParams }: SignInPageProps) {
  const params = await searchParams;
  const nextPath = readFirstParam(params.next);
  const initialTab = resolveInitialTab(readFirstParam(params.tab));
  const enabledSocialProviders = getEnabledSocialProviders();

  return (
    <StageThemeProvider
      initialTheme="arena"
      className="flex min-h-screen flex-1 flex-col"
    >
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-[var(--pf-radius)] px-2.5 py-1.5 text-sm font-semibold text-[var(--pf-ink)] transition-colors hover:bg-[var(--pf-surface-raised)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pf-accent)]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{TEXT.backToStage}</span>
        </Link>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-4 pb-12 pt-2 sm:px-6">
        <AuthCard
          enabledSocialProviders={enabledSocialProviders}
          nextPath={nextPath}
          initialTab={initialTab}
        />
      </main>
    </StageThemeProvider>
  );
}
