export function ProcessingView() {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      <div
        className="h-10 w-10 animate-spin rounded-full border-2 border-baseline border-t-accent"
        aria-hidden
      />
      <p className="mt-6 text-ink font-medium" role="status">
        Measuring facial landmarks…
      </p>
      <p className="mt-2 max-w-sm text-sm text-muted">
        Detecting 478 mesh points and computing proportion metrics — all on this
        device.
      </p>
    </div>
  );
}
