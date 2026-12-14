import { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import {
  Badge,
  Button,
  Card,
  getDefaultStageThemeForArena,
  isStageThemeId,
  STAGE_THEME_LIST,
  STAGE_THEMES,
  StageThemeProvider,
  Tabs,
  Trophy,
  useStageTheme,
  type StageThemeId,
  type StageThemeMeta,
  type TabItem,
} from "@/ui";

const SHOW_TABS: readonly TabItem<"round1" | "round2" | "locked" | "finale">[] =
  [
    {
      id: "round1",
      label: "Round 1",
      icon: <Trophy data-testid="round1-icon" />,
      content: <p>Opening roast round content</p>,
    },
    {
      id: "round2",
      label: "Round 2",
      badge: <Badge size="sm">Live</Badge>,
      content: <p>Escalation curveball content</p>,
    },
    {
      id: "locked",
      label: "Bonus Round",
      isDisabled: true,
      content: <p>Locked bonus content</p>,
    },
    {
      id: "finale",
      label: "Unmasking",
      content: <p>Guess which model is which</p>,
    },
  ];

const NAV_ONLY_TABS = [
  { id: "autonomous", label: "AI Show" },
  { id: "human_judge", label: "Human Judge" },
] as const;

function ControlledTabsHarness() {
  const [mode, setMode] =
    useState<(typeof NAV_ONLY_TABS)[number]["id"]>("autonomous");
  const { theme } = useStageTheme();

  return (
    <div data-active-theme={theme}>
      <Tabs
        ariaLabel="Match mode"
        items={NAV_ONLY_TABS}
        value={mode}
        onValueChange={setMode}
        isFullWidth
      />
      <p>Selected mode: {mode}</p>
    </div>
  );
}

describe("Tabs", () => {
  it("should navigate tabs with ArrowRight, ArrowLeft, Home, and End while skipping disabled tabs", async () => {
    const user = userEvent.setup();

    render(<Tabs ariaLabel="Match rounds" items={SHOW_TABS} />);

    const tablist = screen.getByRole("tablist", { name: "Match rounds" });
    expect(tablist).toHaveAttribute("aria-orientation", "horizontal");

    const round1Tab = screen.getByRole("tab", { name: "Round 1" });
    const round2Tab = screen.getByRole("tab", { name: /Round 2/ });
    const lockedTab = screen.getByRole("tab", { name: "Bonus Round" });
    const finaleTab = screen.getByRole("tab", { name: "Unmasking" });

    expect(round1Tab).toHaveAttribute("aria-selected", "true");
    expect(round1Tab).toHaveAttribute("tabIndex", "0");
    expect(round2Tab).toHaveAttribute("aria-selected", "false");
    expect(round2Tab).toHaveAttribute("tabIndex", "-1");
    expect(lockedTab).toBeDisabled();

    const activePanel = screen.getByRole("tabpanel");
    expect(round1Tab).toHaveAttribute("aria-controls", activePanel.id);
    expect(activePanel).toHaveTextContent("Opening roast round content");
    expect(
      screen.queryByText("Escalation curveball content")
    ).not.toBeInTheDocument();

    // Focus active tab and press ArrowRight -> moves to Round 2
    round1Tab.focus();
    await user.keyboard("{ArrowRight}");
    expect(round2Tab).toHaveFocus();
    expect(round2Tab).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel")).toHaveTextContent(
      "Escalation curveball content"
    );

    // ArrowRight skips disabled "Bonus Round" and selects "Unmasking"
    await user.keyboard("{ArrowRight}");
    expect(finaleTab).toHaveFocus();
    expect(finaleTab).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel")).toHaveTextContent(
      "Guess which model is which"
    );

    // ArrowRight wraps around from last tab back to first tab
    await user.keyboard("{ArrowRight}");
    expect(round1Tab).toHaveFocus();
    expect(round1Tab).toHaveAttribute("aria-selected", "true");

    // ArrowLeft wraps backward from first tab to last enabled tab
    await user.keyboard("{ArrowLeft}");
    expect(finaleTab).toHaveFocus();

    // Home jumps to first enabled tab; End jumps to last enabled tab
    await user.keyboard("{Home}");
    expect(round1Tab).toHaveFocus();

    await user.keyboard("{End}");
    expect(finaleTab).toHaveFocus();
  });

  it("should support controlled navigation-only tabs and re-export tokens, provider, and primitives from @/ui", async () => {
    const user = userEvent.setup();
    const neonMeta: StageThemeMeta = STAGE_THEMES.neon;
    const defaultComedyTheme: StageThemeId =
      getDefaultStageThemeForArena("comedy");

    expect(neonMeta.id).toBe("neon");
    expect(defaultComedyTheme).toBe("neon");
    expect(STAGE_THEME_LIST).toHaveLength(3);
    expect(isStageThemeId("paper")).toBe(true);
    expect(Button).toBeDefined();
    expect(Card).toBeDefined();

    render(
      <StageThemeProvider initialTheme="neon">
        <ControlledTabsHarness />
      </StageThemeProvider>
    );

    expect(screen.queryByRole("tabpanel")).not.toBeInTheDocument();
    expect(screen.getByText("Selected mode: autonomous")).toBeInTheDocument();

    const humanTab = screen.getByRole("tab", { name: "Human Judge" });
    await user.click(humanTab);

    expect(humanTab).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText("Selected mode: human_judge")).toBeInTheDocument();
  });
});
