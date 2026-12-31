// ---- Posture drawings ---------------------------------------------------
// One strip per exercise in public/moves/<exercise id>.svg, start to finish
// from left to right. THIRD_PARTY.md says where each one comes from.

export interface Drawing {
  /** Pictures in the strip. */
  frames: 1 | 2 | 3;
  /** Said under the drawing when it differs from the exercise. */
  note?: string;
}

const three: Drawing = { frames: 3 };
const two: Drawing = { frames: 2 };

/** An exercise that is missing here has no drawing that really matches it. */
export const DRAWINGS: Record<string, Drawing | undefined> = {
  "chest-press-machine": three,
  "incline-press-machine": two,
  "pec-deck": three,
  "db-bench-press": three,
  "db-incline-press": three,
  "cable-crossover": three,
  "push-up": three,

  "lat-pulldown": three,
  "machine-row": three,
  "close-grip-pulldown": three,
  "high-row-machine": two,
  "seated-cable-row": three,
  "one-arm-db-row": three,
  "back-extension": three,

  "shoulder-press-machine": three,
  "seated-lateral-raise": two,
  "lateral-raise-machine": three,
  "reverse-pec-deck": two,
  "seated-db-press": three,
  "face-pull": three,

  "seated-db-curl": two,
  "triceps-machine": two,
  "incline-db-curl": three,
  "preacher-curl-machine": three,
  "seated-hammer-curl": two,
  "seated-overhead-triceps": three,
  "seated-dip-machine": two,
  "triceps-pushdown": three,
  "cable-curl": three,

  "ab-crunch-machine": two,
  "seated-cable-crunch": { frames: 2, note: "The bench is not drawn." },
  "cable-crunch": two,
  "pallof-press": two,
  crunch: { frames: 3, note: "Drawn with the feet up on a bench." },
  "dead-bug": three,

  "leg-press": three,
  "seated-leg-curl": three,
  "seated-calf-raise": three,
  "leg-extension": three,
  "goblet-squat": three,
  "db-romanian-deadlift": three,
  "glute-bridge": three,
};
