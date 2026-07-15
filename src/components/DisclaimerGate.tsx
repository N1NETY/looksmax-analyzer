import { useState } from "react";

/**
 * Blocking first-load notice. There is deliberately no close button, no
 * click-outside dismissal, and no Escape handler — the only way through is
 * the explicit acknowledgement.
 */
export function DisclaimerGate({ onAcknowledge }: { onAcknowledge: () => void }) {
  const [checked, setChecked] = useState(false);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="disclaimer-title"
    >
      <div className="max-w-xl w-full rounded-lg border border-line bg-surface p-6 sm:p-8 max-h-[90vh] overflow-y-auto">
        <h2 id="disclaimer-title" className="text-ink text-lg font-bold mb-4">
          Before you start — please read this
        </h2>
        <div className="space-y-3 text-sm leading-relaxed">
          <p>
            This is a <strong className="text-ink">geometric measurement tool</strong>.
            It compares distances and angles in your photo against published
            population-average ranges. It does not — and cannot — measure
            attractiveness, and it is not a judgment of your worth.
          </p>
          <p>
            Attractiveness is subjective, culturally variable, and poorly
            captured by ratios. Scores from tools like this correlate only{" "}
            <strong className="text-ink">weakly</strong> with how people are
            actually perceived; expression, grooming, skin, confidence, and
            context all matter far more than millimetres.
          </p>
          <p>
            Fixating on facial measurements is associated with body-image
            problems, including body dysmorphic disorder. If facial appearance
            causes you persistent distress, please talk to a professional —
            resources are linked in the footer at all times.
          </p>
          <p className="text-muted">
            Privacy: all processing happens in your browser. Your photo is never
            uploaded to any server.
          </p>
        </div>
        <label className="mt-6 flex items-start gap-3 text-sm cursor-pointer select-none">
          <input
            type="checkbox"
            checked={checked}
            onChange={(e) => setChecked(e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-accent"
          />
          <span>
            I understand this tool reports geometric measurements against
            population averages, not attractiveness or worth.
          </span>
        </label>
        <button
          onClick={onAcknowledge}
          disabled={!checked}
          className="mt-5 w-full rounded-md bg-accent px-4 py-2.5 text-sm font-semibold text-white transition-opacity disabled:opacity-35 disabled:cursor-not-allowed hover:opacity-90"
        >
          I understand — continue
        </button>
      </div>
    </div>
  );
}
