import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";

import UiKitchenSinkPage from "@/app/ui/page";
import { MASCOT_LIST, REACTION_STAMP_LIST } from "@/ui";

describe("UiKitchenSinkPage (/ui)", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("should render all primitives and theatrical stage components and live-switch across arena, neon, and paper", async () => {
    const user = userEvent.setup();
    const { container } = render(<UiKitchenSinkPage />);

    expect(
      screen.getByRole("heading", {
        name: "PromptFight Theatrical Stage & Component Gallery",
      })
    ).toBeInTheDocument();

    for (const mascot of MASCOT_LIST) {
      expect(screen.getAllByText(mascot.name).length).toBeGreaterThan(0);
    }

    expect(screen.getByText("Round 2 of 3")).toBeInTheDocument();
    expect(screen.getByText("MIC DROP!")).toBeInTheDocument();

    for (const stamp of REACTION_STAMP_LIST) {
      expect(
        screen.getByRole("button", { name: new RegExp(stamp.label, "i") })
      ).toBeInTheDocument();
    }

    const themeWrapper = container.querySelector("[data-stage-theme]");
    expect(themeWrapper).toHaveAttribute("data-stage-theme", "arena");

    const topPicker = screen.getByRole("radiogroup", { name: "Stage theme" });
    await user.click(
      within(topPicker).getByRole("radio", { name: /neon club/i })
    );
    expect(themeWrapper).toHaveAttribute("data-stage-theme", "neon");

    await user.click(
      within(topPicker).getByRole("radio", { name: /paper stage/i })
    );
    expect(themeWrapper).toHaveAttribute("data-stage-theme", "paper");

    expect(container.querySelector("[title]")).toBeNull();
  });

  it("should support interactive stage controls, reaction stamps, and dialog overlay on /ui", async () => {
    const user = userEvent.setup();
    render(<UiKitchenSinkPage />);

    expect(screen.queryByTestId("unmasked-provider-pill")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Unmask Models" }));
    expect(screen.getAllByTestId("unmasked-provider-pill")).toHaveLength(3);

    await user.click(screen.getByRole("button", { name: "Hide Paddles" }));
    expect(screen.queryByText("MIC DROP!")).toBeNull();

    const savageStamp = screen.getByRole("button", { name: /savage/i });
    expect(savageStamp).toHaveAttribute("aria-pressed", "false");
    await user.click(savageStamp);
    expect(savageStamp).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("3 selected")).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Open Stage Rules Dialog" })
    );
    expect(
      screen.getByRole("dialog", { name: "Backstage House Rules" })
    ).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
