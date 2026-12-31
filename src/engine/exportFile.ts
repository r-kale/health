import type { Day, Group, Person, Settings, Workout } from "../types.ts";
import { EXERCISES } from "../data/exercises.ts";
import { GROUPS, PALETTE } from "../data/groups.ts";
import { KIT } from "../data/kit.ts";
import { clock, fromDay, isDay } from "./days.ts";
import { ROTATE_CHOICES, blankSettings, withDefaults } from "./rotation.ts";
import { skippedNames, workoutId } from "./log.ts";

// ---- Export and restore -------------------------------------------------
// The file is meant to be read by a person as well as by the app.

const APP = "gym-tracker";
const VERSION = 1;

interface FileWorkout {
  workout: Day;
  muscles: Group[];
  started: string;
  finished: string | null;
  exercises: {
    id: string;
    name: string;
    equipment: string;
    muscle: Group;
    sets: { at: string; kg?: number; reps: number }[];
  }[];
  skipped: string[];
  planned: string[];
  rotation: number | null;
}

interface FilePerson {
  id: string;
  name: string;
  settings: Omit<Settings, "personId"> | null;
  workouts: FileWorkout[];
}

export interface ExportFile {
  app: string;
  version: number;
  exported: string;
  people: FilePerson[];
  /** The log from before this version, untouched. */
  oldHistory: unknown;
}

export interface Snapshot {
  people: Person[];
  settings: Settings[];
  workouts: Workout[];
}

function toFile(w: Workout): FileWorkout {
  return {
    workout: w.day,
    muscles: w.muscles,
    started: clock(w.startedAt),
    finished: w.finishedAt == null ? null : clock(w.finishedAt),
    exercises: w.exercises.map((e) => ({
      id: e.id,
      name: e.name,
      equipment: e.gear,
      muscle: e.group,
      sets: e.sets.map((s) => ({
        at: clock(s.at),
        ...(s.kg == null ? {} : { kg: s.kg }),
        reps: s.reps,
      })),
    })),
    skipped: skippedNames(w),
    planned: w.planned,
    rotation: w.cycleIndex,
  };
}

export function buildExport(snap: Snapshot, oldHistory: unknown, now: Date): string {
  const file: ExportFile = {
    app: APP,
    version: VERSION,
    exported: now.toISOString(),
    people: snap.people.map((p) => {
      const s = snap.settings.find((x) => x.personId === p.id);
      return {
        id: p.id,
        name: p.name,
        settings: s
          ? {
              ...withDefaults(p.id, s),
              personId: undefined,
            }
          : null,
        workouts: snap.workouts
          .filter((w) => w.personId === p.id)
          .sort((a, b) => (a.day < b.day ? -1 : 1))
          .map(toFile),
      };
    }),
    oldHistory,
  };
  return JSON.stringify(file, null, 2);
}

class BadFile extends Error {}
const bad = (): never => {
  throw new BadFile("That file is not a Gym Tracker export.");
};

const isObj = (x: unknown): x is Record<string, unknown> =>
  typeof x === "object" && x !== null && !Array.isArray(x);
const list = (x: unknown): unknown[] => (Array.isArray(x) ? x : bad());
const text = (x: unknown): string => (typeof x === "string" ? x : bad());
const num = (x: unknown): number =>
  typeof x === "number" && Number.isFinite(x) && x >= 0 ? x : bad();
const strings = (x: unknown): string[] => list(x).map(text);

const GROUP_IDS = new Set<string>(GROUPS.map((g) => g.id));
const group = (x: unknown): Group => (GROUP_IDS.has(text(x)) ? (x as Group) : bad());
const day = (x: unknown): Day => (isDay(text(x)) ? (x as Day) : bad());

/** "18:09" on a day, moved past midnight if it falls before the start. */
function timeOn(d: Day, hhmm: unknown, notBefore = 0): number {
  const m = /^(\d{2}):(\d{2})$/.exec(text(hhmm));
  if (!m) return bad();
  const t = fromDay(d);
  t.setHours(Number(m[1]), Number(m[2]), 0, 0);
  if (t.getTime() < notBefore) t.setDate(t.getDate() + 1);
  return t.getTime();
}

