import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import HomePage from "@/app/page";

describe("HomePage", () => {
  it("should render the PromptFight heading and remain keyboard navigable", async () => {
    const user = userEvent.setup();
    render(<HomePage />);

    await user.tab();

    expect(
      screen.getByRole("heading", { level: 1, name: "PromptFight" })
    ).toBeInTheDocument();
    expect(screen.getByRole("main")).toHaveTextContent(
      /Three masked frontier models step up to the mic/i
    );
  });
});
