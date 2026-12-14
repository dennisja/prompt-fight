import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import {
  isReactionStampId,
  REACTION_STAMP_IDS,
  REACTION_STAMPS,
  ReactionStamp,
} from "@/ui";

describe("ReactionStamp", () => {
  it("should render all 6 stamps as static badges when onToggle is omitted", () => {
    const { container } = render(
      <div>
        {REACTION_STAMP_IDS.map((id) => (
          <ReactionStamp key={id} stampId={id} count={3} />
        ))}
      </div>
    );

    expect(REACTION_STAMP_IDS).toHaveLength(6);
    expect(screen.queryByRole("button")).toBeNull();
    for (const id of REACTION_STAMP_IDS) {
      expect(screen.getByText(REACTION_STAMPS[id].label)).toBeInTheDocument();
    }
    expect(isReactionStampId("savage")).toBe(true);
    expect(isReactionStampId("boring")).toBe(false);
    expect(container.querySelector("[title]")).toBeNull();
  });

  it("should render an accessible toggle button with aria-pressed when onToggle is provided", async () => {
    const onToggle = vi.fn();
    const user = userEvent.setup();

    const { rerender } = render(
      <ReactionStamp stampId="savage" isSelected={false} onToggle={onToggle} />
    );

    const button = screen.getByRole("button", { name: /savage/i });
    expect(button).toHaveAttribute("aria-pressed", "false");

    await user.click(button);
    expect(onToggle).toHaveBeenCalledWith("savage", true);

    rerender(<ReactionStamp stampId="savage" isSelected onToggle={onToggle} />);
    expect(button).toHaveAttribute("aria-pressed", "true");
  });
});
