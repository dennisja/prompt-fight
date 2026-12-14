import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  isMascotId,
  MASCOT_IDS,
  MASCOTS,
  MascotAvatar,
  StagePropSvg,
} from "@/ui";

describe("MascotAvatar & StagePropSvg", () => {
  it("should render all 6 masked mascot personas with accessible labels and no title attributes", () => {
    const { container } = render(
      <div>
        {MASCOT_IDS.map((id) => (
          <MascotAvatar key={id} mascotId={id} size="lg" />
        ))}
      </div>
    );

    expect(MASCOT_IDS).toHaveLength(6);
    for (const id of MASCOT_IDS) {
      const avatar = screen.getByRole("img", { name: MASCOTS[id].name });
      expect(avatar).toHaveAttribute("data-mascot-id", id);
      expect(avatar).toHaveAttribute("data-size", "lg");
      expect(avatar.querySelector(`[data-mascot-art="${id}"]`)).not.toBeNull();
    }
    expect(container.querySelector("[title]")).toBeNull();
    expect(container.querySelector("title")).toBeNull();
  });

  it("should hide decorativeMascotAvatar from assistive tech and validate mascot IDs", () => {
    const { container } = render(
      <MascotAvatar mascotId="velvet-fox" isDecorative />
    );

    const svg = container.querySelector("svg");
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(svg).not.toHaveAttribute("role");
    expect(isMascotId("velvet-fox")).toBe(true);
    expect(isMascotId("unknown-robot")).toBe(false);
    expect(isMascotId(42)).toBe(false);
  });

  it("should render single-skeleton stage prop layers driven by [data-stage-theme] or explicit theme override", () => {
    const { container, rerender } = render(<StagePropSvg />);

    const arenaGroup = container.querySelector('[data-prop-variant="arena"]');
    const neonGroup = container.querySelector('[data-prop-variant="neon"]');
    const paperGroup = container.querySelector('[data-prop-variant="paper"]');

    expect(arenaGroup?.getAttribute("class")).toContain(
      "[[data-stage-theme=neon]_&]:hidden"
    );
    expect(neonGroup?.getAttribute("class")).toContain(
      "[[data-stage-theme=neon]_&]:block"
    );
    expect(paperGroup?.getAttribute("class")).toContain(
      "[[data-stage-theme=paper]_&]:block"
    );

    rerender(
      <StagePropSvg
        theme="neon"
        isDecorative={false}
        label="Neon Club Stand Mic"
      />
    );

    expect(
      screen.getByRole("img", { name: "Neon Club Stand Mic" })
    ).toHaveAttribute("data-forced-theme", "neon");
    expect(
      container
        .querySelector('[data-prop-variant="neon"]')
        ?.getAttribute("class")
    ).toBe("block");
    expect(
      container
        .querySelector('[data-prop-variant="arena"]')
        ?.getAttribute("class")
    ).toBe("hidden");
  });
});
