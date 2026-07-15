import type {
  AnalysisResult,
  CategoryKey,
  CategoryScore,
  MetricResult,
  Pt,
} from "../types";
import type { DetectionOutput } from "./detector";
import {
  LM,
  MIDLINE_POINTS,
  SYMMETRY_PAIRS,
  alarExtremes,
  angleAt,
  dist,
  rotate,
  sagittalAngleAt,
} from "./landmarks";

const PHI = 1.618;

/**
 * Score a raw value against a norm range: 100 at the reference value,
 * decaying with distance measured in units of the range's half-width.
 * A value at the edge of the norm range scores ~70. Purely geometric —
 * distance from a population average, not a quality grade.
 */
function scoreAgainst(value: number, lo: number, hi: number, ideal: number): number {
  const halfWidth = Math.max(hi - ideal, ideal - lo, (hi - lo) / 2, 1e-9);
  const d = Math.abs(value - ideal) / halfWidth;
  return Math.round(Math.max(3, 100 * Math.exp(-0.36 * d * d)));
}

interface MetricDef {
  id: string;
  label: string;
  category: CategoryKey;
  unit: string;
  normLo: number;
  normHi: number;
  ideal: number;
  fmt: (v: number) => string;
  note?: string;
}

const DEFS: Record<string, MetricDef> = {};
function def(d: MetricDef) {
  DEFS[d.id] = d;
}

const deg = (v: number) => `${v.toFixed(1)}°`;
const ratio = (v: number) => v.toFixed(2);
const pct = (v: number) => `${v.toFixed(1)}%`;

def({ id: "thirds", label: "Facial thirds balance", category: "proportions", unit: "% dev", normLo: 0, normHi: 4, ideal: 0, fmt: pct, note: "Mean deviation of upper/middle/lower thirds from an equal 1:1:1 split. Hairline position is estimated (the mesh ends below it)." });
def({ id: "fifths", label: "Facial fifths balance", category: "proportions", unit: "% dev", normLo: 0, normHi: 3.5, ideal: 0, fmt: pct, note: "Mean deviation of the five vertical face segments from an equal 20% each." });
def({ id: "fwhr", label: "Width-to-height ratio (FWHR)", category: "jaw", unit: "", normLo: 1.8, normHi: 2.1, ideal: 1.95, fmt: ratio, note: "Bizygomatic width / midbrow-to-upper-lip height." });
def({ id: "canthalR", label: "Canthal tilt (right eye)", category: "eyes", unit: "°", normLo: 0, normHi: 8, ideal: 4, fmt: deg, note: "Angle of the inner→outer eye-corner line vs. horizontal, roll-corrected. Positive = outer corner higher." });
def({ id: "canthalL", label: "Canthal tilt (left eye)", category: "eyes", unit: "°", normLo: 0, normHi: 8, ideal: 4, fmt: deg });
def({ id: "ipd", label: "Interpupillary / face width", category: "eyes", unit: "", normLo: 0.42, normHi: 0.48, ideal: 0.45, fmt: ratio, note: "Pupil spacing relative to bizygomatic width." });
def({ id: "gonial", label: "Gonial angle (approx.)", category: "jaw", unit: "°", normLo: 118, normHi: 132, ideal: 125, fmt: deg, note: "Jaw-corner angle estimated from frontal 2D landmarks — a true gonial angle needs a profile radiograph." });
def({ id: "jawCheek", label: "Jaw / cheekbone width", category: "jaw", unit: "", normLo: 0.78, normHi: 0.95, ideal: 0.87, fmt: ratio, note: "Bigonial width / bizygomatic width." });
def({ id: "noseMouth", label: "Nose / mouth width", category: "nose", unit: "", normLo: 0.58, normHi: 0.78, ideal: 0.68, fmt: ratio, note: "Interalar width relative to mouth width." });
def({ id: "nasofrontal", label: "Nasofrontal angle", category: "nose", unit: "°", normLo: 115, normHi: 135, ideal: 125, fmt: deg, note: "Estimated from mesh depth on a frontal photo — treat as a rough indication only." });
def({ id: "nasolabial", label: "Nasolabial angle", category: "nose", unit: "°", normLo: 90, normHi: 110, ideal: 100, fmt: deg, note: "Estimated from mesh depth on a frontal photo — treat as a rough indication only." });
def({ id: "lipRatio", label: "Lower / upper lip height", category: "lips", unit: "", normLo: 1.2, normHi: 2.0, ideal: 1.6, fmt: ratio, note: "Vermilion height ratio; ~1:1.6 upper:lower is the commonly cited reference." });
def({ id: "chinPhiltrum", label: "Chin / philtrum height", category: "lips", unit: "", normLo: 2.0, normHi: 2.6, ideal: 2.25, fmt: ratio, note: "Lower-lip-to-chin height relative to subnasale-to-upper-lip height." });
def({ id: "symmetry", label: "Bilateral asymmetry", category: "symmetry", unit: "% dev", normLo: 0, normHi: 3, ideal: 0, fmt: pct, note: "Mean mirrored-landmark deviation across the facial midline, as % of face width. Every face measures above zero." });
def({ id: "golden", label: "Golden-ratio deviation", category: "harmony", unit: "% dev", normLo: 0, normHi: 8, ideal: 0, fmt: pct, note: "Mean deviation across φ-based reference ratios (face length/width, mouth/nose width, eye–mouth placement)." });

