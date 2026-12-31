import type { Day, Group, Settings, Workout } from "../types.ts";
import { addDays, fromDay } from "./days.ts";
import { hasSets, isDone, trainedGroups } from "./log.ts";

// ---- What each day is for ----------------------------------------------
// Pure functions. The plan is a rotation laid over the training days that are
// still to come. It moves on only when a workout happens, so a missed day
// needs no fixing: the same muscles come up on the next training day.

/** By number of main muscles a day. The first muscle of a day is its main one. */
const RESTING_CYCLES: Record<number, Group[][]> = {
  1: [["chest"], ["back"], ["shoulders"], ["arms"], ["core"]],
  2: [
    ["chest", "arms"],
    ["back", "core"],
    ["shoulders", "arms"],
    ["chest", "core"],
    ["back", "arms"],
    ["shoulders", "core"],
  ],
  3: [
    ["chest", "shoulders", "arms"],
    ["back", "arms", "core"],
    ["shoulders", "chest", "core"],
    ["back", "shoulders", "arms"],
  ],
};

const FULL_CYCLES: Record<number, Group[][]> = {
  1: [["chest"], ["legs"], ["back"], ["shoulders"], ["core"], ["arms"]],
  2: [
    ["chest", "arms"],
    ["legs", "core"],
    ["back", "arms"],
    ["shoulders", "core"],
  ],
  3: [
    ["chest", "shoulders", "arms"],
    ["legs", "back", "core"],
    ["shoulders", "chest", "arms"],
    ["back", "legs", "core"],
  ],
};

export function cycleFor(settings: Settings): Group[][] {
  const cycles = settings.legsResting ? RESTING_CYCLES : FULL_CYCLES;
  return cycles[settings.perDay] ?? cycles[2];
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
