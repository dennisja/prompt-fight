import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import FightBuilderForm from "@/features/lobby/fight-builder-form";
import {
  clearFightBuilderDraft,
  loadFightBuilderDraft,
} from "@/features/lobby/fight-builder/draft-storage";
import { listFormatsForArena } from "@/lib/arenas";

const mockPush = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
  }),
}));

describe("FightBuilderForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    clearFightBuilderDraft();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("should auto-match stage theme per arena, allow manual override, and reset on arena switch", async () => {
    const user = userEvent.setup();
    const { container } = render(<FightBuilderForm initialArenaId="comedy" />);

    const themeWrapper = container.querySelector("[data-stage-theme]");
    expect(themeWrapper).toHaveAttribute("data-stage-theme", "neon");

    // Override theme live via StageThemePicker.
    await user.click(screen.getByRole("radio", { name: /Paper Stage/i }));
    expect(themeWrapper).toHaveAttribute("data-stage-theme", "paper");

    // Switching to Sports resets to its default theme ("arena").
    await user.click(screen.getByRole("button", { name: "Sports" }));
    expect(themeWrapper).toHaveAttribute("data-stage-theme", "arena");
    expect(
      screen.getByRole("button", { name: "Barbershop Hot-Take Duel" })
    ).toBeInTheDocument();

    // Switching to Academia snaps to "paper".
    await user.click(screen.getByRole("button", { name: "Academia" }));
    expect(themeWrapper).toHaveAttribute("data-stage-theme", "paper");
    expect(
      screen.getByRole("button", { name: "Reviewer #2 Abstract Roast" })
    ).toBeInTheDocument();
  });

  it("should validate self-roast guardrail inline and fill prompt from sample topic pills", async () => {
    const user = userEvent.setup();
    render(
      <FightBuilderForm initialArenaId="comedy" initialFormatId="roast-me" />
    );

    const textarea = screen.getByLabelText(/Stage Prompt/i);
    await user.type(textarea, "Roast my coworker Alex for stealing lunches");
    await user.click(
      screen.getByRole("button", { name: /Start AI Show \(1 Credit\)/i })
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      /strictly for first-person self-roasts/i
    );

    const firstSample = listFormatsForArena("comedy")[0]?.sampleTopics[0] ?? "";
    await user.click(screen.getByRole("button", { name: firstSample }));

    expect(textarea).toHaveValue(firstSample);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("should submit POST /api/matches and redirect to the created match page on 201", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(
      new Response(JSON.stringify({ match: { id: "match_123" } }), {
        status: 201,
        headers: { "Content-Type": "application/json" },
      })
    );
    vi.stubGlobal("fetch", fetchMock);

    const user = userEvent.setup();
    render(<FightBuilderForm initialArenaId="sports" />);

    const firstSample = listFormatsForArena("sports")[0]?.sampleTopics[0] ?? "";
    await user.click(screen.getByRole("button", { name: firstSample }));
    await user.click(
      screen.getByRole("button", { name: /Start AI Show \(1 Credit\)/i })
    );

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith("/matches/match_123");
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/matches",
      expect.objectContaining({
        method: "POST",
      })
    );
    const body = JSON.parse(
      String((fetchMock.mock.calls[0]?.[1] as RequestInit).body)
    );
    expect(body).toMatchObject({
      mode: "autonomous",
      arenaId: "sports",
      formatId: "hot-take-duel",
      stageTheme: "arena",
      judgePersonaId: "overcaffeinated-pundit",
      topic: firstSample,
    });
  });

  it("should save the draft on 401, redirect to sign-in with resume=1, restore all fields on return, and clear on 201", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ error: "Authentication required." }), {
          status: 401,
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ match: { id: "match_resumed" } }), {
          status: 201,
          headers: { "Content-Type": "application/json" },
        })
      );
    vi.stubGlobal("fetch", fetchMock);

    const user = userEvent.setup();
    const { unmount } = render(<FightBuilderForm initialArenaId="comedy" />);

    await user.click(screen.getByRole("button", { name: "Academia" }));
    await user.click(screen.getByRole("radio", { name: /Neon Club/i }));
    await user.click(
      screen.getByRole("tab", { name: /Mode 2 — You Are The Judge/i })
    );
    await user.click(screen.getByRole("button", { name: "Vex the Heckler" }));

    const firstSample =
      listFormatsForArena("academia")[0]?.sampleTopics[0] ?? "";
    await user.click(screen.getByRole("button", { name: firstSample }));
    await user.click(
      screen.getByRole("button", {
        name: /Start & Take the Judge's Chair \(Free\)/i,
      })
    );

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith(
        "/sign-in?next=%2Fplay%2Fnew%3Fresume%3D1"
      );
    });

    expect(loadFightBuilderDraft()).toEqual({
      arenaId: "academia",
      formatId: "reviewer-two-roast",
      mode: "human_judge",
      judgePersonaId: "ruthless-heckler",
      stageTheme: "neon",
      topic: firstSample,
    });

    // Simulate returning from /sign-in to /play/new?resume=1.
    unmount();
    const { container } = render(
      <FightBuilderForm initialArenaId="comedy" allowDraftRestore />
    );

    expect(container.querySelector("[data-stage-theme]")).toHaveAttribute(
      "data-stage-theme",
      "neon"
    );
    expect(screen.getByLabelText(/Stage Prompt/i)).toHaveValue(firstSample);
    expect(
      screen.getByRole("button", {
        name: /Start & Take the Judge's Chair \(Free\)/i,
      })
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", {
        name: /Start & Take the Judge's Chair \(Free\)/i,
      })
    );

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith("/matches/match_resumed");
    });
    expect(loadFightBuilderDraft()).toBeNull();
  });

  it("should open OutOfCreditsDialog on 402 with both CTAs and switch to Mode 2", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            error: "You have 0 Fight Credits left.",
          }),
          { status: 402 }
        )
      )
    );

    const user = userEvent.setup();
    render(<FightBuilderForm initialArenaId="comedy" />);

    const firstSample = listFormatsForArena("comedy")[0]?.sampleTopics[0] ?? "";
    await user.click(screen.getByRole("button", { name: firstSample }));
    await user.click(
      screen.getByRole("button", { name: /Start AI Show \(1 Credit\)/i })
    );

    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveTextContent(/0 Fight Credits left/i);
    expect(
      screen.getByRole("button", { name: "Buy 50 Fights ($5)" })
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", {
        name: "Judge 3 Rounds to Earn 1 Free Fight",
      })
    );

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: /Start & Take the Judge's Chair \(Free\)/i,
      })
    ).toBeInTheDocument();
  });
});
