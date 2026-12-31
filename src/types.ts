// ---- Domain types -------------------------------------------------------

/** The muscle groups. Each one has a color on the calendar and the body. */
export type Group = "chest" | "back" | "shoulders" | "arms" | "core" | "legs";

/** A local calendar day, "YYYY-MM-DD". */
export type Day = string;

/** Gym equipment, as chosen in Setup. */
export type Kit = "machines" | "cables" | "dumbbells" | "bench" | "mat" | "back-bench";

export interface Exercise {
  id: string;
  name: string;
  group: Group;
  /** What to look for on the gym floor. */
  gear: string;
  /** Equipment the gym must have for it. */
  needs: Kit[];
  /** The kind of movement. Exercises that share it take turns in the rotation. */
  move: string;
  /** One line on posture. */
  cue: string;
  /** Seated and supported, so it stays available while legs are resting. */
  seated: boolean;
  /** No weight to enter (push-ups, crunches). */
  bodyweight?: boolean;
  /** How far one tap of + or - moves the weight, in kg. */
  step: number;
}

/** A set that was ticked. Sets that were not ticked are never stored. */
export interface LoggedSet {
  /** When it was ticked (epoch ms). */
  at: number;
  /** null for bodyweight exercises. */
  kg: number | null;
  reps: number;
}

export interface LoggedExercise {
  id: string;
  name: string;
  gear: string;
  group: Group;
  sets: LoggedSet[];
}

/** One workout per person per day. It exists only once a set is ticked. */
export interface Workout {
  /** `${personId}:${day}` */
  id: string;
  personId: string;
  day: Day;
  /** Muscles the day was meant for. */
  muscles: Group[];
  /** Exercise ids the day was meant for. Those without sets were skipped. */
  planned: string[];
  /** Place in the rotation, or null when the muscles were hand-picked. */
  cycleIndex: number | null;
  startedAt: number;
  /** Set by "Finish". A past day with sets counts as completed without it. */
  finishedAt: number | null;
  exercises: LoggedExercise[];
}

export interface Settings {
  personId: string;
  /** Weekdays to train, 0 = Sunday … 6 = Saturday. */
  trainDays: number[];
  /** Hides leg work and anything done standing. */
  legsResting: boolean;
  /** Main muscles on a training day: 1, 2 or 3. */
  perDay: number;
  /** Equipment the gym does not have. */
  lacks: Kit[];
  /** Colors changed from the standard ones. */
  colors: Partial<Record<Group, string>>;
  /** Exercises change every this many weeks. 0 = never. */
  rotateWeeks: number;
  /** Counts the weeks from here instead of from the first workout. */
  rotateFrom: Day | null;
  /** Hand-picked turns for an exercise in `picks`, by its id. */
  turns: Record<string, string[]>;
  /** The rotation block in which an exercise in `picks` was chosen, if not the first. */
  since: Record<string, number>;
  /** Chosen exercises per group; a missing group uses the defaults. */
  picks: Partial<Record<Group, string[]>>;
  /** Muscles hand-picked for a single day. */
  dayMuscles: Record<Day, Group[]>;
}

export interface Person {
  id: string;
  name: string;
}
