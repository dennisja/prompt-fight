import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import AppHeader from "@/features/layout/app-header";

const mockPush = vi.fn();
const mockRefresh = vi.fn();
const mockSignOut = vi.fn();
let mockPathname = "/";

vi.mock("next/navigation", () => ({
  usePathname: () => mockPathname,
  useRouter: () => ({
    push: mockPush,
    refresh: mockRefresh,
  }),
}));

vi.mock("@/lib/auth/client", () => ({
  authClient: {
    signOut: (...args: unknown[]) => mockSignOut(...args),
  },
}));

describe("AppHeader", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPathname = "/";
  });

  it("should render primary navigation links and Sign In button when signed out", async () => {
    const user = userEvent.setup();
    render(<AppHeader user={null} />);

    expect(
      screen.getByRole("link", { name: "PromptFight home" })
    ).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "Arenas" })).toHaveAttribute(
      "aria-current",
      "page"
    );
    expect(screen.getByRole("link", { name: "New Fight" })).toHaveAttribute(
      "href",
      "/play/new"
    );
    expect(screen.getByRole("link", { name: "Credits" })).toHaveAttribute(
      "href",
      "/credits"
    );
    expect(
      screen.queryByRole("link", { name: "UI Kit" })
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Sign In" }));
    expect(mockPush).toHaveBeenCalledWith("/sign-in");
  });

  it("should show the UI Kit dev link only when showDevLinks is enabled", () => {
    render(<AppHeader user={null} showDevLinks />);

    expect(screen.getByRole("link", { name: "UI Kit" })).toHaveAttribute(
      "href",
      "/ui"
    );
  });

  it("should render live credit balance badge and sign out signed-in users", async () => {
    mockPathname = "/play/new";
    mockSignOut.mockResolvedValueOnce({ data: { success: true } });
    const user = userEvent.setup();

    render(<AppHeader user={{ name: "Judge Whiskers", creditBalance: 3 }} />);

    expect(screen.getByRole("link", { name: "New Fight" })).toHaveAttribute(
      "aria-current",
      "page"
    );
    expect(
      screen.getByRole("link", { name: /View credits balance: 3 credits/i })
    ).toHaveTextContent("3 Credits");

    await user.click(screen.getByRole("button", { name: "Sign Out" }));

    expect(mockSignOut).toHaveBeenCalledTimes(1);
    expect(mockRefresh).toHaveBeenCalledTimes(1);
  });

  it("should format singular credit balance correctly", () => {
    render(<AppHeader user={{ name: "Solo Fan", creditBalance: 1 }} />);

    expect(
      screen.getByRole("link", { name: /View credits balance: 1 credit/i })
    ).toHaveTextContent("1 Credit");
  });
});
