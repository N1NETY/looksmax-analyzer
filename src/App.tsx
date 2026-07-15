import { useCallback, useEffect, useState } from "react";
import { DisclaimerGate } from "./components/DisclaimerGate";
import { Footer } from "./components/Footer";
import { ProcessingView } from "./components/ProcessingView";
import { ResultsView } from "./components/ResultsView";
import { UploadZone } from "./components/UploadZone";
import { detectAndValidate, getLandmarker, ValidationError } from "./lib/detector";
import { analyze } from "./lib/metrics";
import { buildRecommendations } from "./lib/recommendations";
import type { AnalysisResult, Recommendation } from "./types";

type Stage = "idle" | "processing" | "results";

export interface AppError {
  message: string;
  hint: string;
}

export default function App() {
  const [acknowledged, setAcknowledged] = useState(false);
  const [stage, setStage] = useState<Stage>("idle");
  const [error, setError] = useState<AppError | null>(null);
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [recs, setRecs] = useState<Recommendation[]>([]);

  // Warm up the model download while the user reads the disclaimer.
  useEffect(() => {
    getLandmarker().catch(() => {});
  }, []);

  const reset = useCallback(() => {
    setStage("idle");
    setError(null);
    if (image) URL.revokeObjectURL(image.src);
    setImage(null);
    setResult(null);
    setRecs([]);
  }, [image]);

  const handleFile = useCallback(async (file: File) => {
    setError(null);
    if (!["image/jpeg", "image/png"].includes(file.type)) {
      setError({
        message: "Unsupported file type",
        hint: "Use a JPEG or PNG image.",
      });
      return;
    }
    setStage("processing");
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error("The image could not be decoded."));
        el.src = url;
      });
      const detection = await detectAndValidate(img);
      const analysis = analyze(detection);
      setImage(img);
      setResult(analysis);
      setRecs(buildRecommendations(analysis));
      setStage("results");
    } catch (e) {
      URL.revokeObjectURL(url);
      setStage("idle");
      if (e instanceof ValidationError) {
        setError({ message: e.message, hint: e.hint });
      } else {
        setError({
          message: "Analysis failed",
          hint:
            "The face model could not run. Check your connection (the model loads once from a CDN) and try again — your photo itself is never uploaded.",
        });
        console.error(e);
      }
    }
  }, []);

  return (
    <div className="min-h-screen flex flex-col">
      {!acknowledged && <DisclaimerGate onAcknowledge={() => setAcknowledged(true)} />}

      <header className="border-b border-line">
        <div className="mx-auto max-w-6xl px-4 py-5 flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <h1 className="text-ink text-xl font-bold tracking-tight">
            Looksmaxxing Analyzer
          </h1>
          <p className="text-muted text-sm">
            facial proportion measurement · 100% in-browser — your photo never
            leaves this device
          </p>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        {stage === "idle" && <UploadZone onFile={handleFile} error={error} />}
        {stage === "processing" && <ProcessingView />}
        {stage === "results" && image && result && (
          <ResultsView image={image} result={result} recs={recs} onReset={reset} />
        )}
      </main>

      <Footer />
    </div>
  );
}
