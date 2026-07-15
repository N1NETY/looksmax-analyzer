import { FaceLandmarker, FilesetResolver } from "@mediapipe/tasks-vision";
import type { Pt } from "../types";
import { LM } from "./landmarks";

const WASM_BASE =
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm";
const MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";

let landmarkerPromise: Promise<FaceLandmarker> | null = null;

/**
 * Lazily create a single FaceLandmarker. The wasm runtime and model weights
 * are fetched once from a CDN; the user's photo never leaves the browser.
 */
export function getLandmarker(): Promise<FaceLandmarker> {
  if (!landmarkerPromise) {
    landmarkerPromise = (async () => {
      const fileset = await FilesetResolver.forVisionTasks(WASM_BASE);
      return FaceLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: MODEL_URL, delegate: "GPU" },
        runningMode: "IMAGE",
        numFaces: 2, // detect a second face so we can reject group photos
        outputFaceBlendshapes: false,
      });
    })().catch((err) => {
      landmarkerPromise = null; // allow retry after a network failure
      throw err;
    });
  }
  return landmarkerPromise;
}

export class ValidationError extends Error {
  hint: string;
  constructor(message: string, hint: string) {
    super(message);
    this.hint = hint;
  }
}

export interface DetectionOutput {
  /** Landmarks in image pixel coordinates (z scaled to pixels too). */
  landmarks: Pt[];
  imageWidth: number;
  imageHeight: number;
  rollDeg: number;
}

/**
 * Run detection and enforce input requirements: minimum resolution, exactly
 * one face, roughly frontal and upright.
 */
export async function detectAndValidate(
  image: HTMLImageElement
): Promise<DetectionOutput> {
  const w = image.naturalWidth;
  const h = image.naturalHeight;
  if (Math.min(w, h) < 512) {
    throw new ValidationError(
      "Image resolution is too low",
      `The shorter side is ${Math.min(w, h)}px; at least 512px is needed for reliable landmark placement. Use a larger photo.`
    );
  }

  const landmarker = await getLandmarker();
  const result = landmarker.detect(image);
  const faces = result.faceLandmarks;

  if (!faces || faces.length === 0) {
    throw new ValidationError(
      "No face detected",
      "Use a clear, well-lit, front-facing photo with the whole face visible and unobstructed."
    );
  }
  if (faces.length > 1) {
    throw new ValidationError(
      "More than one face detected",
      "Use a photo containing only one person."
    );
  }

  // Normalized → pixel coordinates. z is normalized against image width.
  const pts: Pt[] = faces[0].map((p) => ({
    x: p.x * w,
    y: p.y * h,
    z: p.z * w,
  }));

  // Roll from the interpupillary line.
  const ir = pts[LM.IRIS_R];
  const il = pts[LM.IRIS_L];
  const rollDeg = (Math.atan2(il.y - ir.y, il.x - ir.x) * 180) / Math.PI;
  if (Math.abs(rollDeg) > 12) {
    throw new ValidationError(
      "Head is tilted",
      `The head is rotated ${Math.abs(rollDeg).toFixed(0)}° from level. Retake the photo with the head upright (within ~10°).`
    );
  }

  // Yaw proxy: the nose tip should sit near the horizontal center of the
  // face oval on a frontal photo.
  const xr = pts[LM.CHEEK_R].x;
  const xl = pts[LM.CHEEK_L].x;
  const noseFrac = (pts[LM.NOSE_TIP].x - xr) / (xl - xr);
  if (noseFrac < 0.37 || noseFrac > 0.63) {
    throw new ValidationError(
      "Face is turned away from the camera",
      "Proportion measurements need a straight-on, frontal photo. Face the camera directly and retake."
    );
  }

  return { landmarks: pts, imageWidth: w, imageHeight: h, rollDeg };
}
