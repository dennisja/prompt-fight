import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Button, StageFrame } from "@/ui";

describe("StageFrame", () => {
  it("should render arena banner, round indicator, header actions, backdrop layers, and footer", () => {
    const { container } = render(
      <StageFrame
        arenaLabel="Comedy Arena"
        title="Roast My Calendar"
        subtitle="35-word limit per masked model"
        currentRound={2}
        totalRounds={3}
        headerActions={<Button size="sm">Switch View</Button>}
        footer={<div>Judge Dock Ready</div>}
      >
        <div>Stage Contestants</div>
      </StageFrame>
    );

    expect(screen.getByText("Comedy Arena")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Roast My Calendar" })
    ).toBeInTheDocument();
    expect(
      screen.getByText("35-word limit per masked model")
    ).toBeInTheDocument();
    expect(screen.getByText("Round 2 of 3")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Switch View" })
    ).toBeInTheDocument();
    expect(screen.getByText("Stage Contestants")).toBeInTheDocument();
    expect(screen.getByText("Judge Dock Ready")).toBeInTheDocument();

    const backdrop = screen.getByTestId("stage-frame-backdrop");
    expect(backdrop).toHaveAttribute("aria-hidden", "true");
    expect(
      backdrop.querySelector('[data-backdrop-layer="arena"]')
    ).not.toBeNull();
    expect(
      backdrop.querySelector('[data-backdrop-layer="neon"]')
    ).not.toBeNull();
    expect(
      backdrop.querySelector('[data-backdrop-layer="paper"]')
    ).not.toBeNull();
    expect(container.querySelector("[title]")).toBeNull();
  });

  it("should support single round numbers and custom roundLabel overrides", () => {
    const { rerender } = render(
      <StageFrame title="Sudden Death" currentRound={4}>
        <div>Body</div>
      </StageFrame>
    );

    expect(screen.getByText("Round 4")).toBeInTheDocument();

    rerender(
      <StageFrame title="Sudden Death" roundLabel="Finale Round">
        <div>Body</div>
      </StageFrame>
    );

    expect(screen.getByText("Finale Round")).toBeInTheDocument();
  });
});
