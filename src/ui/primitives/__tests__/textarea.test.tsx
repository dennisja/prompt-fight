import { createRef } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { Textarea, type TextareaProps } from "@/ui";

describe("Textarea", () => {
  it("should associate label, update live maxWords counter on typing, and flag over-limit prompts", async () => {
    const textareaRef = createRef<HTMLTextAreaElement>();
    const user = userEvent.setup();

    render(
      <Textarea
        ref={textareaRef}
        label="Self-Roast Prompt"
        helperText="Describe yourself in first person."
        maxWords={4}
        required
      />
    );

    const textarea = screen.getByLabelText(/Self-Roast Prompt/);
    expect(textareaRef.current).toBe(textarea);
    expect(textarea).toHaveAttribute("rows", "4");
    expect(textarea).toBeRequired();
    expect(textarea).not.toHaveAttribute("title");
    expect(textarea.className).toContain("bg-[var(--pf-surface)]");
    expect(screen.getByText("0/4 words")).toBeInTheDocument();

    await user.type(textarea, "I collect vintage keyboards obsessively");
    const counter = screen.getByText("5/4 words");
    expect(counter).toHaveAttribute("data-over-limit", "true");
    expect(counter.className).toContain("text-[var(--pf-danger)]");
  });

  it("should link helperText, custom counterText, and inline errorMessage via aria-describedby and aria-invalid", () => {
    // @ts-expect-error native HTML title attribute is omitted in favor of Tooltip
    const disallowedTitleProp: TextareaProps = { title: "Native tooltip" };
    expect(disallowedTitleProp).toBeDefined();

    const { rerender } = render(
      <Textarea
        label="Opening Argument"
        helperText="35 words max."
        counterText="12 words left"
        aria-describedby="external-hint"
        errorMessage="Please remove @handles from your prompt."
      />
    );

    const textarea = screen.getByLabelText("Opening Argument");
    const helper = screen.getByText("35 words max.");
    const counter = screen.getByText("12 words left");
    const error = screen.getByRole("alert");

    expect(error).toHaveTextContent("Please remove @handles from your prompt.");
    expect(textarea).toHaveAttribute("aria-invalid", "true");
    expect(textarea).toHaveAttribute("data-invalid", "true");
    expect(textarea.getAttribute("aria-describedby")).toBe(
      `external-hint ${helper.id} ${counter.id} ${error.id}`
    );

    rerender(
      <Textarea
        key="controlled"
        label="Opening Argument"
        showCharCount
        maxLength={50}
        value="Short quip"
        onChange={() => {}}
      />
    );

    const controlledTextarea = screen.getByLabelText("Opening Argument");
    expect(controlledTextarea).not.toHaveAttribute("aria-invalid");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByText("10/50")).toBeInTheDocument();
  });
});
