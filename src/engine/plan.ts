import { DEFAULT_PICKS, EXERCISES, EXERCISE_BY_ID } from "../data/exercises.ts";
import type { Day, Exercise, Group, Settings, Workout } from "../types.ts";
import { addDays, fromDay } from "./days.ts";
import { hasSets, isDone, trainedGroups } from "./log.ts";

// ---- What each day is for ----------------------------------------------
// Pure functions. The plan is a rotation laid over the training days that are
// still to come. It moves on only when a workout happens, so a missed day
// needs no fixing: the same muscles come up on the next training day.

const RESTING_CYCLE: Group[][] = [
  ["chest", "arms"],
  ["back", "core"],
  ["shoulders", "arms"],
  ["chest", "core"],
  ["back", "arms"],
  ["shoulders", "core"],
];

const FULL_CYCLE: Group[][] = [
  ["chest", "arms"],
  ["legs", "core"],
  ["back", "arms"],
  ["shoulders", "core"],
];

export function cycleFor(settings: Settings): Group[][] {
  return settings.legsResting ? RESTING_CYCLE : FULL_CYCLE;
}

export interface DayPlan {
  muscles: Group[];
  cycleIndex: number | null;
}

const REST: DayPlan = { muscles: [], cycleIndex: null };

function nextCycleIndex(workouts: Workout[], length: number): number {
  let last: Workout | null = null;
  for (const w of workouts) {
    if (w.cycleIndex != null && hasSets(w) && (!last || w.day > last.day)) last = w;
  }
  return last?.cycleIndex != null ? (last.cycleIndex + 1) % length : 0;
}

/** Plans for today up to and including `until`. Rest days are left out. */
export function upcomingPlans(
  today: Day,
  until: Day,
  settings: Settings,
  workouts: Workout[]
): Map<Day, DayPlan> {
  const out = new Map<Day, DayPlan>();
  const cycle = cycleFor(settings);
  const taken = new Set(workouts.filter(hasSets).map((w) => w.day));
  let index = nextCycleIndex(workouts, cycle.length);
  for (let day = today; day <= until; day = addDays(day, 1)) {
    if (taken.has(day)) continue;
    const scheduled = settings.trainDays.includes(fromDay(day).getDay());
    const chosen = settings.dayMuscles[day];
    if (chosen) {
      const muscles = settings.legsResting ? chosen.filter((g) => g !== "legs") : chosen;
      if (!muscles.length) continue;
      // Adding core to a chest day is still the chest day. Swapping chest for
      // back is not, so chest comes up again on the next training day.
      const still = scheduled && muscles.includes(cycle[index][0]);
      out.set(day, { muscles, cycleIndex: still ? index : null });
      if (still) index = (index + 1) % cycle.length;
      continue;
    }
    if (!scheduled) continue;
    out.set(day, { muscles: cycle[index], cycleIndex: index });
    index = (index + 1) % cycle.length;
  }
  return out;
}

export function planForDay(
  day: Day,
  today: Day,
  settings: Settings,
  workouts: Workout[]
): DayPlan {
  if (day < today) return REST;
  return upcomingPlans(today, day, settings, workouts).get(day) ?? REST;
}

/** Colors for one calendar cell. */
export function cellGroups(workout: Workout | undefined, plan: DayPlan | undefined, today: Day): Group[] {
  if (workout && hasSets(workout)) {
    return isDone(workout, today) ? trainedGroups(workout) : workout.muscles;
  }
  return plan?.muscles ?? [];
}

// ---- Which exercises ----------------------------------------------------

/** Everything offered for a group right now. */
export function exercisesFor(group: Group, settings: Settings): Exercise[] {
  return EXERCISES.filter((e) => e.group === group && (!settings.legsResting || e.seated));
}

/** The exercises a group currently uses, always at least one if any fit. */
export function picksFor(group: Group, settings: Settings): string[] {
  const allowed = (ids: string[]) =>
    ids.filter((id) => {
      const e = EXERCISE_BY_ID[id];
      return e && e.group === group && (!settings.legsResting || e.seated);
    });
  const chosen = allowed(settings.picks[group] ?? []);
  return chosen.length ? chosen : allowed(DEFAULT_PICKS[group]);
}

export function exerciseIdsFor(muscles: Group[], settings: Settings): string[] {
  return muscles.flatMap((g) => picksFor(g, settings));
}
