import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import HomePage from "@/app/page";

describe("HomePage", () => {
  it("should render the Arena Hub hero, mode CTAs, and all 3 Arena Packs", async () => {
    const user = userEvent.setup();
    render(<HomePage />);

    await user.tab();

    expect(
      screen.getByRole("heading", { level: 1, name: "PromptFight" })
    ).toBeInTheDocument();
    expect(screen.getByRole("main")).toHaveTextContent(
      /Mode 1 — Watch AIs Brawl/i
    );
    expect(screen.getByRole("main")).toHaveTextContent(
      /Mode 2 — Be the Judge & Earn Free Fights/i
    );

    expect(screen.getByRole("link", { name: "Start a Fight" })).toHaveAttribute(
      "href",
      "/play/new"
    );
    expect(
      screen.getByRole("link", { name: "Be the Judge & Earn Free Fights" })
    ).toHaveAttribute("href", "/play/new?mode=human_judge");

    expect(
      screen.getByRole("heading", { level: 3, name: "Comedy Arena" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 3, name: "Sports Arena" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 3, name: "Academia Arena" })
    ).toBeInTheDocument();

    expect(
      screen.getByRole("link", { name: "Enter Comedy Arena" })
    ).toHaveAttribute("href", "/play/new?arena=comedy");
    expect(
      screen.getByRole("link", { name: "Enter Sports Arena" })
    ).toHaveAttribute("href", "/play/new?arena=sports");
    expect(
      screen.getByRole("link", { name: "Enter Academia Arena" })
    ).toHaveAttribute("href", "/play/new?arena=academia");
  });
});
