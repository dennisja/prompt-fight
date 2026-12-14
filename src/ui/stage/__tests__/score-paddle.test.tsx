import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ScorePaddle } from "@/ui";

describe("ScorePaddle", () => {
  it("should render face-down suspense state when unrevealed and flip to clamped score when revealed", () => {
    const { container, rerender } = render(
      <ScorePaddle score={8.4} isRevealed={false} judgeLabel="AI Judge" />
    );

    const hiddenPaddle = screen.getByRole("img", {
      name: "Score paddle hidden",
    });
    expect(hiddenPaddle).toHaveAttribute("data-revealed", "false");
    expect(hiddenPaddle).toHaveAttribute("data-mic-drop", "false");
    expect(screen.queryByText("8.4")).toBeNull();

    rerender(<ScorePaddle score={8.4} isRevealed judgeLabel="AI Judge" />);
    const revealedPaddle = screen.getByRole("img", {
      name: "Score 8.4 out of 10",
    });
    expect(revealedPaddle).toHaveAttribute("data-revealed", "true");
    expect(screen.getByText("8.4")).toBeInTheDocument();
    expect(screen.queryByText("MIC DROP!")).toBeNull();
    expect(container.querySelector("[title]")).toBeNull();
  });

  it("should celebrate scores >= 9.5 with the golden MIC DROP! badge and clamp out-of-range scores", () => {
    const { rerender } = render(<ScorePaddle score={9.8} isRevealed />);

    const micDropPaddle = screen.getByRole("img", {
      name: "Score 9.8 out of 10 — MIC DROP!",
    });
    expect(micDropPaddle).toHaveAttribute("data-mic-drop", "true");
    expect(screen.getByText("MIC DROP!")).toBeInTheDocument();

    rerender(<ScorePaddle score={14} isRevealed />);
    expect(screen.getByText("10.0")).toBeInTheDocument();

    rerender(<ScorePaddle score={-3} isRevealed />);
    expect(screen.getByText("0.0")).toBeInTheDocument();
  });
});
