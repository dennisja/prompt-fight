import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { StageThemePicker, StageThemeProvider } from "@/ui";

describe("StageThemePicker", () => {
  it("should switch StageThemeProvider across arena, neon, and paper by click and arrow keys", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();

    const { container } = render(
      <StageThemeProvider initialTheme="arena">
        <StageThemePicker onChange={onChange} />
      </StageThemeProvider>
    );

    const themeWrapper = container.querySelector("[data-stage-theme]");
    const arenaRadio = screen.getByRole("radio", { name: /arena/i });
    const neonRadio = screen.getByRole("radio", { name: /neon club/i });
    const paperRadio = screen.getByRole("radio", { name: /paper stage/i });

    expect(themeWrapper).toHaveAttribute("data-stage-theme", "arena");
    expect(arenaRadio).toHaveAttribute("aria-checked", "true");

    await user.click(neonRadio);
    expect(themeWrapper).toHaveAttribute("data-stage-theme", "neon");
    expect(neonRadio).toHaveAttribute("aria-checked", "true");
    expect(onChange).toHaveBeenLastCalledWith("neon");

    neonRadio.focus();
    await user.keyboard("{ArrowRight}");
    expect(themeWrapper).toHaveAttribute("data-stage-theme", "paper");
    expect(paperRadio).toHaveAttribute("aria-checked", "true");
    expect(paperRadio).toHaveFocus();

    await user.keyboard("{Home}");
    expect(themeWrapper).toHaveAttribute("data-stage-theme", "arena");
    expect(arenaRadio).toHaveFocus();

    await user.keyboard("{End}");
    expect(themeWrapper).toHaveAttribute("data-stage-theme", "paper");
    expect(container.querySelector("[title]")).toBeNull();
  });

  it("should support standalone controlled value and onChange without StageThemeProvider", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();

    render(<StageThemePicker value="paper" onChange={onChange} size="sm" />);

    const paperRadio = screen.getByRole("radio", { name: /paper stage/i });
    expect(paperRadio).toHaveAttribute("aria-checked", "true");

    await user.click(screen.getByRole("radio", { name: /arena/i }));
    expect(onChange).toHaveBeenCalledWith("arena");
  });
});
