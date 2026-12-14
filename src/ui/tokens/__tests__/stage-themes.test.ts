import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import {
  DEFAULT_STAGE_THEME,
  getDefaultStageThemeForArena,
  isStageThemeId,
  STAGE_THEME_IDS,
  STAGE_THEME_LIST,
  STAGE_THEMES,
  type StageThemeId,
} from "@/ui/tokens/stage-themes";

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const cssPath = path.resolve(currentDir, "../stage-themes.css");

function parseThemeTokensFromCss(
  cssSource: string,
  themeId: StageThemeId
): Record<string, string> {
  const selectorPattern =
    themeId === "arena"
      ? /:root,\s*\[data-stage-theme="arena"\]\s*\{([\s\S]*?)\}/
      : new RegExp(`\\[data-stage-theme="${themeId}"\\]\\s*\\{([\\s\\S]*?)\\}`);

  const match = cssSource.match(selectorPattern);
  if (!match) {
    throw new Error(`Missing CSS block for stage theme "${themeId}"`);
  }

  const tokens: Record<string, string> = {};
  const declarationRegex = /(--pf-[a-z0-9-]+)\s*:\s*([^;]+);/g;
  let declarationMatch = declarationRegex.exec(match[1]);

  while (declarationMatch) {
    tokens[declarationMatch[1]] = declarationMatch[2].trim();
    declarationMatch = declarationRegex.exec(match[1]);
  }

  return tokens;
}

function hexToRelativeLuminance(hexColor: string): number {
  const normalized = hexColor.replace("#", "").trim();
  const red = Number.parseInt(normalized.slice(0, 2), 16) / 255;
  const green = Number.parseInt(normalized.slice(2, 4), 16) / 255;
  const blue = Number.parseInt(normalized.slice(4, 6), 16) / 255;

  const linearize = (channel: number): number =>
    channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;

  return (
    0.2126 * linearize(red) +
    0.7152 * linearize(green) +
    0.0722 * linearize(blue)
  );
}

function computeContrastRatio(firstHex: string, secondHex: string): number {
  const firstLuminance = hexToRelativeLuminance(firstHex);
  const secondLuminance = hexToRelativeLuminance(secondHex);
  const lighter = Math.max(firstLuminance, secondLuminance);
  const darker = Math.min(firstLuminance, secondLuminance);

  return (lighter + 0.05) / (darker + 0.05);
}

describe("stage-themes metadata and helpers", () => {
  it("should expose complete metadata for arena, neon, and paper themes", () => {
    expect(STAGE_THEME_IDS).toEqual(["arena", "neon", "paper"]);
    expect(DEFAULT_STAGE_THEME).toBe("arena");
    expect(STAGE_THEME_LIST).toHaveLength(3);

    expect(STAGE_THEMES.arena).toMatchObject({
      id: "arena",
      emoji: "🏆",
      iconName: "Trophy",
      defaultArena: "sports",
    });
    expect(STAGE_THEMES.neon).toMatchObject({
      id: "neon",
      emoji: "🎙️",
      iconName: "Mic",
      defaultArena: "comedy",
    });
    expect(STAGE_THEMES.paper).toMatchObject({
      id: "paper",
      emoji: "✂️",
      iconName: "Scissors",
      defaultArena: "academia",
    });
  });

  it("should validate StageThemeId values strictly with isStageThemeId", () => {
    expect(isStageThemeId("arena")).toBe(true);
    expect(isStageThemeId("neon")).toBe(true);
    expect(isStageThemeId("paper")).toBe(true);

    expect(isStageThemeId("retro")).toBe(false);
    expect(isStageThemeId("")).toBe(false);
    expect(isStageThemeId(null)).toBe(false);
    expect(isStageThemeId(42)).toBe(false);
  });

  it("should resolve default stage themes for arena domains and fall back to arena", () => {
    expect(getDefaultStageThemeForArena("comedy")).toBe("neon");
    expect(getDefaultStageThemeForArena("  SPORTS ")).toBe("arena");
    expect(getDefaultStageThemeForArena("Academia")).toBe("paper");
    expect(getDefaultStageThemeForArena("unknown-pack")).toBe("arena");
  });

  it("should define all semantic CSS tokens and satisfy WCAG AA (>= 4.5:1) contrast across every theme", () => {
    const cssSource = fs.readFileSync(cssPath, "utf8");
    const requiredTokens = [
      "--pf-canvas",
      "--pf-surface",
      "--pf-surface-raised",
      "--pf-ink",
      "--pf-muted",
      "--pf-accent",
      "--pf-accent-ink",
      "--pf-accent-2",
      "--pf-gold",
      "--pf-success",
      "--pf-warning",
      "--pf-danger",
      "--pf-border-color",
      "--pf-border-width",
      "--pf-border-style",
      "--pf-radius",
      "--pf-shadow",
      "--pf-shadow-hover",
      "--pf-card-tilt",
      "--pf-font-display",
    ];

    for (const themeId of STAGE_THEME_IDS) {
      const tokens = parseThemeTokensFromCss(cssSource, themeId);

      for (const tokenName of requiredTokens) {
        expect(
          tokens[tokenName],
          `${themeId} missing ${tokenName}`
        ).toBeTruthy();
      }

      const contrastPairs: Array<[string, string]> = [
        ["--pf-ink", "--pf-canvas"],
        ["--pf-ink", "--pf-surface"],
        ["--pf-ink", "--pf-surface-raised"],
        ["--pf-muted", "--pf-canvas"],
        ["--pf-muted", "--pf-surface"],
        ["--pf-muted", "--pf-surface-raised"],
        ["--pf-accent-ink", "--pf-accent"],
        ["--pf-gold-ink", "--pf-gold"],
        ["--pf-success-ink", "--pf-success"],
        ["--pf-warning-ink", "--pf-warning"],
        ["--pf-danger-ink", "--pf-danger"],
      ];

      for (const [foregroundKey, backgroundKey] of contrastPairs) {
        const ratio = computeContrastRatio(
          tokens[foregroundKey],
          tokens[backgroundKey]
        );
        expect(
          ratio,
          `${themeId}: ${foregroundKey} on ${backgroundKey} had contrast ${ratio.toFixed(2)}:1`
        ).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});
