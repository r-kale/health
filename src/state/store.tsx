import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { EXERCISE_BY_ID } from "../data/exercises.ts";
import { toDay } from "../engine/days.ts";
import { buildExport, readExport } from "../engine/exportFile.ts";
import { addSet, editSet, hasSets, workoutId } from "../engine/log.ts";
import { exerciseIdsFor, picksFor, planForDay } from "../engine/plan.ts";
import { db } from "../storage/db.ts";
import { legacyDump, legacyPeople, legacyRestore } from "../storage/legacy.ts";
import type { Day, Group, Person, Settings, Workout } from "../types.ts";

interface Store {
  today: Day;
  person: Person;
  people: Person[];
  settings: Settings;
  workouts: Workout[];
  workoutOn: (day: Day) => Workout | undefined;
  /** Shown when the phone refused to save. */
  problem: string | null;

  logSet: (exerciseId: string, kg: number | null, reps: number) => Promise<boolean>;
  changeSet: (
    day: Day,
    exerciseId: string,
    index: number,
    change: { kg: number | null; reps: number } | null
  ) => Promise<void>;
  setFinished: (finished: boolean) => Promise<void>;

  setMuscles: (day: Day, muscles: Group[]) => Promise<void>;
  setPicks: (group: Group, ids: string[]) => Promise<void>;
  saveSettings: (change: Partial<Settings>) => Promise<void>;

  addPerson: (name: string) => Promise<void>;
  switchPerson: (id: string) => Promise<void>;
  exportText: () => Promise<string>;
  /** Returns how many workouts were added. Throws with a readable message. */
  restore: (text: string) => Promise<number>;
}

const Ctx = createContext<Store | null>(null);

const blankSettings = (personId: string): Settings => ({
  personId,
  trainDays: [2, 5],
  legsResting: true,
  picks: {},
  dayMuscles: {},
});

const FIRST_NAME = "Me";
const STILL_TRAINING_MS = 60 * 60_000;

interface Loaded {
  people: Person[];
  person: Person;
  settings: Settings;
  workouts: Workout[];
}

async function loadPerson(people: Person[], id: string | null): Promise<Loaded> {
  const person = people.find((p) => p.id === id) ?? people[0];
  const [settings, workouts] = await Promise.all([db.settings(person.id), db.workouts(person.id)]);
  return { people, person, settings: settings ?? blankSettings(person.id), workouts };
}

async function firstLoad(): Promise<Loaded> {
  let people = await db.people();
  let currentId = await db.currentId();
  if (people.length === 0) {
    // First run: take over the names from the old log. Its workouts stay there.
    const old = await legacyPeople().catch(() => ({ people: [], currentId: null }));
    people = old.people.length ? old.people : [{ id: crypto.randomUUID(), name: FIRST_NAME }];
    currentId = old.currentId ?? people[0].id;
    for (const p of people) await db.savePerson(p);
    await db.setCurrentId(currentId);
  }
  return loadPerson(people, currentId);
}

