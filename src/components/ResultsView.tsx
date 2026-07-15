import { useRef, useState } from "react";
import { exportReport } from "../lib/export";
import type { AnalysisResult, Recommendation } from "../types";
import { AnnotatedImage, AnnotatedImageHandle } from "./AnnotatedImage";
import { MetricsTable } from "./MetricsTable";
import { RadarCard, RadarCardHandle } from "./RadarCard";
import { RecommendationsView } from "./RecommendationsView";

export function ResultsView({
  image,
  result,
  recs,
  onReset,
}: {
  image: HTMLImageElement;
  result: AnalysisResult;
  recs: Recommendation[];
  onReset: () => void;
}) {
  const annotatedRef = useRef<AnnotatedImageHandle>(null);
  const radarRef = useRef<RadarCardHandle>(null);
  const [exporting, setExporting] = useState(false);

  const download = async () => {
    const canvas = annotatedRef.current?.getCanvas();
    if (!canvas) return;
    setExporting(true);
    try {
      await exportReport(canvas, radarRef.current?.getSvg() ?? null, result);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-ink text-lg font-bold">Results</h2>
          <p className="text-xs text-muted">
            Geometric measurements vs. population-average ranges. Weak
            correlation with real-world perception — read them lightly.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={download}
            disabled={exporting}
            className="rounded-md bg-accent px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
          >
            {exporting ? "Rendering…" : "Download report as PNG"}
          </button>
          <button
            onClick={onReset}
            className="rounded-md border border-baseline px-4 py-2 text-sm font-semibold text-sub hover:border-muted"
          >
            Analyze another photo
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <AnnotatedImage ref={annotatedRef} image={image} result={result} />
        <RadarCard ref={radarRef} result={result} />
      </div>

      <MetricsTable result={result} />
      <RecommendationsView recs={recs} />
    </div>
  );
}
