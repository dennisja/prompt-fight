import { CREDIT_REASONS } from "@/lib/credits/types";
import { Badge, Card, type BadgeVariant } from "@/ui";
import { Coins } from "@/ui/icons";

const TEXT = {
  heading: "Credit Activity",
  emptyTitle: "No credit activity yet",
  emptyDescription:
    "Start a Mode 1 AI show, judge Mode 2 rounds to earn free fights, or pick up a credit pack to see your ledger here.",
  balanceAfterLabel: (balance: number) => `Balance: ${balance}`,
  unknownTimestamp: "—",
  reasons: {
    [CREDIT_REASONS.signup]: "Signup Bonus",
    [CREDIT_REASONS.matchStart]: "AI Fight Started",
    [CREDIT_REASONS.mode2RoundJudged]: "Mode 2 Round Judged",
    [CREDIT_REASONS.mode2EarnBack]: "Mode 2 Earn-Back",
    [CREDIT_REASONS.detectiveBonus]: "Model Detective Bonus",
    [CREDIT_REASONS.purchase]: "Credit Pack Purchase",
    fallback: "Credit Adjustment",
  },
} as const;

const REASON_LABELS: Record<string, string> = {
  [CREDIT_REASONS.signup]: TEXT.reasons[CREDIT_REASONS.signup],
  [CREDIT_REASONS.matchStart]: TEXT.reasons[CREDIT_REASONS.matchStart],
  [CREDIT_REASONS.mode2RoundJudged]:
    TEXT.reasons[CREDIT_REASONS.mode2RoundJudged],
  [CREDIT_REASONS.mode2EarnBack]: TEXT.reasons[CREDIT_REASONS.mode2EarnBack],
  [CREDIT_REASONS.detectiveBonus]: TEXT.reasons[CREDIT_REASONS.detectiveBonus],
  [CREDIT_REASONS.purchase]: TEXT.reasons[CREDIT_REASONS.purchase],
};

export type LedgerHistoryEntry = {
  id: string;
  delta: number;
  balanceAfter: number;
  reason: string;
  createdAt: Date | string;
};

function getReasonLabel(reason: string): string {
  return REASON_LABELS[reason] ?? TEXT.reasons.fallback;
}

function formatDelta(delta: number): string {
  if (delta > 0) {
    return `+${delta}`;
  }
  return String(delta);
}

function getDeltaVariant(delta: number): BadgeVariant {
  if (delta > 0) {
    return "success";
  }
  if (delta < 0) {
    return "danger";
  }
  return "neutral";
}

function padTwo(value: number): string {
  return String(value).padStart(2, "0");
}

// Format explicitly in UTC so SSR and client hydration produce identical strings across timezones.
function formatUtcTimestamp(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) {
    return TEXT.unknownTimestamp;
  }

  const year = date.getUTCFullYear();
  const month = padTwo(date.getUTCMonth() + 1);
  const day = padTwo(date.getUTCDate());
  const hours = padTwo(date.getUTCHours());
  const minutes = padTwo(date.getUTCMinutes());
  return `${year}-${month}-${day} ${hours}:${minutes} UTC`;
}

export type LedgerHistoryListProps = {
  entries: readonly LedgerHistoryEntry[];
};

export default function LedgerHistoryList({ entries }: LedgerHistoryListProps) {
  if (entries.length === 0) {
    return (
      <Card
        variant="subtle"
        padding="lg"
        className="flex flex-col items-center gap-2 text-center"
      >
        <Coins className="h-6 w-6 text-[var(--pf-muted)]" aria-hidden="true" />
        <h3 className="font-[family-name:var(--pf-font-display)] text-base font-bold text-[var(--pf-ink)]">
          {TEXT.emptyTitle}
        </h3>
        <p className="max-w-md text-sm leading-relaxed text-[var(--pf-muted)]">
          {TEXT.emptyDescription}
        </p>
      </Card>
    );
  }

  return (
    <Card variant="elevated" padding="none" className="overflow-hidden">
      <ul
        aria-label={TEXT.heading}
        className="divide-y divide-[color:var(--pf-border-color)]"
      >
        {entries.map((entry) => (
          <li
            key={entry.id}
            className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-5"
          >
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-bold text-[var(--pf-ink)]">
                {getReasonLabel(entry.reason)}
              </span>
              <time
                dateTime={
                  typeof entry.createdAt === "string"
                    ? entry.createdAt
                    : entry.createdAt.toISOString()
                }
                className="font-mono text-xs text-[var(--pf-muted)]"
              >
                {formatUtcTimestamp(entry.createdAt)}
              </time>
            </div>

            <div className="flex items-center gap-3">
              <Badge variant={getDeltaVariant(entry.delta)} size="sm">
                {formatDelta(entry.delta)}
              </Badge>
              <span className="min-w-22 text-right font-mono text-xs font-semibold text-[var(--pf-muted)]">
                {TEXT.balanceAfterLabel(entry.balanceAfter)}
              </span>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}
