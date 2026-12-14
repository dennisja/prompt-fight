export const MASCOT_IDS = [
  "velvet-fox",
  "toaster-knight",
  "neon-pigeon",
  "brass-owl",
  "disco-badger",
  "professor-cactus",
] as const;

export type MascotId = (typeof MASCOT_IDS)[number];

type SvgLayer = {
  d: string;
  fill: string;
  stroke?: string;
  strokeWidth?: number;
};

const BORDER = "var(--pf-border-color)";
const GOLD = "var(--pf-gold)";
const ACCENT = "var(--pf-accent)";

const MASCOT_LAYERS: Record<MascotId, readonly SvgLayer[]> = {
  "velvet-fox": [
    {
      d: "M16 38 L22 10 L40 28 Z M64 38 L58 10 L40 28 Z",
      fill: "#d9480f",
      stroke: BORDER,
      strokeWidth: 3,
    },
    { d: "M22 32 L25 17 L34 27 Z M58 32 L55 17 L46 27 Z", fill: "#ffd8a8" },
    {
      d: "M14 40 C14 24 66 24 66 40 L56 62 L40 68 L24 62 Z",
      fill: "#e8590c",
      stroke: BORDER,
      strokeWidth: 3,
    },
    { d: "M24 50 L40 66 L56 50 L48 46 L40 54 L32 46 Z", fill: "#fff4e6" },
    {
      d: "M17 37 C26 31 35 35 40 39 C45 35 54 31 63 37 C61 46 51 48 40 43 C29 48 19 46 17 37 Z",
      fill: "#2b193d",
      stroke: GOLD,
      strokeWidth: 2,
    },
    {
      d: "M25 39 A4.5 3 0 1 0 34 39 A4.5 3 0 1 0 25 39 M46.5 39 A4.5 3 0 1 0 55.5 39 A4.5 3 0 1 0 46.5 39",
      fill: GOLD,
    },
    {
      d: "M36.5 57 A3.5 3.5 0 1 0 43.5 57 A3.5 3.5 0 1 0 36.5 57",
      fill: "#18130f",
    },
    {
      d: "M31 69 L40 65 V73 Z M49 69 L40 65 V73 Z",
      fill: ACCENT,
      stroke: BORDER,
      strokeWidth: 2,
    },
  ],
  "toaster-knight": [
    {
      d: "M27 14 Q27 10 31 10 H49 Q53 10 53 14 V24 H27 Z",
      fill: "#f59f00",
      stroke: BORDER,
      strokeWidth: 2.5,
    },
    { d: "M31 14 H49 V21 H31 Z", fill: "#ffe066" },
    {
      d: "M24 22 H56 Q64 22 64 30 V60 Q64 68 56 68 H24 Q16 68 16 60 V30 Q16 22 24 22 Z",
      fill: "#ced4da",
      stroke: BORDER,
      strokeWidth: 3,
    },
    { d: "M21 26 H27 V62 H21 Z", fill: "#f1f3f5" },
    {
      d: "M22 34 H58 V46 H22 Z",
      fill: "#18130f",
      stroke: ACCENT,
      strokeWidth: 2,
    },
    { d: "M26 38 H36 V42 H26 Z M44 38 H54 V42 H44 Z", fill: "#22d3ee" },
    { d: "M28 54 H52 V57 H28 Z", fill: "#495057" },
    { d: "M64 38 H71 V48 H64 Z", fill: ACCENT, stroke: BORDER, strokeWidth: 2 },
  ],
  "neon-pigeon": [
    {
      d: "M34 19 Q40 10 46 19",
      fill: "none",
      stroke: "#f472b6",
      strokeWidth: 3.5,
    },
    {
      d: "M18 44 A22 25 0 1 0 62 44 A22 25 0 1 0 18 44",
      fill: "#748ffc",
      stroke: BORDER,
      strokeWidth: 3,
    },
    {
      d: "M22 52 Q40 60 58 52 L56 62 Q40 69 24 62 Z",
      fill: "#22d3ee",
      stroke: BORDER,
      strokeWidth: 2,
    },
    {
      d: "M17 29 H63 V42 H17 Z",
      fill: "#0c0a14",
      stroke: "#f472b6",
      strokeWidth: 2.5,
    },
    {
      d: "M21 33 H59 M21 38 H59",
      fill: "none",
      stroke: "#22d3ee",
      strokeWidth: 2,
    },
    { d: "M35 45 H45 L40 55 Z", fill: GOLD, stroke: BORDER, strokeWidth: 2.5 },
  ],
  "brass-owl": [
    {
      d: "M18 28 L14 12 L30 22 Z M62 28 L66 12 L50 22 Z",
      fill: "#8d5524",
      stroke: BORDER,
      strokeWidth: 2.5,
    },
    {
      d: "M16 44 A24 24 0 1 0 64 44 A24 24 0 1 0 16 44",
      fill: "#b07d4f",
      stroke: BORDER,
      strokeWidth: 3,
    },
    {
      d: "M19 39 A10 10 0 1 0 39 39 A10 10 0 1 0 19 39",
      fill: "#fff3bf",
      stroke: GOLD,
      strokeWidth: 3.5,
    },
    {
      d: "M40 39 A11 11 0 1 0 62 39 A11 11 0 1 0 40 39",
      fill: "#212529",
      stroke: GOLD,
      strokeWidth: 3.5,
    },
    { d: "M25 39 A4 4 0 1 0 33 39 A4 4 0 1 0 25 39", fill: "#18130f" },
    { d: "M46 39 A5 5 0 1 0 56 39 A5 5 0 1 0 46 39", fill: "#22d3ee" },
    {
      d: "M36 48 H44 L40 57 Z",
      fill: "#f59f00",
      stroke: BORDER,
      strokeWidth: 2,
    },
    { d: "M51 50 V66", fill: "none", stroke: GOLD, strokeWidth: 2 },
  ],
  "disco-badger": [
    {
      d: "M13 24 A8 8 0 1 0 29 24 A8 8 0 1 0 13 24 M51 24 A8 8 0 1 0 67 24 A8 8 0 1 0 51 24",
      fill: "#343a40",
      stroke: BORDER,
      strokeWidth: 2.5,
    },
    {
      d: "M16 45 A24 23 0 1 0 64 45 A24 23 0 1 0 16 45",
      fill: "#f8f9fa",
      stroke: BORDER,
      strokeWidth: 3,
    },
    {
      d: "M25 24 L32 65 L22 61 L19 32 Z M55 24 L48 65 L58 61 L61 32 Z",
      fill: "#212529",
    },
    {
      d: "M18 24 H62 V30 H18 Z",
      fill: "#f472b6",
      stroke: BORDER,
      strokeWidth: 2,
    },
    {
      d: "M28 31 L31 37 L37 38 L32 42 L34 48 L28 45 L22 48 L24 42 L19 38 L25 37 Z M52 31 L55 37 L61 38 L56 42 L58 48 L52 45 L46 48 L48 42 L43 38 L49 37 Z",
      fill: GOLD,
      stroke: BORDER,
      strokeWidth: 2,
    },
    { d: "M35 54 A5 3.5 0 1 0 45 54 A5 3.5 0 1 0 35 54", fill: "#18130f" },
  ],
  "professor-cactus": [
    {
      d: "M14 44 C10 44 10 32 15 32 C19 32 19 39 23 39 M66 40 C70 40 70 28 65 28 C61 28 61 36 57 36",
      fill: "none",
      stroke: "#2f9e44",
      strokeWidth: 7,
    },
    {
      d: "M39 22 H41 Q57 22 57 38 V50 Q57 66 41 66 H39 Q23 66 23 50 V38 Q23 22 39 22 Z",
      fill: "#40c057",
      stroke: BORDER,
      strokeWidth: 3,
    },
    {
      d: "M40 9 L18 17 L40 25 L62 17 Z",
      fill: "#212529",
      stroke: BORDER,
      strokeWidth: 2.5,
    },
    { d: "M58 18 V29", fill: "none", stroke: GOLD, strokeWidth: 2.5 },
    {
      d: "M24 34 H38 V43 H24 Z M42 34 H56 V43 H42 Z",
      fill: "#fff9db",
      stroke: BORDER,
      strokeWidth: 2.5,
    },
    {
      d: "M38 38 H42 M34 51 Q40 56 46 51",
      fill: "none",
      stroke: "#18130f",
      strokeWidth: 2.5,
    },
    {
      d: "M29 39 A2 2 0 1 0 33 39 A2 2 0 1 0 29 39 M47 39 A2 2 0 1 0 51 39 A2 2 0 1 0 47 39",
      fill: "#18130f",
    },
    {
      d: "M32 64 L40 60 V68 Z M48 64 L40 60 V68 Z",
      fill: ACCENT,
      stroke: BORDER,
      strokeWidth: 2,
    },
  ],
};

type MascotFaceSvgProps = {
  mascotId: MascotId;
};

export default function MascotFaceSvg({ mascotId }: MascotFaceSvgProps) {
  return (
    <g data-mascot-art={mascotId}>
      {MASCOT_LAYERS[mascotId].map((layer, index) => (
        <path
          key={index}
          d={layer.d}
          fill={layer.fill}
          stroke={layer.stroke}
          strokeWidth={layer.strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </g>
  );
}
