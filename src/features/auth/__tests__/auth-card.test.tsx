import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import AuthCard, { sanitizeRedirectPath } from "@/features/auth/auth-card";
import { StageThemeProvider } from "@/ui";

const mockPush = vi.fn();
const mockRefresh = vi.fn();
const mockSignInEmail = vi.fn();
const mockSignUpEmail = vi.fn();
const mockSignInSocial = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
    refresh: mockRefresh,
  }),
}));

vi.mock("@/lib/auth/client", () => ({
  authClient: {
    signIn: {
      email: (...args: unknown[]) => mockSignInEmail(...args),
      social: (...args: unknown[]) => mockSignInSocial(...args),
    },
    signUp: {
      email: (...args: unknown[]) => mockSignUpEmail(...args),
    },
  },
}));

function renderAuthCard(props: Parameters<typeof AuthCard>[0] = {}) {
  return render(
    <StageThemeProvider initialTheme="arena">
      <AuthCard {...props} />
    </StageThemeProvider>
  );
}

describe("sanitizeRedirectPath", () => {
  it("should allow relative paths and reject external or malformed targets", () => {
    expect(sanitizeRedirectPath("/lobby")).toBe("/lobby");
    expect(sanitizeRedirectPath("/match/abc?tab=score")).toBe(
      "/match/abc?tab=score"
    );
    expect(sanitizeRedirectPath(undefined)).toBe("/");
    expect(sanitizeRedirectPath("   ")).toBe("/");
    expect(sanitizeRedirectPath("https://evil.example/phish")).toBe("/");
    expect(sanitizeRedirectPath("//evil.example/phish")).toBe("/");
    expect(sanitizeRedirectPath("/\\evil.example")).toBe("/");
    expect(sanitizeRedirectPath("/lobby\nSet-Cookie: bad")).toBe("/");
  });
});

describe("AuthCard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should render starter credit badge, tabs, and omit social buttons when none are enabled", () => {
    renderAuthCard();

    expect(
      screen.getByText("Sign up for 3 free AI Fight Credits")
    ).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Sign In" })).toHaveAttribute(
      "aria-selected",
      "true"
    );
    expect(screen.getByRole("tab", { name: "Create Account" })).toHaveAttribute(
      "aria-selected",
      "false"
    );
    expect(
      screen.queryByRole("button", { name: /Continue with/i })
    ).not.toBeInTheDocument();
  });

  it("should validate sign-in input with Zod before calling Better Auth", async () => {
    const user = userEvent.setup();
    renderAuthCard();

    await user.type(screen.getByLabelText(/Email/i), "not-an-email");
    await user.type(screen.getByLabelText(/Password/i), "short");
    await user.click(screen.getByRole("button", { name: "Enter the Arena" }));

    expect(
      screen.getByText("Enter a valid email address.")
    ).toBeInTheDocument();
    expect(
      screen.getByText("Password must be at least 8 characters.")
    ).toBeInTheDocument();
    expect(mockSignInEmail).not.toHaveBeenCalled();
  });

  it("should sign in and redirect to a sanitized relative nextPath", async () => {
    const user = userEvent.setup();
    mockSignInEmail.mockResolvedValue({
      data: { user: { id: "u1" } },
      error: null,
    });
    renderAuthCard({ nextPath: "/lobby?arena=comedy" });

    await user.type(screen.getByLabelText(/Email/i), "player@example.com");
    await user.type(
      screen.getByLabelText(/Password/i),
      "correct-horse-battery"
    );
    await user.click(screen.getByRole("button", { name: "Enter the Arena" }));

    expect(mockSignInEmail).toHaveBeenCalledWith({
      email: "player@example.com",
      password: "correct-horse-battery",
    });
    expect(mockPush).toHaveBeenCalledWith("/lobby?arena=comedy");
    expect(mockRefresh).toHaveBeenCalledTimes(1);
  });

  it("should switch to Create Account, submit sign-up, and surface Better Auth errors", async () => {
    const user = userEvent.setup();
    mockSignUpEmail.mockResolvedValue({
      data: null,
      error: { message: "Email already registered." },
    });
    renderAuthCard();

    await user.click(screen.getByRole("tab", { name: "Create Account" }));
    await user.type(screen.getByLabelText(/Stage Name/i), "Judge Whiskers");
    await user.type(screen.getByLabelText(/Email/i), "taken@example.com");
    await user.type(screen.getByLabelText(/Password/i), "strong-pass-123");
    await user.click(
      screen.getByRole("button", { name: "Claim 3 Free Credits" })
    );

    expect(mockSignUpEmail).toHaveBeenCalledWith({
      name: "Judge Whiskers",
      email: "taken@example.com",
      password: "strong-pass-123",
    });
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Email already registered."
    );
    expect(mockPush).not.toHaveBeenCalled();
  });

  it("should render enabled OAuth buttons and pass sanitized callbackURL", async () => {
    const user = userEvent.setup();
    mockSignInSocial.mockResolvedValue({ data: {}, error: null });
    renderAuthCard({
      enabledSocialProviders: ["google", "github"],
      nextPath: "https://evil.example/redirect",
    });

    await user.click(
      screen.getByRole("button", { name: "Continue with Google" })
    );

    expect(
      screen.getByRole("button", { name: "Continue with GitHub" })
    ).toBeInTheDocument();
    expect(mockSignInSocial).toHaveBeenCalledWith({
      provider: "google",
      callbackURL: "/",
    });
  });
});
