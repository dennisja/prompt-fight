import { ImageResponse } from "next/og";

import {
  getPublicReplayByShareSlug,
  type SerializedMatch,
} from "@/lib/matches";

import { buildReplayOgCardData } from "./og-theme";

export const alt = "PromptFight Replay Social Card";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const TEXT = {
  brand: "PROMPTFIGHT",
  maskedSubtitle: "Masked AI Comedy & Rhetoric Arena",
  fallbackHeadline: "Guess Which Frontier Model Is Behind Each Mask",
  fallbackSnippet:
    "Watch 3 masked AI mascots trade escalating punchlines, overrule the judge, and play the unmasking finale.",
  winningLineLabel: "WINNING PUNCHLINE",
  lineupLabel: "MASKED LINEUP",
  footerCta: "Can you guess the models?",
} as const;

type OpenGraphImageProps = {
  params: Promise<{ shareSlug: string }>;
};

async function loadReplayMatch(
  shareSlug: string
): Promise<SerializedMatch | null> {
  try {
    const replay = await getPublicReplayByShareSlug(shareSlug);
    return replay?.match ?? null;
  } catch {
    return null;
  }
}

export default async function OpenGraphImage({ params }: OpenGraphImageProps) {
  const { shareSlug } = await params;
  const match = await loadReplayMatch(shareSlug);

  const { palette, arenaLabel, headline, snippet, mascotNames } =
    buildReplayOgCardData(match, {
      subtitle: TEXT.maskedSubtitle,
      headline: TEXT.fallbackHeadline,
      snippet: TEXT.fallbackSnippet,
    });

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "52px",
        backgroundColor: palette.background,
        color: palette.ink,
        fontFamily: "sans-serif",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            padding: "10px 20px",
            borderRadius: "999px",
            backgroundColor: palette.accent,
            color: palette.accentInk,
            fontSize: "22px",
            fontWeight: 800,
            letterSpacing: "0.08em",
          }}
        >
          {TEXT.brand}
        </div>
        <div
          style={{
            display: "flex",
            padding: "10px 20px",
            borderRadius: "999px",
            backgroundColor: palette.badgeBg,
            border: `2px solid ${palette.border}`,
            color: palette.muted,
            fontSize: "22px",
            fontWeight: 700,
          }}
        >
          {arenaLabel}
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
        <div
          style={{
            display: "flex",
            fontSize: "52px",
            fontWeight: 900,
            lineHeight: 1.12,
            color: palette.ink,
          }}
        >
          {headline}
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "10px",
            padding: "24px 28px",
            borderRadius: "20px",
            backgroundColor: palette.surface,
            border: `2px solid ${palette.border}`,
          }}
        >
          <div
            style={{
              display: "flex",
              fontSize: "16px",
              fontWeight: 800,
              letterSpacing: "0.1em",
              color: palette.accent,
            }}
          >
            {TEXT.winningLineLabel}
          </div>
          <div
            style={{
              display: "flex",
              fontSize: "26px",
              lineHeight: 1.35,
              color: palette.ink,
            }}
          >
            {`“${snippet}”`}
          </div>
        </div>
      </div>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <div
            style={{
              display: "flex",
              fontSize: "16px",
              fontWeight: 700,
              letterSpacing: "0.08em",
              color: palette.muted,
            }}
          >
            {TEXT.lineupLabel}
          </div>
          {mascotNames.map((name) => (
            <div
              key={name}
              style={{
                display: "flex",
                padding: "8px 16px",
                borderRadius: "12px",
                backgroundColor: palette.badgeBg,
                border: `1.5px solid ${palette.border}`,
                fontSize: "20px",
                fontWeight: 700,
                color: palette.ink,
              }}
            >
              {name}
            </div>
          ))}
        </div>

        <div
          style={{
            display: "flex",
            fontSize: "22px",
            fontWeight: 700,
            color: palette.accent,
          }}
        >
          {TEXT.footerCta}
        </div>
      </div>
    </div>,
    { ...size }
  );
}
