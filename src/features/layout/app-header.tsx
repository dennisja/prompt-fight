"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import { authClient } from "@/lib/auth/client";
import { Badge, Button } from "@/ui";
import { Coins, Flame } from "@/ui/icons";

const TEXT = {
  brandName: "PromptFight",
  brandAriaLabel: "PromptFight home",
  navAriaLabel: "Primary navigation",
  nav: {
    arenas: "Arenas",
    newFight: "New Fight",
    credits: "Credits",
    uiKit: "UI Kit",
  },
  creditsLabel: (balance: number) =>
    `${balance} ${balance === 1 ? "Credit" : "Credits"}`,
  creditsLinkAriaLabel: (balance: number) =>
    `View credits balance: ${balance} ${balance === 1 ? "credit" : "credits"}`,
  signIn: "Sign In",
  signOut: "Sign Out",
  signingOut: "Signing Out...",
} as const;

type NavLinkItem = {
  href: string;
  label: string;
};

const NAV_LINKS: readonly NavLinkItem[] = [
  { href: "/", label: TEXT.nav.arenas },
  { href: "/play/new", label: TEXT.nav.newFight },
  { href: "/credits", label: TEXT.nav.credits },
];

const DEV_NAV_LINKS: readonly NavLinkItem[] = [
  { href: "/ui", label: TEXT.nav.uiKit },
];

export type AppHeaderUser = {
  name: string;
  creditBalance: number;
};

function isLinkActive(pathname: string, href: string): boolean {
  if (href === "/") {
    return pathname === "/";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export type AppHeaderProps = {
  user: AppHeaderUser | null;
  showDevLinks?: boolean;
};

export default function AppHeader({
  user,
  showDevLinks = false,
}: AppHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const navLinks = showDevLinks ? [...NAV_LINKS, ...DEV_NAV_LINKS] : NAV_LINKS;

  async function handleSignOut(): Promise<void> {
    setIsSigningOut(true);
    try {
      await authClient.signOut();
      router.refresh();
    } catch {
      // Keep the header interactive if sign-out fails transiently.
    } finally {
      setIsSigningOut(false);
    }
  }

  return (
    <header className="sticky top-0 z-30 border-b border-[color:var(--pf-border-color)] [border-bottom-style:var(--pf-border-style)] bg-[var(--pf-surface)]/95 text-[var(--pf-ink)] backdrop-blur-xs">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center gap-4 sm:gap-6">
          <Link
            href="/"
            aria-label={TEXT.brandAriaLabel}
            className="inline-flex items-center gap-2 rounded-[var(--pf-radius)] font-[family-name:var(--pf-font-display)] text-lg font-black tracking-tight text-[var(--pf-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pf-accent)]"
          >
            <span
              aria-hidden="true"
              className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--pf-radius)] border-[color:var(--pf-border-color)] [border-width:var(--pf-border-width)] [border-style:var(--pf-border-style)] bg-[var(--pf-accent)] text-[var(--pf-accent-ink)] [box-shadow:var(--pf-shadow)]"
            >
              <Flame className="h-4 w-4" aria-hidden="true" />
            </span>
            <span>{TEXT.brandName}</span>
          </Link>

          <nav
            aria-label={TEXT.navAriaLabel}
            className="flex flex-wrap items-center gap-1 sm:gap-1.5"
          >
            {navLinks.map((item) => {
              const isActive = isLinkActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={
                    isActive
                      ? "rounded-[var(--pf-radius)] bg-[var(--pf-surface-raised)] px-2.5 py-1.5 text-sm font-bold text-[var(--pf-ink)] underline decoration-[var(--pf-accent)] decoration-2 underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pf-accent)]"
                      : "rounded-[var(--pf-radius)] px-2.5 py-1.5 text-sm font-semibold text-[var(--pf-muted)] transition-colors hover:bg-[var(--pf-surface-raised)] hover:text-[var(--pf-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pf-accent)]"
                  }
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          {user ? (
            <>
              <Link
                href="/credits"
                aria-label={TEXT.creditsLinkAriaLabel(user.creditBalance)}
                className="rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pf-accent)]"
              >
                <Badge
                  variant="gold"
                  size="md"
                  icon={<Coins className="h-3.5 w-3.5" aria-hidden="true" />}
                >
                  {TEXT.creditsLabel(user.creditBalance)}
                </Badge>
              </Link>

              <Button
                variant="secondary"
                size="sm"
                isLoading={isSigningOut}
                loadingText={TEXT.signingOut}
                onClick={handleSignOut}
              >
                {TEXT.signOut}
              </Button>
            </>
          ) : (
            <Button
              variant="primary"
              size="sm"
              onClick={() => router.push("/sign-in")}
            >
              {TEXT.signIn}
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
