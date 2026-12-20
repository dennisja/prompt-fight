import { createRef } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { Input, Search, type InputProps } from "@/ui";

describe("Input", () => {
  it("should bind label via htmlFor, render addons, forward refs, and apply Stage Theme tokens", async () => {
    const inputRef = createRef<HTMLInputElement>();
    const onChange = vi.fn();
    const user = userEvent.setup();

    render(
      <Input
        ref={inputRef}
        label="Stage Alias"
        placeholder="Velvet Fox"
        required
        leftAddon={<Search data-testid="search-addon" />}
        rightAddon={<span data-testid="right-addon">VIP</span>}
        onChange={onChange}
      />
    );

    const input = screen.getByLabelText(/Stage Alias/);
    expect(inputRef.current).toBe(input);
    expect(input).toBeRequired();
    expect(input).not.toHaveAttribute("title");
    expect(screen.getByTestId("search-addon")).toBeInTheDocument();
    expect(screen.getByTestId("right-addon")).toBeInTheDocument();
    expect(input.parentElement?.className).toContain(
      "rounded-[var(--pf-radius)]"
    );
    expect(input.parentElement?.className).toContain("bg-[var(--pf-surface)]");

    await user.type(input, "Brass Owl");
    expect(input).toHaveValue("Brass Owl");
    expect(onChange).toHaveBeenCalled();
  });

  it("should wire helperText, live word/character counters, and errorMessage through aria-describedby", async () => {
    // @ts-expect-error native HTML title attribute is omitted in favor of Tooltip
    const disallowedTitleProp: InputProps = { title: "Native tooltip" };
    expect(disallowedTitleProp).toBeDefined();

    const user = userEvent.setup();
    const { rerender } = render(
      <Input
        label="Quick Topic"
        helperText="Keep it punchy for the crowd."
        maxWords={3}
      />
    );

    const input = screen.getByLabelText("Quick Topic");
    const helper = screen.getByText("Keep it punchy for the crowd.");
    const counter = screen.getByText("0/3 words");

    expect(input).not.toHaveAttribute("aria-invalid");
    expect(input.getAttribute("aria-describedby")).toBe(
      `${helper.id} ${counter.id}`
    );

    await user.type(input, "one two three four");
    const overLimitCounter = screen.getByText("4/3 words");
    expect(overLimitCounter).toHaveAttribute("data-over-limit", "true");

    rerender(
      <Input
        key="controlled"
        label="Quick Topic"
        helperText="Keep it punchy for the crowd."
        showCharCount
        maxLength={20}
        value="Roast battle"
        onChange={() => {}}
        errorMessage="Topic cannot target third parties."
      />
    );

    const controlledInput = screen.getByLabelText("Quick Topic");
    const controlledHelper = screen.getByText("Keep it punchy for the crowd.");
    const alert = screen.getByRole("alert");
    const charCounter = screen.getByText("12/20");
    expect(alert).toHaveTextContent("Topic cannot target third parties.");
    expect(controlledInput).toHaveAttribute("aria-invalid", "true");
    expect(controlledInput.getAttribute("aria-describedby")).toBe(
      `${controlledHelper.id} ${charCounter.id} ${alert.id}`
    );
  });
});
