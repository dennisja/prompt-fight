import { act } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import StageThemeProvider, {
  useStageTheme,
} from "@/ui/providers/stage-theme-provider";

const TEXT = {
  switchNeon: "Switch to Neon",
  switchPaper: "Switch to Paper",
  switchArena: "Switch to Arena",
} as const;

function ThemeHarness() {
  const { theme, themeMeta, themes, setTheme } = useStageTheme();

  return (
    <div>
      <span data-testid="active-theme">{theme}</span>
      <span data-testid="active-label">{themeMeta.label}</span>
      <span data-testid="theme-count">{themes.length}</span>
      <button type="button" onClick={() => setTheme("neon")}>
        {TEXT.switchNeon}
      </button>
      <button type="button" onClick={() => setTheme("paper")}>
        {TEXT.switchPaper}
      </button>
      <button type="button" onClick={() => setTheme("arena")}>
        {TEXT.switchArena}
      </button>
    </div>
  );
}

describe("StageThemeProvider", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("should default to arena theme, apply data-stage-theme, and switch themes cleanly", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <StageThemeProvider className="custom-stage-shell">
        <ThemeHarness />
      </StageThemeProvider>
    );

    const wrapper = container.querySelector("[data-stage-theme]");
    expect(wrapper).toHaveAttribute("data-stage-theme", "arena");
    expect(wrapper).toHaveClass("min-h-full", "custom-stage-shell");
    expect(screen.getByTestId("active-theme")).toHaveTextContent("arena");
    expect(screen.getByTestId("active-label")).toHaveTextContent(
      "Championship Arena"
    );
    expect(screen.getByTestId("theme-count")).toHaveTextContent("3");

    await user.click(screen.getByRole("button", { name: TEXT.switchNeon }));
    expect(wrapper).toHaveAttribute("data-stage-theme", "neon");
    expect(screen.getByTestId("active-theme")).toHaveTextContent("neon");
    expect(screen.getByTestId("active-label")).toHaveTextContent(
      "Neon Comedy Club"
    );

    await user.click(screen.getByRole("button", { name: TEXT.switchPaper }));
    expect(wrapper).toHaveAttribute("data-stage-theme", "paper");
    expect(screen.getByTestId("active-theme")).toHaveTextContent("paper");
  });

  it("should sync with localStorage when persistKey is provided and ignore invalid stored values", async () => {
    const user = userEvent.setup();
    window.localStorage.setItem("pf:test-theme", "invalid-theme");

    const { container } = render(
      <StageThemeProvider initialTheme="paper" persistKey="pf:test-theme">
        <ThemeHarness />
      </StageThemeProvider>
    );

    const wrapper = container.querySelector("[data-stage-theme]");
    expect(wrapper).toHaveAttribute("data-stage-theme", "paper");

    await user.click(screen.getByRole("button", { name: TEXT.switchNeon }));
    expect(wrapper).toHaveAttribute("data-stage-theme", "neon");
    expect(window.localStorage.getItem("pf:test-theme")).toBe("neon");
  });

  it("should hydrate cleanly without mismatch when localStorage differs from server initialTheme", async () => {
    window.localStorage.setItem("pf:hydrate-theme", "neon");

    const serverMarkup = renderToString(
      <StageThemeProvider initialTheme="arena" persistKey="pf:hydrate-theme">
        <ThemeHarness />
      </StageThemeProvider>
    );

    const host = document.createElement("div");
    host.innerHTML = serverMarkup;
    document.body.appendChild(host);

    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    let root: ReturnType<typeof hydrateRoot> | undefined;

    try {
      await act(async () => {
        root = hydrateRoot(
          host,
          <StageThemeProvider
            initialTheme="arena"
            persistKey="pf:hydrate-theme"
          >
            <ThemeHarness />
          </StageThemeProvider>
        );
      });

      expect(errorSpy).not.toHaveBeenCalled();
      expect(host.querySelector("[data-stage-theme]")).toHaveAttribute(
        "data-stage-theme",
        "neon"
      );
    } finally {
      await act(async () => {
        root?.unmount();
      });
      host.remove();
      errorSpy.mockRestore();
    }
  });

  it("should throw a descriptive error when useStageTheme is called outside StageThemeProvider", () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    try {
      expect(() => render(<ThemeHarness />)).toThrow(
        "useStageTheme must be used within a StageThemeProvider."
      );
    } finally {
      errorSpy.mockRestore();
    }
  });
});
