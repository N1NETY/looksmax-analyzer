export function Footer() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto max-w-6xl px-4 py-6 space-y-3 text-xs leading-relaxed text-muted">
        <p>
          This tool reports geometric measurements against population-average
          ranges. Scores like these correlate <em>weakly</em> with real-world
          perceived attractiveness, which is subjective and culturally variable.
          Fixating on facial measurements is associated with body-image
          problems.
        </p>
        <p>
          If concerns about your appearance are persistent, distressing, or
          interfere with daily life, that is worth taking seriously — support
          for body dysmorphic disorder:{" "}
          <a
            href="https://bddfoundation.org"
            target="_blank"
            rel="noreferrer"
            className="text-accentsoft underline underline-offset-2"
          >
            BDD Foundation
          </a>{" "}
          ·{" "}
          <a
            href="https://iocdf.org/about-bdd/"
            target="_blank"
            rel="noreferrer"
            className="text-accentsoft underline underline-offset-2"
          >
            IOCDF on BDD
          </a>
        </p>
        <p>All processing is client-side; no photo ever leaves your device.</p>
      </div>
    </footer>
  );
}
