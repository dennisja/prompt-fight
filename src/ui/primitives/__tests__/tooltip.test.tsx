import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { Button, Sparkles, Tooltip } from "@/ui";

describe("Tooltip", () => {
  it("should reveal role='tooltip' on keyboard focus, link aria-describedby, and dismiss on Escape or blur", async () => {
    const user = userEvent.setup();

    render(
      <div>
        <Tooltip content="Switch stage theme" side="bottom">
          <Button
            iconOnly
            aria-label="Switch stage theme"
            aria-describedby="existing-note"
          >
            <Sparkles />
          </Button>
        </Tooltip>
        <Button variant="secondary">Next Control</Button>
      </div>
    );

    const trigger = screen.getByRole("button", { name: "Switch stage theme" });
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
    expect(trigger).toHaveAttribute("aria-describedby", "existing-note");
    expect(trigger).not.toHaveAttribute("title");

    await user.tab();
    expect(trigger).toHaveFocus();

    const tooltip = screen.getByRole("tooltip");
    expect(tooltip).toHaveTextContent("Switch stage theme");
    expect(tooltip).toHaveAttribute("data-side", "bottom");
    expect(trigger).toHaveAttribute(
      "aria-describedby",
      `existing-note ${tooltip.id}`
    );

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
    expect(trigger).toHaveAttribute("aria-describedby", "existing-note");

    // Re-open via hover, then unhover to dismiss
    await user.hover(trigger);
    expect(screen.getByRole("tooltip")).toBeInTheDocument();

    await user.unhover(trigger);
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();

    // Focus next control, shift-tab back onto trigger to open, then tab away to verify blur dismissal
    await user.tab();
    expect(screen.getByRole("button", { name: "Next Control" })).toHaveFocus();

    await user.tab({ shift: true });
    expect(trigger).toHaveFocus();
    expect(screen.getByRole("tooltip")).toBeInTheDocument();

    await user.tab();
    expect(screen.getByRole("button", { name: "Next Control" })).toHaveFocus();
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });

  it("should suppress tooltip popup when isDisabled or content is empty", async () => {
    const user = userEvent.setup();

    const { rerender } = render(
      <Tooltip content="Hidden hint" isDisabled>
        <Button>Muted</Button>
      </Tooltip>
    );

    await user.hover(screen.getByRole("button", { name: "Muted" }));
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();

    rerender(
      <Tooltip content="   ">
        <Button>Muted</Button>
      </Tooltip>
    );

    await user.hover(screen.getByRole("button", { name: "Muted" }));
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });
});
