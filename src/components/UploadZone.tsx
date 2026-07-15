import { useCallback, useRef, useState } from "react";
import type { AppError } from "../App";

export function UploadZone({
  onFile,
  error,
}: {
  onFile: (f: File) => void;
  error: AppError | null;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragging(false);
      const file = e.dataTransfer.files?.[0];
      if (file) onFile(file);
    },
    [onFile]
  );

  return (
    <div className="mx-auto max-w-2xl">
      {error && (
        <div
          role="alert"
          className="mb-6 rounded-md border border-[#d03b3b]/40 bg-[#d03b3b]/10 p-4"
        >
          <p className="text-sm font-semibold text-[#e66767]">⚠ {error.message}</p>
          <p className="mt-1 text-sm text-sub">{error.hint}</p>
        </div>
      )}

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") inputRef.current?.click();
        }}
        role="button"
        tabIndex={0}
        aria-label="Upload a facial photo"
        className={`cursor-pointer rounded-lg border-2 border-dashed p-10 sm:p-16 text-center transition-colors ${
          dragging ? "border-accent bg-accent/5" : "border-baseline bg-surface hover:border-muted"
        }`}
      >
        <div className="text-4xl mb-4" aria-hidden>
          ⌖
        </div>
        <p className="text-ink font-semibold">
          Drop a facial photo here, or click to choose one
        </p>
        <p className="mt-2 text-sm text-muted">JPEG or PNG</p>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onFile(f);
            e.target.value = "";
          }}
        />
      </div>

      <ul className="mt-6 grid gap-2 text-sm text-muted sm:grid-cols-2">
        <li>· One face only, looking straight at the camera</li>
        <li>· Head level (within ~10° of upright)</li>
        <li>· At least 512px on the shorter side</li>
        <li>· Even lighting, hair off the face helps accuracy</li>
      </ul>

      <p className="mt-6 rounded-md border border-line bg-surface p-3 text-xs text-muted">
        🔒 Privacy: analysis runs entirely in your browser using on-device
        landmark detection. Your photo is never uploaded, stored, or sent to any
        server. (The detection model itself is downloaded once from a CDN.)
      </p>
    </div>
  );
}
