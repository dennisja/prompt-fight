import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import CreditPackCards from "@/features/credits/credit-pack-cards";
import CreditsWalletSummary from "@/features/credits/credits-wallet-summary";
import LedgerHistoryList from "@/features/credits/ledger-history-list";
import OutOfCreditsDialog from "@/features/credits/out-of-credits-dialog";
import { CREDIT_REASONS } from "@/lib/credits/types";

const mockPush = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
  }),
}));

describe("CreditPackCards", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("should render both credit packs, call POST /api/stripe/checkout, and redirect on 200", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          url: "https://checkout.stripe.com/c/pay/cs_test_1",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );
    vi.stubGlobal("fetch", fetchMock);
    const onRedirect = vi.fn();
    const user = userEvent.setup();

    render(<CreditPackCards onRedirect={onRedirect} />);

    expect(screen.getByText("Starter Brawl")).toBeInTheDocument();
    expect(screen.getByText("Main Event")).toBeInTheDocument();
    expect(screen.getByText("Best Value")).toBeInTheDocument();

    const buyButtons = screen.getAllByRole("button", { name: "Buy Pack" });
    expect(buyButtons).toHaveLength(2);

    await user.click(buyButtons[1]);

    await waitFor(() => {
      expect(onRedirect).toHaveBeenCalledWith(
        "https://checkout.stripe.com/c/pay/cs_test_1"
      );
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/stripe/checkout",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ packId: "main-event-120" }),
      })
    );
  });

  it("should redirect to sign-in on 401 and display a friendly alert on 503", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ error: "Authentication required." }), {
          status: 401,
        })
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            error: "Stripe Checkout is not configured for this environment.",
          }),
          { status: 503 }
        )
      );
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();

    render(<CreditPackCards />);

    const buyButtons = screen.getAllByRole("button", { name: "Buy Pack" });
    await user.click(buyButtons[0]);

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith("/sign-in?next=/credits");
    });

    await user.click(buyButtons[0]);

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(/not configured/i);
  });
});

describe("LedgerHistoryList", () => {
  it("should render empty state when there are no ledger entries", () => {
    render(<LedgerHistoryList entries={[]} />);

    expect(screen.getByText("No credit activity yet")).toBeInTheDocument();
  });

  it("should render mapped labels, formatted deltas, balances, and deterministic UTC timestamps", () => {
    render(
      <LedgerHistoryList
        entries={[
          {
            id: "l1",
            delta: 50,
            balanceAfter: 53,
            reason: CREDIT_REASONS.purchase,
            createdAt: new Date("2026-12-15T10:05:00.000Z"),
          },
          {
            id: "l2",
            delta: 1,
            balanceAfter: 3,
            reason: CREDIT_REASONS.detectiveBonus,
            createdAt: "2026-12-14T22:30:00.000Z",
          },
          {
            id: "l3",
            delta: 1,
            balanceAfter: 2,
            reason: CREDIT_REASONS.mode2EarnBack,
            createdAt: "2026-12-14T20:00:00.000Z",
          },
          {
            id: "l4",
            delta: -1,
            balanceAfter: 1,
            reason: CREDIT_REASONS.matchStart,
            createdAt: "2026-12-14T18:15:00.000Z",
          },
          {
            id: "l5",
            delta: 3,
            balanceAfter: 3,
            reason: CREDIT_REASONS.signup,
            createdAt: "2026-12-14T18:00:00.000Z",
          },
        ]}
      />
    );

    expect(screen.getByText("Credit Pack Purchase")).toBeInTheDocument();
    expect(screen.getByText("+50")).toBeInTheDocument();
    expect(screen.getByText("Balance: 53")).toBeInTheDocument();
    expect(screen.getByText("2026-12-15 10:05 UTC")).toBeInTheDocument();

    expect(screen.getByText("Model Detective Bonus")).toBeInTheDocument();
    expect(screen.getByText("Mode 2 Earn-Back")).toBeInTheDocument();
    expect(screen.getByText("AI Fight Started")).toBeInTheDocument();
    expect(screen.getByText("-1")).toBeInTheDocument();
    expect(screen.getByText("Signup Bonus")).toBeInTheDocument();
    expect(screen.getByText("+3")).toBeInTheDocument();
  });
});

describe("OutOfCreditsDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("should render both CTAs and switch to Mode 2 when earn-back CTA is clicked", async () => {
    const onClose = vi.fn();
    const onSwitchToMode2 = vi.fn();
    const user = userEvent.setup();

    render(
      <OutOfCreditsDialog
        isOpen
        onClose={onClose}
        onSwitchToMode2={onSwitchToMode2}
      />
    );

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Buy 50 Fights ($5)" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "View all credit packs" })
    ).toHaveAttribute("href", "/credits");

    await user.click(
      screen.getByRole("button", {
        name: "Judge 3 Rounds to Earn 1 Free Fight",
      })
    );

    expect(onSwitchToMode2).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("should start starter-50 Stripe Checkout when Buy 50 Fights ($5) is clicked", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          url: "https://checkout.stripe.com/c/pay/cs_starter",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );
    vi.stubGlobal("fetch", fetchMock);
    const onRedirect = vi.fn();
    const user = userEvent.setup();

    render(
      <OutOfCreditsDialog isOpen onClose={vi.fn()} onRedirect={onRedirect} />
    );

    expect(
      screen.getByRole("link", {
        name: "Judge 3 Rounds to Earn 1 Free Fight",
      })
    ).toHaveAttribute("href", "/play/new?mode=human_judge");

    await user.click(
      screen.getByRole("button", { name: "Buy 50 Fights ($5)" })
    );

    await waitFor(() => {
      expect(onRedirect).toHaveBeenCalledWith(
        "https://checkout.stripe.com/c/pay/cs_starter"
      );
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/stripe/checkout",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ packId: "starter-50" }),
      })
    );
  });
});

describe("CreditsWalletSummary", () => {
  it("should display credit balance, earn-back progress, and checkout status banners", () => {
    const { rerender } = render(
      <CreditsWalletSummary
        user={{ creditBalance: 4, mode2JudgedRoundsCount: 5 }}
        checkoutStatus="success"
      />
    );

    expect(screen.getByRole("status")).toHaveTextContent(
      /Thanks for topping up your Fight Credits/i
    );
    expect(screen.getByText("4")).toBeInTheDocument();
    expect(
      screen.getByText(/Rounds Judged: 2\/3 toward \+1 Free Fight Credit/i)
    ).toBeInTheDocument();

    rerender(<CreditsWalletSummary user={null} checkoutStatus="cancelled" />);

    expect(screen.getByRole("status")).toHaveTextContent(/No charge was made/i);
    expect(
      screen.getByRole("link", { name: "Sign In or Sign Up" })
    ).toHaveAttribute("href", "/sign-in?next=/credits");
  });
});
