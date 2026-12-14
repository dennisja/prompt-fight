import { createRef } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { Sparkles, Trophy } from "@/ui/icons";
import Button, {
  type ButtonProps,
  type ButtonSize,
  type ButtonVariant,
} from "@/ui/primitives/button";

describe("Button", () => {
  it("should trigger onClick, default to type='button', and forward refs", async () => {
    const onClick = vi.fn();
    const buttonRef = createRef<HTMLButtonElement>();
    const user = userEvent.setup();

    render(
      <Button ref={buttonRef} onClick={onClick}>
        Start Fight
      </Button>
    );

    const button = screen.getByRole("button", { name: "Start Fight" });
    expect(button).toHaveAttribute("type", "button");
    expect(button).toHaveAttribute("data-variant", "primary");
    expect(button).toHaveAttribute("data-size", "md");
    expect(buttonRef.current).toBe(button);

    await user.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("should apply Stage Theme CSS tokens across all variants and sizes", () => {
    const variants: ButtonVariant[] = [
      "primary",
      "secondary",
      "ghost",
      "danger",
      "stamp",
    ];
    const sizes: ButtonSize[] = ["sm", "md", "lg"];

    const { rerender } = render(<Button>Theme Action</Button>);
    const button = screen.getByRole("button", { name: "Theme Action" });

    for (const variant of variants) {
      rerender(<Button variant={variant}>Theme Action</Button>);
      expect(button).toHaveAttribute("data-variant", variant);
      expect(button.className).toContain("rounded-[var(--pf-radius)]");
      expect(button.className).toContain("outline-[var(--pf-accent)]");
    }

    expect(button.className).toContain("bg-[var(--pf-gold)]");

    for (const size of sizes) {
      rerender(<Button size={size}>Theme Action</Button>);
      expect(button).toHaveAttribute("data-size", size);
    }
  });

  it("should disable interactions and display Loader2 spinner when isLoading or disabled", async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();

    const { rerender } = render(
      <Button
        isLoading
        loadingText="Summoning Judge..."
        leftIcon={<Trophy data-testid="left-icon" />}
        rightIcon={<Sparkles data-testid="right-icon" />}
        onClick={onClick}
      >
        Start Fight
      </Button>
    );

    const loadingButton = screen.getByRole("button", {
      name: "Summoning Judge...",
    });
    expect(loadingButton).toBeDisabled();
    expect(loadingButton).toHaveAttribute("aria-busy", "true");
    expect(screen.getByTestId("button-loading-spinner")).toBeInTheDocument();
    expect(screen.queryByTestId("left-icon")).not.toBeInTheDocument();
    expect(screen.queryByTestId("right-icon")).not.toBeInTheDocument();

    await user.click(loadingButton);
    expect(onClick).not.toHaveBeenCalled();

    rerender(
      <Button disabled onClick={onClick}>
        Locked Arena
      </Button>
    );
    const disabledButton = screen.getByRole("button", { name: "Locked Arena" });
    expect(disabledButton).toBeDisabled();
    expect(disabledButton).not.toHaveAttribute("aria-busy");

    await user.click(disabledButton);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("should render accessible icon-only buttons and enforce required aria-label", () => {
    // @ts-expect-error iconOnly buttons must provide an explicit aria-label prop
    const invalidProps: ButtonProps = { iconOnly: true, children: "X" };

    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      expect(() =>
        render(
          <Button {...({ iconOnly: true, "aria-label": "   " } as ButtonProps)}>
            <Sparkles />
          </Button>
        )
      ).toThrow(/aria-label/);
    } finally {
      errorSpy.mockRestore();
    }
    expect(invalidProps.iconOnly).toBe(true);

    const { rerender } = render(
      <Button iconOnly aria-label="Switch stage theme" size="sm">
        <Sparkles data-testid="sparkle-icon" />
      </Button>
    );

    const iconButton = screen.getByRole("button", {
      name: "Switch stage theme",
    });
    expect(iconButton).toHaveAttribute("data-icon-only", "true");
    expect(screen.getByTestId("sparkle-icon")).toBeInTheDocument();

    rerender(
      <Button iconOnly isLoading aria-label="Switch stage theme" size="sm">
        <Sparkles data-testid="sparkle-icon" />
      </Button>
    );
    expect(iconButton).toBeDisabled();
    expect(screen.getByTestId("button-loading-spinner")).toBeInTheDocument();
    expect(screen.queryByTestId("sparkle-icon")).not.toBeInTheDocument();
  });
});
