import type { Pt } from "../types";

/**
 * MediaPipe Face Landmarker canonical mesh indices (478 points incl. irises).
 * "R"/"L" are the subject's right/left, which appear on the image's left/right
 * respectively in a normal (non-mirrored) photo.
 */
export const LM = {
  FOREHEAD_TOP: 10, // top of the mesh — below the true hairline
  GLABELLA: 9, // between the eyebrows
  NASION: 168, // nasal root
  NOSE_TIP: 4, // pronasale
  SUBNASALE: 2,
  MENTON: 152, // chin bottom
  CHEEK_R: 234, // face oval at zygoma level, subject right
  CHEEK_L: 454,
  EYE_R_OUTER: 33,
  EYE_R_INNER: 133,
  EYE_L_INNER: 362,
  EYE_L_OUTER: 263,
  IRIS_R: 468, // iris center, subject right
  IRIS_L: 473,
  GONION_R: 58, // jaw corner approximation
  GONION_L: 288,
  RAMUS_R: 93, // oval point above the right gonion (ramus direction)
  RAMUS_L: 323,
  MOUTH_R: 61,
  MOUTH_L: 291,
  UPPER_LIP_TOP: 0, // labiale superius
  UPPER_LIP_BOTTOM: 13, // upper vermilion inner edge
  LOWER_LIP_TOP: 14,
  LOWER_LIP_BOTTOM: 17, // labiale inferius
} as const;

/** Candidate points for the widest alar (nose wing) extent, per side. */
export const ALAR_R_CANDIDATES = [129, 64, 48, 219];
export const ALAR_L_CANDIDATES = [358, 294, 278, 439];

/** Mirrored landmark pairs (subject right, subject left) used for symmetry. */
export const SYMMETRY_PAIRS: Array<[number, number]> = [
  [33, 263],
  [133, 362],
  [61, 291],
  [58, 288],
  [234, 454],
  [93, 323],
  [132, 361],
  [172, 397],
  [136, 365],
  [150, 379],
  [149, 378],
  [176, 400],
  [148, 377],
  [129, 358],
  [46, 276], // brow outer
  [70, 300],
  [105, 334], // brow mid
  [107, 336], // brow inner
  [127, 356],
  [130, 359], // eye outer sockets
];

/** On-midline landmarks used to fit the vertical symmetry axis. */
export const MIDLINE_POINTS = [10, 9, 168, 4, 2, 0, 17, 152];

export const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);

/** Interior angle at vertex `v` formed by rays v→a and v→b, in degrees (2D). */
export function angleAt(v: Pt, a: Pt, b: Pt): number {
  const a1 = Math.atan2(a.y - v.y, a.x - v.x);
  const a2 = Math.atan2(b.y - v.y, b.x - v.x);
  let d = Math.abs(a1 - a2);
  if (d > Math.PI) d = 2 * Math.PI - d;
  return (d * 180) / Math.PI;
}

/**
 * Interior angle at vertex `v` in the sagittal (y,z) plane — a rough profile
 * angle recovered from the mesh's depth estimates on a frontal photo.
 */
export function sagittalAngleAt(v: Pt, a: Pt, b: Pt): number {
  const a1 = Math.atan2(a.y - v.y, a.z - v.z);
  const a2 = Math.atan2(b.y - v.y, b.z - v.z);
  let d = Math.abs(a1 - a2);
  if (d > Math.PI) d = 2 * Math.PI - d;
  return (d * 180) / Math.PI;
}

/** Rotate a point about a center by `rad` radians (2D, z preserved). */
export function rotate(p: Pt, center: Pt, rad: number): Pt {
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  const dx = p.x - center.x;
  const dy = p.y - center.y;
  return { x: center.x + dx * c - dy * s, y: center.y + dx * s + dy * c, z: p.z };
}

/** Widest alar extent on each side; returns [rightPt, leftPt]. */
export function alarExtremes(pts: Pt[]): [Pt, Pt] {
  const right = ALAR_R_CANDIDATES.map((i) => pts[i]).reduce((m, p) =>
    p.x < m.x ? p : m
  );
  const left = ALAR_L_CANDIDATES.map((i) => pts[i]).reduce((m, p) =>
    p.x > m.x ? p : m
  );
  return [right, left];
}
