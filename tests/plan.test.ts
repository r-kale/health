import assert from "node:assert/strict";
import { test } from "node:test";
import { EXERCISES, EXERCISE_BY_ID, DEFAULT_PICKS } from "../src/data/exercises.ts";
import { GROUPS, groupTitle } from "../src/data/groups.ts";
import { addSet } from "../src/engine/log.ts";
import { planForDay, upcomingPlans } from "../src/engine/plan.ts";
import { blankSettings, exercisesFor, picksFor } from "../src/engine/rotation.ts";
import type { Settings, Workout } from "../src/types.ts";

const settings = (over: Partial<Settings> = {}): Settings => ({
  ...blankSettings("p"), ...over,
});

const workout = (day: string, cycleIndex: number | null, exercise = "lat-pulldown"): Workout =>
  addSet(
    { id: `p:${day}`, personId: "p", day, muscles: ["back"], planned: [], cycleIndex, startedAt: 0, finishedAt: 1, exercises: [] },
    EXERCISE_BY_ID[exercise], { at: 0, kg: 10, reps: 12 }
  );

// 2 March 2027 is a Tuesday.
const TUE = "2027-03-02", FRI = "2027-03-05", TUE2 = "2027-03-09";

test("training days get the rotation in order, other days stay free", () => {
  const p = upcomingPlans("2027-03-01", "2027-03-12", settings(), []);
  assert.deepEqual([...p.keys()], [TUE, FRI, TUE2, "2027-03-12"]);
  assert.deepEqual([...p.values()].map((x) => x.cycleIndex), [0, 1, 2, 3]);
});

test("a missed day is not lost, its muscles move to the next training day", () => {
  const missed = planForDay(FRI, FRI, settings(), []);
  assert.deepEqual(missed.muscles, ["chest", "arms"]);
  assert.deepEqual(planForDay(TUE, FRI, settings(), []).muscles, []);
});

test("a workout moves the rotation on, and wraps around", () => {
  assert.equal(planForDay(FRI, "2027-03-03", settings(), [workout(TUE, 0)]).cycleIndex, 1);
  assert.equal(planForDay(FRI, "2027-03-03", settings(), [workout(TUE, 5)]).cycleIndex, 0);
});

test("a hand-picked day keeps its place in the rotation only if the main muscle stays", () => {
  const added = settings({ dayMuscles: { [TUE]: ["chest", "arms", "core"] } });
  assert.equal(planForDay(TUE, TUE, added, []).cycleIndex, 0);
  assert.equal(planForDay(FRI, TUE, added, []).cycleIndex, 1);
  const swapped = settings({ dayMuscles: { [TUE]: ["back"] } });
  assert.equal(planForDay(TUE, TUE, swapped, []).cycleIndex, null);
  assert.deepEqual(planForDay(FRI, TUE, swapped, []).muscles, ["chest", "arms"]);
});

test("an emptied day is a rest day", () => {
  assert.deepEqual(planForDay(TUE, TUE, settings({ dayMuscles: { [TUE]: [] } }), []).muscles, []);
});

test("while legs rest, no plan or list offers leg work or anything standing", () => {
  const s = settings({ dayMuscles: { [FRI]: ["legs", "back"] }, picks: { back: ["seated-cable-row"] } });
  for (const { muscles } of upcomingPlans(TUE, "2027-12-31", s, []).values()) {
    assert.ok(!muscles.includes("legs"));
  }
  assert.deepEqual(exercisesFor("legs", s), []);
  for (const g of GROUPS) {
    for (let block = 0; block < 6; block++) {
      for (const id of picksFor(g.id, s, block)) assert.ok(EXERCISE_BY_ID[id].seated, id);
    }
  }
  assert.deepEqual(picksFor("back", s, 0), ["machine-row"]);
});

test("legs come back when the switch is off", () => {
  const all = [...upcomingPlans(TUE, "2027-04-30", settings({ legsResting: false }), []).values()];
  assert.ok(all.some((p) => p.muscles.includes("legs")));
});

test("one, two or three muscles a day, and every muscle comes up", () => {
  for (const legsResting of [true, false]) {
    for (const perDay of [1, 2, 3]) {
      const days = [...upcomingPlans(TUE, "2027-06-30", settings({ perDay, legsResting }), []).values()];
      assert.ok(days.every((d) => d.muscles.length === perDay && new Set(d.muscles).size === perDay));
      assert.equal(new Set(days.flatMap((d) => d.muscles)).size, legsResting ? 5 : 6);
    }
  }
});

test("the exercise list is sound", () => {
  assert.equal(new Set(EXERCISES.map((e) => e.id)).size, EXERCISES.length);
  assert.ok(EXERCISES.every((e) => e.group !== "legs" || !e.seated));
  for (const g of GROUPS) {
    assert.ok(DEFAULT_PICKS[g.id].every((id) => EXERCISE_BY_ID[id]?.group === g.id));
  }
});

test("titles read like words", () => {
  assert.equal(groupTitle(["arms", "back"]), "Back and arms");
  assert.equal(groupTitle(["core", "chest", "back"]), "Chest, back and core");
  assert.equal(groupTitle([]), "Rest day");
});
