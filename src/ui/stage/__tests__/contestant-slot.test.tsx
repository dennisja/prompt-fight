import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ContestantSlot } from "@/ui";

describe("ContestantSlot", () => {
  it("should render masked mascot, theme-reactive prop layers, score badge, and keep provider hidden when masked", () => {
    const { container } = render(
      <ContestantSlot
        mascotId="toaster-knight"
        slotLabel="Contestant B"
        totalScore={18.5}
      />
    );

    expect(
      screen.getByRole("heading", { name: "Toaster Knight" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: "Toaster Knight" })
    ).toBeInTheDocument();
    expect(screen.getByText("Contestant B")).toBeInTheDocument();
    expect(screen.getByText("18.5 pts")).toBeInTheDocument();
    expect(screen.queryByTestId("unmasked-provider-pill")).toBeNull();
    expect(
      container.querySelector('[data-prop-variant="arena"]')
    ).not.toBeNull();
    expect(
      container.querySelector('[data-prop-variant="neon"]')
    ).not.toBeNull();
    expect(
      container.querySelector('[data-prop-variant="paper"]')
    ).not.toBeNull();
    expect(container.querySelector("[title]")).toBeNull();
  });

  it("should highlight winners and display unmaskedProvider pill after match reveal", () => {
    render(
      <ContestantSlot
        mascotId="velvet-fox"
        displayName="Sir Velvet"
        totalScore={27.9}
        isWinner
        unmaskedProvider="Claude Sonnet"
      />
    );

    const article = screen.getByRole("article");
    expect(article).toHaveAttribute("data-winner", "true");
    expect(
      screen.getByRole("heading", { name: "Sir Velvet" })
    ).toBeInTheDocument();
    expect(screen.getByText("Winner")).toBeInTheDocument();
    expect(screen.getByTestId("unmasked-provider-pill")).toHaveTextContent(
      "Unmasked: Claude Sonnet"
    );
  });
});
