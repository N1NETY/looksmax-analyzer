import type { AnalysisResult, Pt } from "../types";
import { LM, alarExtremes } from "./landmarks";

export interface LayerState {
  landmarks: boolean;
  thirds: boolean;
  fifths: boolean;
  symmetry: boolean;
  angles: boolean;
}

export const DEFAULT_LAYERS: LayerState = {
  landmarks: false,
  thirds: true,
  fifths: false,
  symmetry: true,
  angles: true,
};

export const LAYER_LABELS: Record<keyof LayerState, string> = {
  landmarks: "Landmark points",
  thirds: "Thirds guides",
  fifths: "Fifths guides",
  symmetry: "Midline + mirrored ghost",
  angles: "Angle annotations",
};

// Guide-annotation colors (light steps of the palette hues, for legibility
// over a photo; these are annotations, not data series).
const C = {
  landmarks: "rgba(255,255,255,0.65)",
  thirds: "#86b6ef",
  fifths: "#1baf7a",
  midline: "#e66767",
  angles: "#eda100",
};

/** Draw the photo plus the enabled overlay layers at native resolution. */
export function drawAnnotated(
  ctx: CanvasRenderingContext2D,
  image: CanvasImageSource,
  r: AnalysisResult,
  layers: LayerState
): void {
  const { imageWidth: W, imageHeight: H, landmarks: p } = r;
  const s = Math.max(W, H) / 900; // stroke/text scale factor

  ctx.clearRect(0, 0, W, H);
  ctx.drawImage(image, 0, 0, W, H);

  if (layers.symmetry) drawSymmetry(ctx, image, r, s);
  if (layers.thirds) drawThirds(ctx, r, s);
  if (layers.fifths) drawFifths(ctx, r, s);
  if (layers.angles) drawAngles(ctx, r, s);
  if (layers.landmarks) {
    ctx.fillStyle = C.landmarks;
    for (const pt of p) {
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 1.1 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function label(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  s: number,
  color: string,
  align: CanvasTextAlign = "left"
) {
  ctx.font = `600 ${13 * s}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  const w = ctx.measureText(text).width;
  const pad = 4 * s;
  const bx = align === "left" ? x - pad : align === "right" ? x - w - pad : x - w / 2 - pad;
  ctx.fillStyle = "rgba(13,13,13,0.72)";
  ctx.fillRect(bx, y - 9 * s, w + pad * 2, 18 * s);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function line(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  width: number,
  dash: number[] = []
) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawSymmetry(
  ctx: CanvasRenderingContext2D,
  image: CanvasImageSource,
  r: AnalysisResult,
  s: number
) {
  const { imageWidth: W, imageHeight: H, midlineX } = r;
  // Mirrored ghost: the photo flipped about the facial midline.
  ctx.save();
  ctx.globalAlpha = 0.32;
  ctx.translate(2 * midlineX, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(image, 0, 0, W, H);
  ctx.restore();
  line(ctx, midlineX, 0, midlineX, H, C.midline, 1.6 * s, [8 * s, 6 * s]);
  label(ctx, "midline", midlineX + 8 * s, 20 * s, s, C.midline);
}

function drawThirds(ctx: CanvasRenderingContext2D, r: AnalysisResult, s: number) {
  const p = r.landmarks;
  const x1 = p[LM.CHEEK_R].x - 30 * s;
  const x2 = p[LM.CHEEK_L].x + 30 * s;
  const ys = [
    ["trichion (est.)", r.trichionY],
    ["glabella", p[LM.GLABELLA].y],
    ["subnasale", p[LM.SUBNASALE].y],
    ["menton", p[LM.MENTON].y],
  ] as const;
  for (const [name, y] of ys) {
    line(ctx, x1, y, x2, y, C.thirds, 1.4 * s);
    label(ctx, name, x2 + 6 * s, y, s, C.thirds);
  }
  const total = ys[3][1] - ys[0][1];
  for (let i = 0; i < 3; i++) {
    const share = ((ys[i + 1][1] - ys[i][1]) / total) * 100;
    label(
      ctx,
      `${share.toFixed(0)}%`,
      x1 - 8 * s,
      (ys[i][1] + ys[i + 1][1]) / 2,
      s,
      C.thirds,
      "right"
    );
  }
}

function drawFifths(ctx: CanvasRenderingContext2D, r: AnalysisResult, s: number) {
  const p = r.landmarks;
  const xs = [
    p[LM.CHEEK_R].x,
    p[LM.EYE_R_OUTER].x,
    p[LM.EYE_R_INNER].x,
    p[LM.EYE_L_INNER].x,
    p[LM.EYE_L_OUTER].x,
    p[LM.CHEEK_L].x,
  ];
  const yTop = r.trichionY - 10 * s;
  const yBot = p[LM.MENTON].y + 20 * s;
  for (const x of xs) line(ctx, x, yTop, x, yBot, C.fifths, 1.2 * s, [6 * s, 5 * s]);
  const total = xs[5] - xs[0];
  for (let i = 0; i < 5; i++) {
    const share = ((xs[i + 1] - xs[i]) / total) * 100;
    label(ctx, `${share.toFixed(0)}%`, (xs[i] + xs[i + 1]) / 2, yBot - 12 * s, s, C.fifths, "center");
  }
}

function arcAt(
  ctx: CanvasRenderingContext2D,
  v: Pt,
  a: Pt,
  b: Pt,
  radius: number,
  color: string,
  width: number
) {
  const a1 = Math.atan2(a.y - v.y, a.x - v.x);
  const a2 = Math.atan2(b.y - v.y, b.x - v.x);
  let start = a1;
  let end = a2;
  let sweep = end - start;
  while (sweep < -Math.PI) sweep += 2 * Math.PI;
  while (sweep > Math.PI) sweep -= 2 * Math.PI;
  end = start + sweep;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.arc(v.x, v.y, radius, start, end, sweep < 0);
  ctx.stroke();
}

function drawAngles(ctx: CanvasRenderingContext2D, r: AnalysisResult, s: number) {
  const p = r.landmarks;
  const rollRad = (r.rollDeg * Math.PI) / 180;
  const canthalR = r.metrics.find((m) => m.id === "canthalR");
  const canthalL = r.metrics.find((m) => m.id === "canthalL");
  const gonial = r.metrics.find((m) => m.id === "gonial");

  // Canthal tilt: canthus line + a roll-corrected horizontal reference.
  const eye = (inner: Pt, outer: Pt, m: typeof canthalR, side: 1 | -1) => {
    if (!m) return;
    const len = Math.hypot(outer.x - inner.x, outer.y - inner.y) * 1.5;
    const refX = inner.x + side * len * Math.cos(rollRad);
    const refY = inner.y + side * len * Math.sin(rollRad);
    const ext = 1.5;
    line(
      ctx,
      inner.x,
      inner.y,
      inner.x + (outer.x - inner.x) * ext,
      inner.y + (outer.y - inner.y) * ext,
      C.angles,
      1.4 * s
    );
    line(ctx, inner.x, inner.y, refX, refY, C.angles, 1 * s, [4 * s, 4 * s]);
    label(
      ctx,
      `${m.value >= 0 ? "+" : ""}${m.value.toFixed(1)}°`,
      inner.x + side * len,
      inner.y - 16 * s,
      s,
      C.angles,
      "center"
    );
  };
  eye(p[LM.EYE_R_INNER], p[LM.EYE_R_OUTER], canthalR, -1);
  eye(p[LM.EYE_L_INNER], p[LM.EYE_L_OUTER], canthalL, 1);

  // Gonial angle arcs at both jaw corners.
  if (gonial) {
    for (const [g, ramus, side] of [
      [LM.GONION_R, LM.RAMUS_R, -1],
      [LM.GONION_L, LM.RAMUS_L, 1],
    ] as const) {
      line(ctx, p[g].x, p[g].y, p[ramus].x, p[ramus].y, C.angles, 1.4 * s);
      line(ctx, p[g].x, p[g].y, p[LM.MENTON].x, p[LM.MENTON].y, C.angles, 1.4 * s);
      arcAt(ctx, p[g], p[ramus], p[LM.MENTON], 26 * s, C.angles, 1.4 * s);
      label(
        ctx,
        `${gonial.value.toFixed(0)}°`,
        p[g].x + side * 34 * s,
        p[g].y + 10 * s,
        s,
        C.angles,
        side === -1 ? "right" : "left"
      );
    }
  }

  // Nose width tick for context.
  const [alarR, alarL] = alarExtremes(p);
  line(ctx, alarR.x, alarR.y, alarL.x, alarL.y, "rgba(255,255,255,0.45)", 1 * s, [3 * s, 3 * s]);
}
