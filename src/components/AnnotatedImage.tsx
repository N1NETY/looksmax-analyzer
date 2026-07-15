import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { DEFAULT_LAYERS, LAYER_LABELS, LayerState, drawAnnotated } from "../lib/overlay";
import type { AnalysisResult } from "../types";

export interface AnnotatedImageHandle {
  getCanvas: () => HTMLCanvasElement | null;
}

export const AnnotatedImage = forwardRef<
  AnnotatedImageHandle,
  { image: HTMLImageElement; result: AnalysisResult }
>(function AnnotatedImage({ image, result }, ref) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [layers, setLayers] = useState<LayerState>(DEFAULT_LAYERS);

  useImperativeHandle(ref, () => ({ getCanvas: () => canvasRef.current }));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = result.imageWidth;
    canvas.height = result.imageHeight;
    const ctx = canvas.getContext("2d");
    if (ctx) drawAnnotated(ctx, image, result, layers);
  }, [image, result, layers]);

  return (
    <div className="rounded-lg border border-line bg-surface p-4">
      <h3 className="text-ink font-semibold mb-3">Annotated photo</h3>
      <canvas
        ref={canvasRef}
        className="w-full rounded-md"
        aria-label="Your photo with measurement overlays"
      />
      <fieldset className="mt-4">
        <legend className="sr-only">Overlay layers</legend>
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          {(Object.keys(LAYER_LABELS) as Array<keyof LayerState>).map((key) => (
            <label
              key={key}
              className="flex items-center gap-2 text-sm cursor-pointer select-none"
            >
              <input
                type="checkbox"
                checked={layers[key]}
                onChange={(e) =>
                  setLayers((prev) => ({ ...prev, [key]: e.target.checked }))
                }
                className="h-4 w-4 accent-accent"
              />
              {LAYER_LABELS[key]}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="mt-3 text-xs text-muted">
        Hairline (trichion) is estimated — the landmark mesh ends below it.
        Guide lines assume a level head; small tilts are corrected in the
        numbers but not redrawn.
      </p>
    </div>
  );
});