// Shared, so React's double start in development creates one person, not two.
let loading: Promise<Loaded> | null = null;

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Loaded | null>(null);
  const [failed, setFailed] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [today, setToday] = useState<Day>(() => toDay(new Date()));

  // The newest data, for taps that land before React has drawn the last one.
  const now = useRef<Loaded | null>(null);
  const show = useCallback((d: Loaded) => {
    now.current = d;
    setData(d);
  }, []);

  useEffect(() => {
    loading ??= firstLoad();
    loading.then(show, () => setFailed(true));
  }, [show]);

  // The app can stay open overnight on a phone. A workout that runs past
  // midnight stays on the day it started.
  const todayRef = useRef(today);
  useEffect(() => {
    const check = () => {
      const w = now.current?.workouts.find((x) => x.day === todayRef.current);
      const last = Math.max(0, ...(w?.exercises.flatMap((e) => e.sets.map((s) => s.at)) ?? []));
      if (w && w.finishedAt == null && Date.now() - last < STILL_TRAINING_MS) return;
      todayRef.current = toDay(new Date());
      setToday(todayRef.current);
    };
    const id = setInterval(check, 60_000);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);

  /** Shows a change at once, and takes it back if the phone cannot save it. */
  const commit = useCallback(
    async (next: Loaded, undo: (d: Loaded) => Loaded, write: () => Promise<void>) => {
      show(next);
      try {
        await write();
        setProblem(null);
        return true;
      } catch {
        if (now.current) show(undo(now.current));
        setProblem("That was not saved. Check that your phone has free space, then try again.");
        return false;
      }
    },
    [show]
  );

  const putWorkout = useCallback(
    (w: Workout) => {
      const d = now.current!;
      const before = d.workouts.find((x) => x.id === w.id);
      const others = (l: Loaded) => l.workouts.filter((x) => x.id !== w.id);
      const keep = hasSets(w);
      return commit(
        { ...d, workouts: keep ? [...others(d), w] : others(d) },
        (l) => ({ ...l, workouts: before ? [...others(l), before] : others(l) }),
        () => (keep ? db.saveWorkout(w) : db.deleteWorkout(w.id))
      );
    },
    [commit]
  );

  const putSettings = useCallback(
    (change: Partial<Settings>) => {
      const d = now.current!;
      const settings = { ...d.settings, ...change };
      const before = d.settings;
      return commit({ ...d, settings }, (l) => ({ ...l, settings: before }), () =>
        db.saveSettings(settings)
      );
    },
    [commit]
  );

  const actions = useMemo(() => {
    const on = (day: Day) => now.current!.workouts.find((w) => w.day === day);

    return {
      async logSet(exerciseId: string, kg: number | null, reps: number) {
        const { person, settings, workouts } = now.current!;
        const e = EXERCISE_BY_ID[exerciseId];
        const at = Date.now();
        const day = todayRef.current;
        let w = on(day);
        if (!w) {
          const plan = planForDay(day, day, settings, workouts);
          w = {
            id: workoutId(person.id, day),
            personId: person.id,
            day,
            muscles: plan.muscles.length ? plan.muscles : [e.group],
            planned: exerciseIdsFor(plan.muscles, settings),
            cycleIndex: plan.cycleIndex,
            startedAt: at,
            finishedAt: null,
            exercises: [],
          };
          // Ask the browser not to clear the log when the phone runs low.
          void navigator.storage?.persist?.().catch(() => false);
        }
        return putWorkout(addSet(w, e, { at, kg, reps }));
      },

      async changeSet(
        day: Day,
        exerciseId: string,
        index: number,
        change: { kg: number | null; reps: number } | null
      ) {
        const w = on(day);
        if (w) await putWorkout(editSet(w, exerciseId, index, change));
      },

      async setFinished(finished: boolean) {
        const w = on(todayRef.current);
        if (w) await putWorkout({ ...w, finishedAt: finished ? Date.now() : null });
      },

      async setMuscles(day: Day, muscles: Group[]) {
        const w = on(day);
        if (w) {
          await putWorkout({
            ...w,
            muscles,
            planned: exerciseIdsFor(muscles, now.current!.settings),
          });
        } else {
          await putSettings({
            dayMuscles: { ...now.current!.settings.dayMuscles, [day]: muscles },
          });
        }
      },

      async setPicks(group: Group, ids: string[]) {
        const was = picksFor(group, now.current!.settings);
        const saved = await putSettings({ picks: { ...now.current!.settings.picks, [group]: ids } });
        const w = on(todayRef.current);
        if (saved && w && w.finishedAt == null) {
          // The group keeps its place in the day, so a swap stays where it was.
          const at = w.planned.findIndex((id) => was.includes(id));
          const planned = w.planned.filter((id) => !was.includes(id) && !ids.includes(id));
          planned.splice(at < 0 ? planned.length : at, 0, ...ids);
          const muscles = w.muscles.includes(group) ? w.muscles : [...w.muscles, group];
          await putWorkout({ ...w, muscles, planned });
        }
      },

      async saveSettings(change: Partial<Settings>) {
        await putSettings(change);
      },

      async addPerson(name: string) {
        const p: Person = { id: crypto.randomUUID(), name: name.trim() };
        await db.savePerson(p);
        await db.setCurrentId(p.id);
        show(await loadPerson(await db.people(), p.id));
      },

      async switchPerson(id: string) {
        await db.setCurrentId(id);
        show(await loadPerson(await db.people(), id));
      },

      async exportText() {
        return buildExport(await db.snapshot(), await legacyDump(), new Date());
      },

      async restore(text: string) {
        const file = readExport(text);
        const added = await db.restore(file);
        await legacyRestore(file.oldHistory);
        const { person, workouts } = now.current!;
        // On a new phone, go straight to the person in the file.
        const fresh = workouts.length === 0 && !file.people.some((p) => p.id === person.id);
        const target = fresh
          ? file.workouts[file.workouts.length - 1]?.personId ?? file.people[0]?.id ?? person.id
          : person.id;
        await db.setCurrentId(target);
        // The empty stand-in from the first run has done its job.
        if (target !== person.id && person.name === FIRST_NAME) await db.deletePerson(person.id);
        show(await loadPerson(await db.people(), target));
        return added;
      },
    };
  }, [putSettings, putWorkout, show]);

  const store = useMemo<Store | null>(
    () =>
      data && {
        ...data,
        ...actions,
        today,
        problem,
        workoutOn: (day: Day) => data.workouts.find((w) => w.day === day),
      },
    [data, actions, today, problem]
  );

  if (failed) {
    return (
      <div className="center">
        <h1>The log could not be opened</h1>
        <p className="muted">
          Private browsing blocks saving. Open the app from your home screen, then try again.
        </p>
      </div>
    );
  }
  if (!store) return <div className="center muted">Loading…</div>;
  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore must be used within StoreProvider");
  return s;
}