const CATEGORY_LABELS: Record<CategoryKey, string> = {
  symmetry: "Symmetry",
  proportions: "Proportions",
  jaw: "Jawline",
  eyes: "Eyes",
  nose: "Nose",
  lips: "Lips & chin",
  harmony: "Harmony",
};

/** Composite weights — stated verbatim in the UI. */
export const CATEGORY_WEIGHTS: Record<CategoryKey, number> = {
  symmetry: 0.2,
  proportions: 0.2,
  harmony: 0.15,
  eyes: 0.125,
  jaw: 0.125,
  nose: 0.1,
  lips: 0.1,
};

export function analyze(det: DetectionOutput): AnalysisResult {
  const { imageWidth, imageHeight, rollDeg } = det;
  const rollRad = (rollDeg * Math.PI) / 180;

  // Roll-corrected copy for measurements; raw landmarks kept for drawing.
  const center: Pt = {
    x: det.landmarks[LM.NOSE_TIP].x,
    y: det.landmarks[LM.NOSE_TIP].y,
    z: 0,
  };
  const p = det.landmarks.map((pt) => rotate(pt, center, -rollRad));

  const results: MetricResult[] = [];
  const push = (id: string, value: number) => {
    const d = DEFS[id];
    results.push({
      id,
      label: d.label,
      category: d.category,
      value,
      display: d.fmt(value),
      unit: d.unit,
      normLo: d.normLo,
      normHi: d.normHi,
      ideal: d.ideal,
      score: scoreAgainst(value, d.normLo, d.normHi, d.ideal),
      note: d.note,
    });
  };

  const faceWidth = dist(p[LM.CHEEK_R], p[LM.CHEEK_L]);

  // --- Facial thirds. The mesh tops out below the hairline, so trichion is
  // extrapolated a fraction of the forehead segment above the mesh top.
  const foreheadSeg = p[LM.GLABELLA].y - p[LM.FOREHEAD_TOP].y;
  const trichionY = p[LM.FOREHEAD_TOP].y - 0.25 * foreheadSeg;
  const t1 = p[LM.GLABELLA].y - trichionY;
  const t2 = p[LM.SUBNASALE].y - p[LM.GLABELLA].y;
  const t3 = p[LM.MENTON].y - p[LM.SUBNASALE].y;
  const tTotal = t1 + t2 + t3;
  const thirdsDev =
    ([t1, t2, t3].reduce((s, t) => s + Math.abs((t / tTotal) * 100 - 100 / 3), 0)) / 3;
  push("thirds", thirdsDev);

  // --- Facial fifths: face edge → outer canthus → inner canthus, both sides.
  const xs = [
    p[LM.CHEEK_R].x,
    p[LM.EYE_R_OUTER].x,
    p[LM.EYE_R_INNER].x,
    p[LM.EYE_L_INNER].x,
    p[LM.EYE_L_OUTER].x,
    p[LM.CHEEK_L].x,
  ];
  const total5 = xs[5] - xs[0];
  let fifthsDev = 0;
  for (let i = 0; i < 5; i++) {
    fifthsDev += Math.abs(((xs[i + 1] - xs[i]) / total5) * 100 - 20);
  }
  push("fifths", fifthsDev / 5);

  // --- FWHR: bizygomatic width / (midbrow → upper lip) height.
  push("fwhr", faceWidth / (p[LM.UPPER_LIP_TOP].y - p[LM.GLABELLA].y));

  // --- Canthal tilt per eye (roll already removed). Positive = outer higher.
  const tilt = (inner: Pt, outer: Pt) =>
    (Math.atan2(inner.y - outer.y, Math.abs(outer.x - inner.x)) * 180) / Math.PI;
  push("canthalR", tilt(p[LM.EYE_R_INNER], p[LM.EYE_R_OUTER]));
  push("canthalL", tilt(p[LM.EYE_L_INNER], p[LM.EYE_L_OUTER]));

  // --- Interpupillary distance / face width.
  const ipd = dist(p[LM.IRIS_R], p[LM.IRIS_L]);
  push("ipd", ipd / faceWidth);

  // --- Gonial angle approximation and jaw/cheek width ratio.
  const gonialR = angleAt(p[LM.GONION_R], p[LM.RAMUS_R], p[LM.MENTON]);
  const gonialL = angleAt(p[LM.GONION_L], p[LM.RAMUS_L], p[LM.MENTON]);
  push("gonial", (gonialR + gonialL) / 2);
  push("jawCheek", dist(p[LM.GONION_R], p[LM.GONION_L]) / faceWidth);

  // --- Nose.
  const [alarR, alarL] = alarExtremes(p);
  const noseWidth = dist(alarR, alarL);
  const mouthWidth = dist(p[LM.MOUTH_R], p[LM.MOUTH_L]);
  push("noseMouth", noseWidth / mouthWidth);
  push(
    "nasofrontal",
    sagittalAngleAt(p[LM.NASION], p[LM.GLABELLA], p[LM.NOSE_TIP])
  );
  push(
    "nasolabial",
    sagittalAngleAt(p[LM.SUBNASALE], p[LM.NOSE_TIP], p[LM.UPPER_LIP_TOP])
  );

  // --- Lips and chin.
  const upperLip = p[LM.UPPER_LIP_BOTTOM].y - p[LM.UPPER_LIP_TOP].y;
  const lowerLip = p[LM.LOWER_LIP_BOTTOM].y - p[LM.LOWER_LIP_TOP].y;
  push("lipRatio", lowerLip / Math.max(upperLip, 1e-6));
  const philtrum = p[LM.UPPER_LIP_TOP].y - p[LM.SUBNASALE].y;
  const chin = p[LM.MENTON].y - p[LM.LOWER_LIP_BOTTOM].y;
  push("chinPhiltrum", chin / Math.max(philtrum, 1e-6));

  // --- Bilateral symmetry: mirror each right-side landmark across the
  // midline and measure its distance to the left-side counterpart.
  const midlineX =
    MIDLINE_POINTS.reduce((s, i) => s + p[i].x, 0) / MIDLINE_POINTS.length;
  let symSum = 0;
  for (const [r, l] of SYMMETRY_PAIRS) {
    const mirrored = { x: 2 * midlineX - p[r].x, y: p[r].y };
    symSum += Math.hypot(mirrored.x - p[l].x, mirrored.y - p[l].y);
  }
  push("symmetry", (symSum / SYMMETRY_PAIRS.length / faceWidth) * 100);

  // --- Golden ratio composite.
  const faceLength = p[LM.MENTON].y - trichionY;
  const eyeMid = {
    x: (p[LM.IRIS_R].x + p[LM.IRIS_L].x) / 2,
    y: (p[LM.IRIS_R].y + p[LM.IRIS_L].y) / 2,
  };
  const mouthMidY = (p[LM.UPPER_LIP_BOTTOM].y + p[LM.LOWER_LIP_TOP].y) / 2;
  const phiParts = [
    Math.abs(faceLength / faceWidth - PHI) / PHI,
    Math.abs(mouthWidth / noseWidth - PHI) / PHI,
    // Pallett et al. "new golden ratio": eye–mouth distance ≈ 36% of face length.
    Math.abs((mouthMidY - eyeMid.y) / faceLength - 0.36) / 0.36,
  ];
  push("golden", (phiParts.reduce((a, b) => a + b, 0) / phiParts.length) * 100);

  // --- Category rollups and weighted composite.
  const categories: CategoryScore[] = (
    Object.keys(CATEGORY_LABELS) as CategoryKey[]
  ).map((key) => {
    const ms = results.filter((m) => m.category === key);
    return {
      key,
      label: CATEGORY_LABELS[key],
      score: Math.round(ms.reduce((s, m) => s + m.score, 0) / ms.length),
    };
  });
  const overall = Math.round(
    categories.reduce((s, c) => s + c.score * CATEGORY_WEIGHTS[c.key], 0)
  );

  // Trichion / midline for overlays, in raw (unrotated) image space.
  const trichionRaw = rotate(
    { x: p[LM.FOREHEAD_TOP].x, y: trichionY, z: 0 },
    center,
    rollRad
  );

  return {
    metrics: results,
    categories,
    overall,
    landmarks: det.landmarks,
    imageWidth,
    imageHeight,
    rollDeg,
    trichionY: trichionRaw.y,
    midlineX: rotate({ x: midlineX, y: eyeMid.y, z: 0 }, center, rollRad).x,
  };
}
