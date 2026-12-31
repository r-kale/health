import { DEFAULT_PICKS, EXERCISES, EXERCISE_BY_ID } from "../data/exercises.ts";
import { GROUPS } from "../data/groups.ts";
import type { Day, Exercise, Group, Settings, Workout } from "../types.ts";
import { addDays, daysBetween, mondayOf } from "./days.ts";
import { hasSets } from "./log.ts";

// ---- Which exercises a muscle gets --------------------------------------
// Each muscle has a few chosen exercises (`picks`). Each of those takes turns
// with up to two others that train the same movement, and all of them change
// together every few weeks. A period between two changes is a "block".

export const MAX_TURNS = 3;
/** Weeks offered in Setup. 0 = never. */
export const ROTATE_CHOICES = [0, 4, 6, 8];

/** Settings of someone new. Also fills what an older version did not save. */
export const blankSettings = (personId: string): Settings => ({
  personId,
  trainDays: [2, 5],
  legsResting: true,
  perDay: 2,
  lacks: [],
  colors: {},
  rotateWeeks: 4,
  rotateFrom: null,
  turns: {},
  since: {},
  picks: {},
  dayMuscles: {},
});

export const withDefaults = (personId: string, saved: Partial<Settings> | undefined): Settings => ({
  ...blankSettings(personId),
  ...saved,
  personId,
});

/** Can be done with the gym's equipment and the state of the legs. */
export function fits(e: Exercise, s: Settings): boolean {
  return (!s.legsResting || e.seated) && !e.needs.some((k) => s.lacks.includes(k));
}

/** Everything offered for a group right now. */
export function exercisesFor(group: Group, s: Settings): Exercise[] {
  return EXERCISES.filter((e) => e.group === group && fits(e, s));
}

// ---- Blocks ---------------------------------------------------------------

/** The Monday the weeks are counted from: the first workout, or a later change in Setup. */
function firstMonday(s: Settings, workouts: Workout[], today: Day): Day {
  const first = workouts.filter(hasSets).reduce((a, w) => (w.day < a ? w.day : a), today);
  return mondayOf(s.rotateFrom && s.rotateFrom > first ? s.rotateFrom : first);
}

export function blockOf(day: Day, s: Settings, workouts: Workout[], today: Day): number {
  if (!s.rotateWeeks) return 0;
  const days = daysBetween(firstMonday(s, workouts, today), day);
  return Math.max(0, Math.floor(days / (7 * s.rotateWeeks)));
}

/** The Monday on which exercises change next, or null if they never do. */
export function nextChange(s: Settings, workouts: Workout[], today: Day): Day | null {
  if (!s.rotateWeeks) return null;
  const next = blockOf(today, s, workouts, today) + 1;
  return addDays(firstMonday(s, workouts, today), next * 7 * s.rotateWeeks);
}

// ---- Turns ----------------------------------------------------------------

function heads(group: Group, s: Settings): string[] {
  const own = (s.picks[group] ?? []).filter((id) => EXERCISE_BY_ID[id]?.group === group);
  return own.length ? own : DEFAULT_PICKS[group];
}

/** The exercises that take turns in one place of the day, first turn first. */
function turnsOf(head: string, all: string[], s: Settings): string[] {
  const { group, move } = EXERCISE_BY_ID[head];
  const others =
    s.turns[head] ??
    EXERCISES.filter((e) => e.group === group && e.move === move && !all.includes(e.id)).map((e) => e.id);
  return [head, ...others]
    .filter((id, i, list) => list.indexOf(id) === i && EXERCISE_BY_ID[id] && fits(EXERCISE_BY_ID[id], s))
    .slice(0, MAX_TURNS);
}

export interface Slot {
  /** The entry in `picks`. */
  head: string;
  /** What it is in this block. */
  now: string;
  /** All turns, starting with the one that is on now. */
  turns: string[];
}

export function slotsFor(group: Group, s: Settings, block: number): Slot[] {
  const all = heads(group, s);
  const used = new Set<string>();
  const out: Slot[] = [];
  for (const head of all) {
    const turns = turnsOf(head, all, s);
    const at = turns.length ? mod(block - (s.since[head] ?? 0), turns.length) : 0;
    const order = [...turns.slice(at), ...turns.slice(0, at)];
    const now =
      order.find((id) => !used.has(id)) ??
      // Nothing of this kind fits, so take anything else for the muscle.
      exercisesFor(group, s).find((e) => !used.has(e.id) && !all.includes(e.id))?.id;
    if (!now) continue;
    used.add(now);
    out.push({ head, now, turns: [now, ...order.filter((id) => id !== now)] });
  }
  return out;
}

const mod = (a: number, n: number) => ((a % n) + n) % n;

/** The exercises a group has in a block. Empty only if nothing fits. */
export function picksFor(group: Group, s: Settings, block: number): string[] {
  return slotsFor(group, s, block).map((x) => x.now);
}

export function exerciseIdsFor(muscles: Group[], s: Settings, block: number): string[] {
  return muscles.flatMap((g) => picksFor(g, s, block));
}

// ---- Changes ----------------------------------------------------------------

type Choice = Pick<Settings, "picks" | "since" | "turns">;

/**
 * Makes `ids` the group's exercises in this block. Turns picked by hand stay
 * with their place, also when `ids` replaces one exercise by another.
 */
export function choose(s: Settings, group: Group, block: number, ids: string[]): Choice {
  const slots = slotsFor(group, s, block);
  const turns = { ...s.turns };
  const since = { ...s.since };
  const old = heads(group, s);
  for (const id of [...old, ...ids]) {
    delete turns[id];
    delete since[id];
  }
  ids.forEach((id, i) => {
    const slot = slots.find((x) => x.now === id) ?? (ids.length === slots.length ? slots[i] : undefined);
    if (slot && s.turns[slot.head]) {
      turns[id] = [...slot.turns.slice(1), ...s.turns[slot.head], slot.head]
        .filter((x, j, list) => x !== id && list.indexOf(x) === j)
        .slice(0, s.turns[slot.head].length);
    }
    if (block) since[id] = block;
  });
  return { picks: { ...s.picks, [group]: ids }, since, turns };
}

/** Sets by hand what takes turns with an exercise that is on in this block. */
export function chooseTurns(s: Settings, group: Group, block: number, id: string, others: string[]): Choice {
  const c = choose(s, group, block, picksFor(group, s, block));
  return { ...c, turns: { ...c.turns, [id]: others } };
}

/** A new length starts today, with the exercises that are on now. */
export function changeWeeks(s: Settings, workouts: Workout[], today: Day, weeks: number): Partial<Settings> {
  const block = blockOf(today, s, workouts, today);
  let next = s;
  if (block > 0) {
    for (const { id: g } of GROUPS) {
      const ids = picksFor(g, next, block);
      if (ids.length) next = { ...next, ...choose(next, g, block, ids) };
    }
  }
  return { picks: next.picks, turns: next.turns, since: {}, rotateWeeks: weeks, rotateFrom: today };
}
