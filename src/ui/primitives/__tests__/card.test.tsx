import { createRef } from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import Card, { type CardPadding, type CardVariant } from "@/ui/primitives/card";

describe("Card", () => {
  it("should render semantic Stage Theme token classes across variants and paddings", () => {
    const variants: CardVariant[] = ["elevated", "stage", "subtle"];
    const paddings: CardPadding[] = ["none", "sm", "md", "lg"];

    const { rerender } = render(<Card data-testid="stage-card">Bout #1</Card>);
    const card = screen.getByTestId("stage-card");

    expect(card.tagName).toBe("DIV");
    expect(card).toHaveAttribute("data-variant", "elevated");
    expect(card).toHaveAttribute("data-padding", "md");
    expect(card.className).toContain("bg-[var(--pf-surface)]");
    expect(card.className).toContain("rounded-[var(--pf-radius)]");

    for (const variant of variants) {
      rerender(
        <Card data-testid="stage-card" variant={variant}>
          Bout #1
        </Card>
      );
      expect(card).toHaveAttribute("data-variant", variant);
    }

    expect(card.className).toContain("bg-[var(--pf-surface-raised)]");

    for (const padding of paddings) {
      rerender(
        <Card data-testid="stage-card" padding={padding}>
          Bout #1
        </Card>
      );
      expect(card).toHaveAttribute("data-padding", padding);
    }
  });

  it("should support tilted and interactive modifiers, polymorphic semantic elements, and refs", () => {
    const sectionRef = createRef<HTMLElement>();

    render(
      <Card
        as="section"
        ref={sectionRef}
        aria-label="Featured Match"
        variant="stage"
        isTilted
        isInteractive
      >
        Championship Card
      </Card>
    );

    const section = screen.getByRole("region", { name: "Featured Match" });
    expect(section.tagName).toBe("SECTION");
    expect(section).toHaveAttribute("data-tilted", "true");
    expect(section).toHaveAttribute("data-interactive", "true");
    expect(section.className).toContain("rotate(var(--pf-card-tilt))");
    expect(section.className).toContain(
      "hover:[box-shadow:var(--pf-shadow-hover)]"
    );
    expect(sectionRef.current).toBe(section);
  });
});
