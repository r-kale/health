import { EXERCISE_BY_ID } from "../data/exercises.ts";
import { GROUPS } from "../data/groups.ts";
import type { Day, Exercise, Group, LoggedSet, Workout } from "../types.ts";

// ---- The log ------------------------------------------------------------
// One rule: a set is in the log because it was ticked. Nothing here ever adds
// a set, a weight or an exercise that was not.

export const TARGET_SETS = 3;
export const DEFAULT_REPS = 12;

export const workoutId = (personId: string, day: Day) => `${personId}:${day}`;

export function hasSets(w: Workout): boolean {
  return w.exercises.some((e) => e.sets.length > 0);
}

/** Completed: finished by hand, or the day is over and sets were ticked. */
export function isDone(w: Workout, today: Day): boolean {
  return hasSets(w) && (w.finishedAt != null || w.day < today);
}

/** Groups that really got sets, in key order. */
export function trainedGroups(w: Workout): Group[] {
  const got = new Set(w.exercises.filter((e) => e.sets.length).map((e) => e.group));
  return GROUPS.map((g) => g.id).filter((g) => got.has(g));
}

export function setsOf(w: Workout | undefined, exerciseId: string): LoggedSet[] {
  return w?.exercises.find((e) => e.id === exerciseId)?.sets ?? [];
}

/** Names of exercises that were planned and got no set. */
export function skippedNames(w: Workout): string[] {
  return w.planned
    .filter((id) => setsOf(w, id).length === 0)
    .map((id) => EXERCISE_BY_ID[id]?.name ?? id);
}

export function addSet(w: Workout, e: Exercise, set: LoggedSet): Workout {
  const has = w.exercises.some((x) => x.id === e.id);
  const exercises = has
    ? w.exercises.map((x) => (x.id === e.id ? { ...x, sets: [...x.sets, set] } : x))
    : [...w.exercises, { id: e.id, name: e.name, gear: e.gear, group: e.group, sets: [set] }];
  return { ...w, exercises, finishedAt: null };
}

export function editSet(
  w: Workout,
  exerciseId: string,
  index: number,
  change: { kg: number | null; reps: number } | null
): Workout {
  const exercises = w.exercises
    .map((x) => {
      if (x.id !== exerciseId) return x;
      const sets = change
        ? x.sets.map((s, i) => (i === index ? { ...s, ...change } : s))
        : x.sets.filter((_, i) => i !== index);
      return { ...x, sets };
    })
    .filter((x) => x.sets.length > 0);
  return { ...w, exercises };
}

/** The sets from the last earlier workout that had this exercise. */
export function lastSets(workouts: Workout[], exerciseId: string, before: Day): LoggedSet[] {
  let best: Workout | null = null;
  for (const w of workouts) {
    if (w.day < before && setsOf(w, exerciseId).length && (!best || w.day > best.day)) best = w;
  }
  return best ? setsOf(best, exerciseId) : [];
}

/**
 * What the next set starts from: the set just done today, else last time's
 * matching set, else no weight at all.
 */
export function suggestSet(
  done: LoggedSet[],
  previous: LoggedSet[]
): { kg: number | null; reps: number } {
  const lastTime = previous[Math.min(done.length, previous.length - 1)];
  const justNow = done[done.length - 1];
  // A changed weight today beats last time's numbers.
  const wasFollowing =
    !justNow || previous[Math.min(done.length - 1, previous.length - 1)]?.kg === justNow.kg;
  const from = lastTime && wasFollowing ? lastTime : justNow;
  return from ? { kg: from.kg, reps: from.reps } : { kg: null, reps: DEFAULT_REPS };
}

const trim = (n: number) => String(+n.toFixed(2));

export function setLabel(s: { kg: number | null; reps: number }): string {
  return s.kg == null ? `${s.reps} reps` : `${trim(s.kg)} kg × ${s.reps}`;
}

/** Reads a typed number, with a comma or a point. null if it is not one. */
export function readNumber(text: string): number | null {
  const t = text.trim().replace(",", ".");
  return /^\d+(\.\d+)?$|^\.\d+$/.test(t) ? Number(t) : null;
}
