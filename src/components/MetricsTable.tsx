import { Fragment, useState } from "react";
import type { AnalysisResult, MetricResult } from "../types";

/**
 * Horizontal band row: the norm range as a translucent band, the user's
 * value as an accent marker — a measurement on a range, never pass/fail.
 */
function RangeBand({ m }: { m: MetricResult }) {
  const span = Math.max(m.normHi, m.value) - Math.min(m.normLo, m.value) || 1;
  const lo = Math.min(m.normLo, m.value) - span * 0.15;
  const hi = Math.max(m.normHi, m.value) + span * 0.15;
  const toPct = (v: number) => ((v - lo) / (hi - lo)) * 100;

  return (
    <svg
      viewBox="0 0 100 18"
      preserveAspectRatio="none"
      className="h-[18px] w-full min-w-[140px]"
      role="img"
      aria-label={`Value ${m.display}; norm range ${m.normLo} to ${m.normHi}`}
    >
      <line x1="0" y1="9" x2="100" y2="9" stroke="var(--baseline)" strokeWidth="1.5" />
      <rect
        x={toPct(m.normLo)}
        y="3"
        width={toPct(m.normHi) - toPct(m.normLo)}
        height="12"
        rx="1.5"
        fill="var(--series-1-soft)"
        fillOpacity="0.28"
      />
      <rect
        x={toPct(m.value) - 0.8}
        y="0"
        width="1.6"
        height="18"
        fill="var(--series-1)"
      />
    </svg>
  );
}

export function MetricsTable({ result }: { result: AnalysisResult }) {
  const [open, setOpen] = useState<string | null>(null);

  return (
    <div className="rounded-lg border border-line bg-surface p-4">
      <h3 className="text-ink font-semibold">Measurements</h3>
      <p className="mt-1 text-xs text-muted">
        Each row is a measurement against a published anthropometric norm range
        — a location on a distribution, not a grade. Click a row for method
        notes.
      </p>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="text-left text-xs text-muted">
              <th className="py-2 pr-3 font-semibold">METRIC</th>
              <th className="py-2 pr-3 font-semibold">VALUE</th>
              <th className="py-2 pr-3 font-semibold w-[30%]">VS. NORM RANGE</th>
              <th className="py-2 pr-3 font-semibold">NORM</th>
              <th className="py-2 font-semibold text-right">SCORE</th>
            </tr>
          </thead>
          <tbody>
            {result.metrics.map((m) => (
              <Fragment key={m.id}>
                <tr
                  onClick={() => setOpen(open === m.id ? null : m.id)}
                  className="cursor-pointer border-t border-line hover:bg-surface2"
                >
                  <td className="py-2.5 pr-3 text-sub">{m.label}</td>
                  <td className="py-2.5 pr-3 font-semibold text-ink whitespace-nowrap">
                    {m.display}
                  </td>
                  <td className="py-2.5 pr-3">
                    <RangeBand m={m} />
                  </td>
                  <td className="py-2.5 pr-3 text-muted whitespace-nowrap">
                    {m.normLo}–{m.normHi}
                    {m.unit ? ` ${m.unit}` : ""}
                  </td>
                  <td className="py-2.5 text-right font-semibold tabular-nums text-ink">
                    {m.score}
                  </td>
                </tr>
                {open === m.id && m.note && (
                  <tr className="border-t border-line/50">
                    <td colSpan={5} className="py-2 px-3 text-xs text-muted bg-surface2/50">
                      {m.note}
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
