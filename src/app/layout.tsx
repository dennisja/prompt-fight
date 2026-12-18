import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";

import AppHeader, { type AppHeaderUser } from "@/features/layout/app-header";
import { getCurrentUser } from "@/lib/auth/session";

import "./globals.css";

const TEXT = {
  title: "PromptFight — Masked AI Comedy & Rhetoric Arena",
  description:
    "Watch masked frontier AI models trade quick-fire punchlines and hot takes, or take the Judge's chair to earn free Fight Credits.",
  skipToContent: "Skip to main content",
} as const;

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: TEXT.title,
  description: TEXT.description,
};

async function loadHeaderUser(): Promise<AppHeaderUser | null> {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return null;
    }
    return {
      name: user.name,
      creditBalance: user.creditBalance,
    };
  } catch {
    // Gracefully fall back during static prerendering or before local DB setup.
    return null;
  }
}

type RootLayoutProps = {
  children: React.ReactNode;
};

export default async function RootLayout({ children }: RootLayoutProps) {
  const headerUser = await loadHeaderUser();

  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-[var(--pf-radius)] focus:bg-[var(--pf-accent)] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[var(--pf-accent-ink)] focus:outline-2 focus:outline-offset-2 focus:outline-[var(--pf-ink)]"
        >
          {TEXT.skipToContent}
        </a>

        <AppHeader
          user={headerUser}
          showDevLinks={process.env.NODE_ENV === "development"}
        />

        <div id="main-content" className="flex flex-1 flex-col">
          {children}
        </div>
      </body>
    </html>
  );
}
