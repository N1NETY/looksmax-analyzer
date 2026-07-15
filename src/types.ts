export interface Pt {
  x: number;
  y: number;
  z: number;
}

export type CategoryKey =
  | "symmetry"
  | "proportions"
  | "jaw"
  | "eyes"
  | "nose"
  | "lips"
  | "harmony";

export interface MetricResult {
  id: string;
  label: string;
  category: CategoryKey;
  /** Raw measured value. */
  value: number;
  /** Formatted value for display, unit included. */
  display: string;
  unit: string;
  /** Published anthropometric norm range. */
  normLo: number;
  normHi: number;
  /** Point of the range treated as the reference value when scoring. */
  ideal: number;
  /** 0–100 closeness to the norm range (NOT a quality judgment). */
  score: number;
  note?: string;
}

export interface CategoryScore {
  key: CategoryKey;
  label: string;
  score: number;
}

export interface AnalysisResult {
  metrics: MetricResult[];
  categories: CategoryScore[];
  /** Weighted composite, 0–100. */
  overall: number;
  /** Landmarks in image pixel coordinates. */
  landmarks: Pt[];
  imageWidth: number;
  imageHeight: number;
  /** Head roll in degrees (from the interpupillary line). */
  rollDeg: number;
  /** Estimated trichion (hairline) y, extrapolated above the mesh. */
  trichionY: number;
  /** x of the vertical facial midline. */
  midlineX: number;
}

export type RecTier = "now" | "medium" | "professional";

export interface Recommendation {
  tier: RecTier;
  title: string;
  body: string;
  /** Metric ids that triggered this suggestion. */
  because: string[];
}
