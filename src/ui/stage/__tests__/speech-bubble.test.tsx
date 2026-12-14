import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { SpeechBubble } from "@/ui";

describe("SpeechBubble", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("should render quote, speaker metadata, winner crown badge, and word count", () => {
    const quote =
      "Your backlog has a backlog and both filed a restraining order.";
    const { container } = render(
      <SpeechBubble
        content={quote}
        speakerName="Velvet Fox"
        roundLabel="Round 2"
        isWinner
        showWordCount
      />
    );

    expect(screen.getByText(quote)).toBeInTheDocument();
    expect(screen.getByText("Velvet Fox")).toBeInTheDocument();
    expect(screen.getByText("Round 2")).toBeInTheDocument();
    expect(screen.getByText("Round Winner")).toBeInTheDocument();
    expect(screen.getByText("11w")).toBeInTheDocument();
    expect(container.querySelector("[title]")).toBeNull();
  });

  it("should slice visible characters via revealProgress while preserving full sr-only quote", () => {
    const quote = "1234567890";
    const { container, rerender } = render(
      <SpeechBubble content={quote} revealProgress={0.5} />
    );

    expect(screen.getByText(quote)).toHaveClass("sr-only");
    expect(
      container.querySelector('blockquote span[aria-hidden="true"]')
    ).toHaveTextContent("12345");
    expect(screen.getByTestId("speech-bubble-caret")).toBeInTheDocument();

    rerender(<SpeechBubble content={quote} revealProgress={1} />);
    expect(screen.getByText(quote)).not.toHaveClass("sr-only");
    expect(screen.queryByTestId("speech-bubble-caret")).toBeNull();
  });

  it("should progressively reveal characters with animateReveal and respect prefers-reduced-motion", () => {
    vi.useFakeTimers();
    const quote = "Quick wit wins.";

    const { unmount } = render(
      <SpeechBubble content={quote} animateReveal typingIntervalMs={20} />
    );

    expect(screen.getByTestId("speech-bubble-caret")).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(250);
    });

    expect(screen.getByText(quote)).not.toHaveClass("sr-only");
    expect(screen.queryByTestId("speech-bubble-caret")).toBeNull();
    unmount();

    vi.spyOn(window, "matchMedia").mockImplementation((query: string) => ({
      matches: query.includes("prefers-reduced-motion"),
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    render(<SpeechBubble content={quote} revealProgress={0.2} />);
    expect(screen.getByText(quote)).not.toHaveClass("sr-only");
  });
});
