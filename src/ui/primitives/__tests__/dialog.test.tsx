import { useRef, useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { Button, Dialog } from "@/ui";

function DialogHarness() {
  const [isOpen, setIsOpen] = useState(false);
  const primaryActionRef = useRef<HTMLButtonElement>(null);

  return (
    <div>
      <Button onClick={() => setIsOpen(true)}>Launch Mode 1</Button>
      <Dialog
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title="Out of Fight Credits"
        description="Judge 3 quick rounds to earn a free fight or top up now."
        initialFocusRef={primaryActionRef}
        footer={
          <>
            <Button ref={primaryActionRef} variant="secondary">
              Judge 3 Rounds (Free)
            </Button>
            <Button variant="primary">Get 50 Fights ($5)</Button>
          </>
        }
      >
        <p>Your current balance is 0 credits.</p>
      </Dialog>
    </div>
  );
}

describe("Dialog", () => {
  it("should wire ARIA attributes, trap Tab focus, and restore trigger focus on Escape", async () => {
    const user = userEvent.setup();
    render(<DialogHarness />);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    const trigger = screen.getByRole("button", { name: "Launch Mode 1" });
    await user.click(trigger);

    const dialog = screen.getByRole("dialog", {
      name: "Out of Fight Credits",
    });
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(dialog).not.toHaveAttribute("title");
    expect(dialog).toHaveAccessibleDescription(
      "Judge 3 quick rounds to earn a free fight or top up now."
    );
    expect(document.body.style.overflow).toBe("hidden");

    const closeButton = screen.getByRole("button", { name: "Close dialog" });
    const freeAction = screen.getByRole("button", {
      name: "Judge 3 Rounds (Free)",
    });
    const buyAction = screen.getByRole("button", {
      name: "Get 50 Fights ($5)",
    });

    // initialFocusRef focuses the Mode 2 CTA first
    expect(freeAction).toHaveFocus();

    // Tab forward to last element, then wrap around to first focusable element (Close button)
    await user.tab();
    expect(buyAction).toHaveFocus();

    await user.tab();
    expect(closeButton).toHaveFocus();

    // Shift+Tab wraps backward from first element to last element
    await user.tab({ shift: true });
    expect(buyAction).toHaveFocus();

    // Escape closes the dialog and restores focus to the trigger button
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe("");
    expect(trigger).toHaveFocus();
  });

  it("should dismiss on backdrop click or close button click while ignoring clicks inside panel", async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();

    const { rerender } = render(
      <Dialog isOpen onClose={onClose} title="Match Rules" size="lg">
        <p>Three rounds, 40 words max.</p>
      </Dialog>
    );

    const dialog = screen.getByRole("dialog", { name: "Match Rules" });
    expect(dialog).toHaveAttribute("data-size", "lg");
    expect(dialog).not.toHaveAttribute("aria-describedby");

    await user.click(screen.getByText("Three rounds, 40 words max."));
    expect(onClose).not.toHaveBeenCalled();

    await user.click(screen.getByTestId("dialog-backdrop"));
    expect(onClose).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("button", { name: "Close dialog" }));
    expect(onClose).toHaveBeenCalledTimes(2);

    rerender(
      <Dialog
        isOpen
        onClose={onClose}
        title="Locked Modal"
        canCloseOnBackdrop={false}
        canCloseOnEscape={false}
      >
        <p>Await unmasking ceremony.</p>
      </Dialog>
    );

    await user.click(screen.getByTestId("dialog-backdrop"));
    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
