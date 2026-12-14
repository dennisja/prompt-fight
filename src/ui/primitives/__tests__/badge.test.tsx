import { createRef } from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Coins } from "@/ui/icons";
import Badge, { type BadgeVariant } from "@/ui/primitives/badge";

describe("Badge", () => {
  it("should render Stage Theme CSS variable classes across all status variants and sizes", () => {
    const variants: BadgeVariant[] = [
      "neutral",
      "accent",
      "gold",
      "success",
      "warning",
      "danger",
    ];

    const { rerender } = render(<Badge>3 Credits</Badge>);
    const badge = screen.getByText("3 Credits");

    expect(badge).toHaveAttribute("data-variant", "neutral");
    expect(badge).toHaveAttribute("data-size", "md");
    expect(badge.className).toContain("bg-[var(--pf-surface-raised)]");

    for (const variant of variants) {
      rerender(
        <Badge variant={variant} size="sm">
          3 Credits
        </Badge>
      );
      expect(badge).toHaveAttribute("data-variant", variant);
      expect(badge).toHaveAttribute("data-size", "sm");
    }

    expect(badge.className).toContain("bg-[var(--pf-danger)]");
    expect(badge.className).toContain("text-[var(--pf-danger-ink)]");
  });

  it("should render optional leading icons as aria-hidden and forward refs", () => {
    const badgeRef = createRef<HTMLSpanElement>();

    render(
      <Badge
        ref={badgeRef}
        variant="gold"
        icon={<Coins data-testid="coins-icon" />}
      >
        +1 Fight Credit
      </Badge>
    );

    const badge = screen.getByText("+1 Fight Credit");
    const icon = screen.getByTestId("coins-icon");

    expect(badgeRef.current).toBe(badge);
    expect(badge.className).toContain("bg-[var(--pf-gold)]");
    expect(icon.parentElement).toHaveAttribute("aria-hidden", "true");
  });
});
