export type LongVideoSegmentPlan = {
  index: number;
  /** Short label for humans */
  title: string;
  /** What happens in this beat */
  beat: string;
  /** Full Veo prompt (must include avatar continuity) */
  veoPrompt: string;
  /** Target length after trim (4–8; we use 6 per segment × 5 = 30s) */
  targetSeconds: number;
};

export type LongVideoPlanFile = {
  version: 1;
  title: string;
  overallTopic: string;
  /** One-line pitch for approval */
  logline: string;
  totalTargetSeconds: number;
  segmentCount: number;
  segments: LongVideoSegmentPlan[];
  negativePrompt: string;
  createdAt: string;
};
