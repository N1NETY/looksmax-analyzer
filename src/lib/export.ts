import type { AnalysisResult } from "../types";

const INK = "#ffffff";
const SUB = "#c3c2b7";
const MUTED = "#898781";
const LINE = "#2c2c2a";
const SURFACE = "#1a1a19";
const PAGE = "#0d0d0d";
const ACCENT = "#3987e5";

function svgToImage(svg: SVGSVGElement): Promise<HTMLImageElement> {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("style", "font-family: system-ui, sans-serif");
  if (!clone.getAttribute("width")) {
    const box = svg.getBoundingClientRect();
    clone.setAttribute("width", String(box.width));
    clone.setAttribute("height", String(box.height));
  }
  const markup = new XMLSerializer().serializeToString(clone);
  const url = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(markup);
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });
}

/**
 * Composite the annotated canvas, the radar chart, and the metric table into
 * a single downloadable PNG report.
 */
export async function exportReport(
  annotated: HTMLCanvasElement,
  radarSvg: SVGSVGElement | null,
  result: AnalysisResult
): Promise<void> {
  const W = 1600;
  const pad = 48;
  const photoH = 620;
  const photoW = Math.min(
    W * 0.5 - pad * 1.5,
    (annotated.width / annotated.height) * photoH
  );
  const rowH = 40;
  const tableTop = 120 + photoH + 70;
  const tableH = (result.metrics.length + 1) * rowH;
  const H = tableTop + tableH + 170;

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = PAGE;
  ctx.fillRect(0, 0, W, H);
  ctx.textBaseline = "middle";

  // Header
  ctx.fillStyle = INK;
  ctx.font = "700 34px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("Facial proportion report", pad, 56);
  ctx.font = "400 16px system-ui, sans-serif";
  ctx.fillStyle = SUB;
  ctx.fillText(
    `Composite score ${result.overall}/100 · geometric measurements vs. population-average ranges — not a judgment of attractiveness or worth`,
    pad,
    90
  );

  // Annotated photo (left)
  const photoY = 120;
  ctx.fillStyle = SURFACE;
  ctx.fillRect(pad - 8, photoY - 8, photoW + 16, photoH + 16);
  const drawH = photoH;
  const drawW = (annotated.width / annotated.height) * drawH;
  const clipW = Math.min(drawW, photoW);
  ctx.save();
  ctx.beginPath();
  ctx.rect(pad, photoY, clipW, drawH);
  ctx.clip();
  ctx.drawImage(annotated, pad + (clipW - drawW) / 2, photoY, drawW, drawH);
  ctx.restore();

  // Radar chart (right)
  const chartX = pad + photoW + pad;
  const chartW = W - chartX - pad;
  ctx.fillStyle = SURFACE;
  ctx.fillRect(chartX, photoY - 8, chartW, photoH + 16);
  if (radarSvg) {
    try {
      const img = await svgToImage(radarSvg);
      const scale = Math.min(
        (chartW - 40) / img.width,
        (photoH - 80) / img.height
      );
      const iw = img.width * scale;
      const ih = img.height * scale;
      ctx.drawImage(img, chartX + (chartW - iw) / 2, photoY + 30, iw, ih);
    } catch {
      // Chart capture can fail in odd browsers; the report is still valid.
    }
  }
  ctx.fillStyle = MUTED;
  ctx.font = "400 14px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(
    "Category scores (0–100, closeness to norm range)",
    chartX + chartW / 2,
    photoY + photoH - 16
  );

  // Metrics table
  ctx.textAlign = "left";
  ctx.fillStyle = INK;
  ctx.font = "700 20px system-ui, sans-serif";
  ctx.fillText("Measurements", pad, tableTop - 28);

  const colMetric = pad;
  const colValue = pad + 330;
  const colBand = pad + 470;
  const bandW = 560;
  const colRange = colBand + bandW + 40;
  const colScore = W - pad - 70;

  ctx.font = "600 13px system-ui, sans-serif";
  ctx.fillStyle = MUTED;
  ctx.fillText("METRIC", colMetric, tableTop);
  ctx.fillText("VALUE", colValue, tableTop);
  ctx.fillText("VS. NORM RANGE", colBand, tableTop);
  ctx.fillText("NORM", colRange, tableTop);
  ctx.fillText("SCORE", colScore, tableTop);

  result.metrics.forEach((m, i) => {
    const y = tableTop + (i + 1) * rowH;
    ctx.strokeStyle = LINE;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad, y - rowH / 2);
    ctx.lineTo(W - pad, y - rowH / 2);
    ctx.stroke();

    ctx.font = "400 15px system-ui, sans-serif";
    ctx.fillStyle = SUB;
    ctx.fillText(m.label, colMetric, y);
    ctx.fillStyle = INK;
    ctx.font = "600 15px system-ui, sans-serif";
    ctx.fillText(m.display, colValue, y);

    // Range band: norm range as a muted bar, user value as an accent marker.
    const span = Math.max(m.normHi, m.value) - Math.min(m.normLo, m.value);
    const lo = Math.min(m.normLo, m.value) - span * 0.15;
    const hi = Math.max(m.normHi, m.value) + span * 0.15;
    const toX = (v: number) => colBand + ((v - lo) / (hi - lo)) * bandW;
    ctx.fillStyle = "#383835";
    ctx.fillRect(colBand, y - 3, bandW, 6);
    ctx.fillStyle = "rgba(134,182,239,0.35)";
    ctx.fillRect(toX(m.normLo), y - 7, toX(m.normHi) - toX(m.normLo), 14);
    ctx.fillStyle = ACCENT;
    ctx.fillRect(toX(m.value) - 2, y - 11, 4, 22);

    ctx.font = "400 13px system-ui, sans-serif";
    ctx.fillStyle = MUTED;
    ctx.fillText(`${m.normLo}–${m.normHi}${m.unit ? " " + m.unit : ""}`, colRange, y);
    ctx.fillStyle = INK;
    ctx.font = "600 15px system-ui, sans-serif";
    ctx.fillText(String(m.score), colScore, y);
  });

  // Footer
  const fy = tableTop + tableH + 46;
  ctx.fillStyle = MUTED;
  ctx.font = "400 13px system-ui, sans-serif";
  const lines = [
    "Generated locally in your browser — the photo was never uploaded. Scores measure geometric distance from published anthropometric averages.",
    "Such scores correlate only weakly with real-world perceived attractiveness, which is subjective and culturally variable. Fixating on facial measurements",
    "is associated with body-image problems. If facial appearance causes you persistent distress, see bddfoundation.org for support resources.",
  ];
  lines.forEach((t, i) => ctx.fillText(t, pad, fy + i * 20));

  const blob: Blob | null = await new Promise((res) =>
    canvas.toBlob(res, "image/png")
  );
  if (!blob) throw new Error("PNG export failed");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "facial-proportion-report.png";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
