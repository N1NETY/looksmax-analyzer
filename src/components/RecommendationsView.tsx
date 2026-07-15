import type { RecTier, Recommendation } from "../types";

const TIERS: Array<{ key: RecTier; title: string; blurb: string }> = [
  {
    key: "now",
    title: "Actionable now",
    blurb: "Low-cost, reversible things within your control today.",
  },
  {
    key: "medium",
    title: "Medium-term",
    blurb: "Months-scale work, usually with a professional involved.",
  },
  {
    key: "professional",
    title: "Requires professional consultation",
    blurb:
      "Anything clinical or surgical belongs in a conversation with a qualified professional — nothing here is a recommendation to pursue a procedure.",
  },
];

export function RecommendationsView({ recs }: { recs: Recommendation[] }) {
  return (
    <div className="rounded-lg border border-line bg-surface p-4">
      <h3 className="text-ink font-semibold">Suggestions</h3>
      <p className="mt-1 text-xs text-muted">
        Only shown where your measurements sat furthest from the norm ranges.
        Every item is optional — the measurements are information, not
        homework.
      </p>

      {recs.length === 0 && (
        <p className="mt-4 text-sm text-sub">
          All of your measurements sit close to their norm ranges, so there is
          nothing specific to suggest. Sleep, skincare, and posture remain the
          best-evidence basics for anyone.
        </p>
      )}

      <div className="mt-4 space-y-6">
        {TIERS.map((tier) => {
          const items = recs.filter((r) => r.tier === tier.key);
          if (items.length === 0) return null;
          return (
            <section key={tier.key}>
              <h4 className="text-sm font-bold uppercase tracking-wide text-accentsoft">
                {tier.title}
              </h4>
              <p className="mt-0.5 text-xs text-muted">{tier.blurb}</p>
              <ul className="mt-3 space-y-3">
                {items.map((r) => (
                  <li
                    key={r.title}
                    className="rounded-md border border-line bg-surface2/50 p-3"
                  >
                    <p className="text-sm font-semibold text-ink">{r.title}</p>
                    <p className="mt-1 text-sm leading-relaxed text-sub">{r.body}</p>
                    <p className="mt-1.5 text-xs text-muted">
                      Based on: {r.because.join(", ")}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
