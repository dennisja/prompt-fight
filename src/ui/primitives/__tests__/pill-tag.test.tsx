import { createRef, useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { Flame, PillTag, type PillTagProps } from "@/ui";

function ToggleHarness() {
  const [isSelected, setIsSelected] = useState(false);

  return (
    <PillTag isSelected={isSelected} onSelectedChange={setIsSelected} icon="🔥">
      Savage
    </PillTag>
  );
}

describe("PillTag", () => {
  it("should toggle aria-pressed via pointer and keyboard activation and render leading icons", async () => {
    // @ts-expect-error native HTML title attribute is omitted in favor of Tooltip
    const disallowedTitleProp: PillTagProps = { title: "Native tooltip" };
    expect(disallowedTitleProp).toBeDefined();

    const user = userEvent.setup();
    render(<ToggleHarness />);

    const chip = screen.getByRole("button", { name: "Savage" });
    expect(chip).toHaveAttribute("type", "button");
    expect(chip).toHaveAttribute("aria-pressed", "false");
    expect(chip).toHaveAttribute("data-selected", "false");
    expect(chip.className).toContain("bg-[var(--pf-surface)]");
    expect(screen.getByText("🔥")).toHaveAttribute("aria-hidden", "true");

    await user.click(chip);
    expect(chip).toHaveAttribute("aria-pressed", "true");
    expect(chip).toHaveAttribute("data-selected", "true");
    expect(chip.className).toContain("bg-[var(--pf-accent)]");

    chip.focus();
    await user.keyboard(" ");
    expect(chip).toHaveAttribute("aria-pressed", "false");
  });

  it("should support size variants, forward refs, and respect disabled or prevented clicks", async () => {
    const pillRef = createRef<HTMLButtonElement>();
    const onSelectedChange = vi.fn();
    const user = userEvent.setup();

    const { rerender } = render(
      <PillTag
        ref={pillRef}
        size="sm"
        icon={<Flame data-testid="flame-icon" />}
        onClick={(event) => event.preventDefault()}
        onSelectedChange={onSelectedChange}
      >
        Hot Take
      </PillTag>
    );

    const chip = screen.getByRole("button", { name: "Hot Take" });
    expect(pillRef.current).toBe(chip);
    expect(chip).toHaveAttribute("data-size", "sm");
    expect(screen.getByTestId("flame-icon")).toBeInTheDocument();

    await user.click(chip);
    expect(onSelectedChange).not.toHaveBeenCalled();

    rerender(
      <PillTag disabled onSelectedChange={onSelectedChange}>
        Locked Tag
      </PillTag>
    );
    const disabledChip = screen.getByRole("button", { name: "Locked Tag" });
    expect(disabledChip).toBeDisabled();

    await user.click(disabledChip);
    expect(onSelectedChange).not.toHaveBeenCalled();
  });
});
