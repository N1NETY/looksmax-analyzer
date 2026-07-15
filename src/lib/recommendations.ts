import type { AnalysisResult, RecTier, Recommendation } from "../types";

interface RecDef {
  tier: RecTier;
  title: string;
  body: string;
  /** Surface this item when any of these metrics scores below the threshold. */
  triggers: string[];
  threshold?: number;
}

const CATALOG: RecDef[] = [
  // ---- Actionable now -----------------------------------------------------
  {
    tier: "now",
    title: "Reduce periorbital puffiness",
    body: "Consistent 7–9h sleep, lower sodium intake in the evening, staying hydrated, and sleeping slightly elevated all reduce fluid retention around the eyes, which changes how the eye area measures and photographs.",
    triggers: ["canthalR", "canthalL", "symmetry"],
  },
  {
    tier: "now",
    title: "Eyebrow shaping",
    body: "Brow shape strongly influences perceived eye tilt and upper-third balance. A brow professional can shape to your bone structure; a slightly lifted brow tail visually increases canthal tilt.",
    triggers: ["canthalR", "canthalL", "thirds", "fifths"],
  },
  {
    tier: "now",
    title: "Hairstyle matched to your proportions",
    body: "Hair is the cheapest lever on facial thirds and width. A longer upper third can be balanced with a fringe; a wider midface with volume on top rather than the sides; a narrow jaw with tighter sides. Bring your measurements to a good stylist.",
    triggers: ["thirds", "fifths", "fwhr", "jawCheek"],
  },
  {
    tier: "now",
    title: "Facial hair to shape the lower third",
    body: "If you grow facial hair: a well-groomed beard or stubble along the jawline adds visual width and definition to the jaw and chin, and can lengthen or shorten the lower third depending on how it's trimmed.",
    triggers: ["gonial", "jawCheek", "chinPhiltrum", "thirds"],
  },
  {
    tier: "now",
    title: "Body-fat reduction for facial definition",
    body: "Subcutaneous facial fat softens the jawline and cheekbone contour. If you carry excess body fat, gradual fat loss (diet + training) is the single most reliable non-clinical way to sharpen jaw and cheek definition.",
    triggers: ["gonial", "jawCheek", "fwhr"],
  },
  {
    tier: "now",
    title: "Head posture and tongue posture",
    body: "Forward head posture visibly shortens and softens the jaw-neck angle. Practice neutral head position (ears over shoulders) and resting tongue posture on the palate ('mewing') — the postural benefit is real; claims of bone remodeling in adults are not well supported.",
    triggers: ["gonial", "jawCheek"],
  },
  {
    tier: "now",
    title: "Skincare basics",
    body: "A simple routine — daily SPF, a gentle cleanser, and a moisturizer (plus retinoid at night if tolerated) — improves skin texture and evenness, which affects how every other feature reads far more than small ratio differences do.",
    triggers: ["symmetry", "golden"],
    threshold: 85,
  },
  {
    tier: "now",
    title: "Lip care",
    body: "Hydration, an SPF lip balm, and gentle exfoliation keep the vermilion border defined. Overlining or pursing habits can subtly change measured lip proportions in photos.",
    triggers: ["lipRatio"],
  },
  {
    tier: "now",
    title: "Check habitual asymmetries",
    body: "One-sided chewing, sleeping face-down on one side, and habitual head tilt in photos all show up in symmetry measurements. Alternate chewing sides and check your head position when photographed before reading anything into the number.",
    triggers: ["symmetry"],
  },

  // ---- Medium-term --------------------------------------------------------
  {
    tier: "medium",
    title: "Orthodontic assessment",
    body: "Dental alignment and bite (occlusion) influence lower-third height, lip support, and chin projection. An orthodontist can tell you whether alignment work would change the measurements you're seeing — often it's also a health win.",
    triggers: ["thirds", "lipRatio", "chinPhiltrum", "symmetry"],
  },
  {
    tier: "medium",
    title: "Teeth whitening",
    body: "Professionally supervised whitening is low-risk and shifts attention toward the smile, which carries far more of real-world impressions than any static ratio.",
    triggers: ["lipRatio", "noseMouth"],
    threshold: 80,
  },
  {
    tier: "medium",
    title: "Dermatology for skin concerns",
    body: "Persistent acne, scarring, or pigmentation are treatable medical issues. A dermatologist can offer retinoids, lasers, or resurfacing with actual evidence behind them.",
    triggers: ["symmetry", "golden"],
    threshold: 80,
  },
  {
    tier: "medium",
    title: "Strength training and neck work",
    body: "General resistance training (plus direct neck work, carefully progressed) improves the neck-jaw frame that the lower face sits on, and body composition changes show in the face within months.",
    triggers: ["gonial", "jawCheek", "fwhr"],
  },

  // ---- Requires professional consultation --------------------------------
  {
    tier: "professional",
    title: "Jaw / chin concerns → maxillofacial consult",
    body: "If lower-third measurements genuinely bother you, the only meaningful next step is a consultation with an orthodontist or maxillofacial specialist, who works from radiographs — not from a photo tool. This is a discussion to have with a qualified professional, not a recommendation to pursue surgery.",
    triggers: ["gonial", "jawCheek", "chinPhiltrum"],
    threshold: 55,
  },
  {
    tier: "professional",
    title: "Nose concerns → specialist consult",
    body: "If your nose is a persistent concern, a facial plastic surgeon or ENT can assess it properly (including breathing function). Frame any consult as information-gathering — surgery is never a default answer. (The nasal angles this tool estimates from a frontal photo are too rough to base anything on.)",
    // Deliberately excludes nasofrontal/nasolabial: those are depth-based
    // estimates too noisy to justify surfacing a consult suggestion.
    triggers: ["noseMouth"],
    threshold: 55,
  },
  {
    tier: "professional",
    title: "Eye-area concerns → oculoplastic consult",
    body: "Canthal or eyelid procedures are specialist territory with real trade-offs. If measurements here match a long-standing personal concern, discuss it with an oculoplastic surgeon — and treat 'do nothing' as a fully valid outcome of that conversation.",
    triggers: ["canthalR", "canthalL"],
    threshold: 50,
  },
];

const DEFAULT_THRESHOLD = 70;

/**
 * Return only advice relevant to the user's actual weakest metrics,
 * grouped by tier, weakest triggers first.
 */
export function buildRecommendations(result: AnalysisResult): Recommendation[] {
  const scoreOf = new Map(result.metrics.map((m) => [m.id, m.score]));
  const labelOf = new Map(result.metrics.map((m) => [m.id, m.label]));

  const out: Recommendation[] = [];
  for (const def of CATALOG) {
    const threshold = def.threshold ?? DEFAULT_THRESHOLD;
    const hits = def.triggers.filter((id) => (scoreOf.get(id) ?? 100) < threshold);
    if (hits.length === 0) continue;
    out.push({
      tier: def.tier,
      title: def.title,
      body: def.body,
      because: hits.map((id) => labelOf.get(id) ?? id),
    });
  }

  // Weakest-driven items first within the natural catalog order.
  const minScore = (r: Recommendation) =>
    Math.min(
      ...r.because.map((label) => {
        const m = result.metrics.find((mm) => mm.label === label);
        return m ? m.score : 100;
      })
    );
  return out.sort((a, b) => minScore(a) - minScore(b));
}