function fromFile(personId: string, x: unknown): Workout {
  if (!isObj(x)) return bad();
  const d = day(x.workout);
  const startedAt = timeOn(d, x.started);
  return {
    id: workoutId(personId, d),
    personId,
    day: d,
    muscles: list(x.muscles).map(group),
    planned: strings(x.planned),
    cycleIndex: x.rotation == null ? null : num(x.rotation),
    startedAt,
    finishedAt: x.finished == null ? null : timeOn(d, x.finished, startedAt),
    exercises: list(x.exercises).map((e) => {
      if (!isObj(e)) return bad();
      return {
        id: text(e.id),
        name: text(e.name),
        gear: text(e.equipment),
        group: group(e.muscle),
        sets: list(e.sets).map((s) => {
          if (!isObj(s)) return bad();
          return {
            at: timeOn(d, s.at, startedAt),
            kg: s.kg == null ? null : num(s.kg),
            reps: num(s.reps),
          };
        }),
      };
    }),
  };
}

function settingsFrom(personId: string, x: unknown): Settings | null {
  if (x == null) return null;
  if (!isObj(x) || !isObj(x.picks) || !isObj(x.dayMuscles)) return bad();
  const known = new Set(EXERCISES.map((e) => e.id));
  // Files from before these settings existed get the defaults.
  const blank = blankSettings(personId);
  const byExercise = <T>(v: unknown, read: (t: unknown) => T): Record<string, T> =>
    v == null
      ? {}
      : isObj(v)
        ? Object.fromEntries(Object.entries(v).filter(([id]) => known.has(id)).map(([id, t]) => [id, read(t)]))
        : bad();
  const weeks = x.rotateWeeks == null ? blank.rotateWeeks : num(x.rotateWeeks);
  return {
    personId,
    perDay: [1, 2, 3].find((n) => n === x.perDay) ?? blank.perDay,
    lacks: KIT.map((k) => k.id).filter((id) => x.lacks != null && list(x.lacks).includes(id)),
    colors: Object.fromEntries(
      Object.entries(x.colors == null ? {} : isObj(x.colors) ? x.colors : bad())
        .filter(([g, c]) => GROUP_IDS.has(g) && PALETTE.some((p) => p.color === c))
    ),
    rotateWeeks: ROTATE_CHOICES.includes(weeks) ? weeks : blank.rotateWeeks,
    rotateFrom: x.rotateFrom == null ? null : day(x.rotateFrom),
    turns: byExercise(x.turns, (ids) => strings(ids).filter((i) => known.has(i))),
    since: byExercise(x.since, (n) => Math.floor(num(n))),
    trainDays: list(x.trainDays).map(num).filter((n) => Number.isInteger(n) && n < 7),
    legsResting: x.legsResting !== false,
    picks: Object.fromEntries(
      Object.entries(x.picks).map(([g, ids]) => [group(g), strings(ids).filter((i) => known.has(i))])
    ),
    dayMuscles: Object.fromEntries(
      Object.entries(x.dayMuscles).map(([d, gs]) => [day(d), list(gs).map(group)])
    ),
  };
}

/** Checks the whole file before returning anything, so a restore is all or nothing. */
export function readExport(json: string): Snapshot & { oldHistory: unknown } {
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    return bad();
  }
  if (!isObj(data) || data.app !== APP) return bad();
  if (data.version !== VERSION) {
    throw new BadFile("That export comes from a newer version of the app.");
  }
  const out: Snapshot & { oldHistory: unknown } = {
    people: [],
    settings: [],
    workouts: [],
    oldHistory: data.oldHistory ?? null,
  };
  for (const p of list(data.people)) {
    if (!isObj(p)) return bad();
    const id = text(p.id);
    out.people.push({ id, name: text(p.name) });
    const s = settingsFrom(id, p.settings);
    if (s) out.settings.push(s);
    out.workouts.push(...list(p.workouts).map((w) => fromFile(id, w)));
  }
  return out;
}
