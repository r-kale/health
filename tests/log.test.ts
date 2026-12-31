import assert from "node:assert/strict";
import { test } from "node:test";
import { EXERCISE_BY_ID } from "../src/data/exercises.ts";
import { buildExport, readExport } from "../src/engine/exportFile.ts";
import {
  addSet, editSet, hasSets, isDone, lastSets, readNumber, skippedNames, suggestSet, trainedGroups,
} from "../src/engine/log.ts";
import { blankSettings } from "../src/engine/rotation.ts";
import type { Settings, Workout } from "../src/types.ts";

const DAY = "2027-03-16";
const at = (h: number, m: number) => new Date(2027, 2, 16, h, m).getTime();
const empty = (day = DAY): Workout => ({
  id: `p:${day}`, personId: "p", day, muscles: ["back", "arms"],
  planned: ["lat-pulldown", "machine-row", "seated-db-curl"],
  cycleIndex: 4, startedAt: at(18, 5), finishedAt: null, exercises: [],
});
const lat = EXERCISE_BY_ID["lat-pulldown"];
const set = (kg: number | null, reps = 12, t = at(18, 9)) => ({ at: t, kg, reps });

test("only ticked sets are in the log; the rest is listed as skipped", () => {
  const w = { ...addSet(empty(), lat, set(15)), finishedAt: at(18, 48) };
  assert.deepEqual(w.exercises.map((e) => [e.id, e.sets.length]), [["lat-pulldown", 1]]);
  assert.deepEqual(trainedGroups(w), ["back"]);
  assert.deepEqual(skippedNames(w), ["Chest-supported row machine", "Seated dumbbell curl"]);
});

test("a day is completed by Finish, or by being over with sets in it", () => {
  const w = addSet(empty(), lat, set(15));
  assert.equal(isDone(w, DAY), false);
  assert.equal(isDone({ ...w, finishedAt: 1 }, DAY), true);
  assert.equal(isDone(w, "2027-03-17"), true);
  assert.equal(isDone(empty(), "2027-03-17"), false);
});

test("sets can be corrected and removed", () => {
  const w = addSet(addSet(empty(), lat, set(15)), lat, set(20));
  assert.equal(editSet(w, lat.id, 1, { kg: 22.5, reps: 10 }).exercises[0].sets[1].kg, 22.5);
  assert.equal(editSet(w, lat.id, 0, null).exercises[0].sets.length, 1);
  assert.equal(hasSets(editSet(editSet(w, lat.id, 0, null), lat.id, 0, null)), false);
});

test("the first time has no weight, later sets follow last time or today", () => {
  assert.deepEqual(suggestSet([], []), { kg: null, reps: 12 });
  const last = [set(15), set(20, 10)];
  assert.deepEqual(suggestSet([], last), { kg: 15, reps: 12 });
  assert.deepEqual(suggestSet([set(15)], last), { kg: 20, reps: 10 });
  assert.deepEqual(suggestSet([set(17.5, 11)], last), { kg: 17.5, reps: 11 });
  assert.deepEqual(suggestSet([set(12)], []), { kg: 12, reps: 12 });
});

test("last time means the newest earlier workout with that exercise", () => {
  const a = { ...addSet(empty("2027-03-02"), lat, set(10)) };
  const b = { ...addSet(empty("2027-03-09"), lat, set(12)) };
  const c = addSet(empty(), EXERCISE_BY_ID["machine-row"], set(30));
  assert.equal(lastSets([b, c, a], lat.id, DAY)[0].kg, 12);
  assert.deepEqual(lastSets([b], lat.id, "2027-03-09"), []);
});

test("typed numbers take a comma or a point", () => {
  assert.equal(readNumber("12,5"), 12.5);
  assert.equal(readNumber(" 7.5 "), 7.5);
  for (const x of ["", "-", "1.2.3", "-5", "5kg", "1e3"]) assert.equal(readNumber(x), null, x);
});

const settings: Settings = {
  ...blankSettings("p"), perDay: 3, lacks: ["cables"], colors: { back: "#ef4444" },
  rotateWeeks: 6, rotateFrom: "2027-03-01", turns: { "high-row-machine": ["machine-row"] },
  since: { "high-row-machine": 1 }, picks: { back: ["high-row-machine"] }, dayMuscles: { [DAY]: ["back"] },
};

test("an export restores to the same log", () => {
  let w = addSet(empty(), lat, set(15));
  w = addSet(w, EXERCISE_BY_ID["push-up"], set(null, 8, at(18, 20)));
  w = { ...w, finishedAt: at(18, 48) };
  const old = { sessions: [{ id: "x" }] };
  const json = buildExport({ people: [{ id: "p", name: "Sam" }], settings: [settings], workouts: [w] }, old, new Date());
  const back = readExport(json);
  assert.deepEqual(back.workouts, [w]);
  assert.deepEqual(back.settings, [settings]);
  assert.deepEqual(back.people, [{ id: "p", name: "Sam" }]);
  assert.deepEqual(back.oldHistory, old);
});

test("a file from before the newer settings still restores", () => {
  const old = JSON.parse(buildExport({ people: [{ id: "p", name: "R" }], settings: [settings], workouts: [] }, null, new Date()));
  const s = old.people[0].settings;
  old.people[0].settings = { trainDays: s.trainDays, legsResting: false, picks: s.picks, dayMuscles: s.dayMuscles };
  assert.deepEqual(readExport(JSON.stringify(old)).settings, [
    { ...blankSettings("p"), legsResting: false, picks: s.picks, dayMuscles: s.dayMuscles },
  ]);
});

test("a workout past midnight keeps its order", () => {
  const late = new Date(2027, 2, 17, 0, 10).getTime();
  const w = { ...addSet({ ...empty(), startedAt: at(23, 50) }, lat, set(15, 12, late)), finishedAt: late };
  const back = readExport(buildExport({ people: [{ id: "p", name: "R" }], settings: [], workouts: [w] }, null, new Date()));
  assert.deepEqual(back.workouts, [w]);
});

test("a wrong or damaged file is refused whole", () => {
  for (const s of ["", "{}", "[]", '{"app":"gym-tracker","version":1}', '{"app":"other","version":1,"people":[]}']) {
    assert.throws(() => readExport(s), /not a Gym Tracker export/, s);
  }
  assert.throws(() => readExport('{"app":"gym-tracker","version":2,"people":[]}'), /newer version/);
  const good = JSON.parse(buildExport({ people: [{ id: "p", name: "R" }], settings: [], workouts: [addSet(empty(), lat, set(15))] }, null, new Date()));
  good.people[0].workouts[0].exercises[0].sets[0].reps = "12";
  assert.throws(() => readExport(JSON.stringify(good)), /not a Gym Tracker export/);
});
