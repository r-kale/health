import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { DRAWINGS } from "../src/data/drawings.ts";
import { DEFAULT_PICKS, EXERCISES, EXERCISE_BY_ID } from "../src/data/exercises.ts";
import { GROUPS, PALETTE, colorOf, withColor } from "../src/data/groups.ts";
import { KIT } from "../src/data/kit.ts";
import { addDays } from "../src/engine/days.ts";
import { addSet } from "../src/engine/log.ts";
import {
  blankSettings, blockOf, changeWeeks, choose, chooseTurns, exercisesFor, nextChange, picksFor, slotsFor, withDefaults,
} from "../src/engine/rotation.ts";
import type { Settings, Workout } from "../src/types.ts";

const settings = (over: Partial<Settings> = {}): Settings => ({ ...blankSettings("p"), ...over });
const workout = (day: string): Workout =>
  addSet(
    { id: `p:${day}`, personId: "p", day, muscles: ["back"], planned: [], cycleIndex: 0, startedAt: 0, finishedAt: 1, exercises: [] },
    EXERCISE_BY_ID["lat-pulldown"], { at: 0, kg: 10, reps: 12 }
  );

// 2 March 2027 is a Tuesday, so the weeks count from Monday 1 March.
const log = [workout("2027-03-02")];
const TODAY = "2027-03-10";

test("exercises change on a Monday, every four weeks from the first workout", () => {
  const s = settings();
  assert.equal(blockOf("2027-03-28", s, log, TODAY), 0);
  assert.equal(blockOf("2027-03-29", s, log, TODAY), 1);
  assert.equal(blockOf("2027-04-26", s, log, TODAY), 2);
  assert.equal(nextChange(s, log, TODAY), "2027-03-29");
  assert.equal(blockOf("2028-01-01", settings({ rotateWeeks: 0 }), log, TODAY), 0);
  assert.equal(nextChange(settings({ rotateWeeks: 0 }), log, TODAY), null);
});

test("the first block has the standard exercises, the next ones their turns", () => {
  const s = settings();
  for (const g of GROUPS) if (g.id !== "legs") assert.deepEqual(picksFor(g.id, s, 0), DEFAULT_PICKS[g.id]);
  assert.deepEqual(picksFor("chest", s, 1), ["incline-press-machine", "pec-deck"]);
  assert.deepEqual(picksFor("chest", s, 2), DEFAULT_PICKS.chest);
  assert.deepEqual([0, 1, 2, 3].map((b) => picksFor("arms", s, b)[0]), [
    "seated-db-curl", "preacher-curl-machine", "seated-hammer-curl", "seated-db-curl",
  ]);
});

test("no exercise comes twice in one block, whatever the settings", () => {
  for (const legsResting of [true, false]) {
    for (const lacks of [[], ...KIT.map((k) => [k.id]), ["machines", "cables"], KIT.map((k) => k.id)] as Settings["lacks"][]) {
      const s = settings({ legsResting, lacks });
      for (const g of GROUPS) {
        for (let b = 0; b < 7; b++) {
          const ids = picksFor(g.id, s, b);
          assert.equal(new Set(ids).size, ids.length);
          assert.equal(ids.length > 0, exercisesFor(g.id, s).length > 0, `${g.id} ${lacks}`);
          for (const id of ids) assert.ok(exercisesFor(g.id, s).some((e) => e.id === id), id);
        }
      }
    }
  }
});

test("equipment the gym lacks is not offered", () => {
  const s = settings({ legsResting: false, lacks: ["machines", "bench"] });
  assert.deepEqual(exercisesFor("chest", s).map((e) => e.id), ["cable-crossover", "push-up"]);
  assert.deepEqual(picksFor("chest", s, 0), ["push-up", "cable-crossover"]);
});

test("a swap in a later block shows at once and takes turns from there", () => {
  let s = settings({ legsResting: false });
  assert.equal(picksFor("chest", s, 1)[0], "incline-press-machine");
  s = { ...s, ...choose(s, "chest", 1, ["push-up", picksFor("chest", s, 1)[1]]) };
  assert.equal(picksFor("chest", s, 1)[0], "push-up");
  assert.notEqual(picksFor("chest", s, 2)[0], "push-up");
  assert.equal(picksFor("chest", s, 4)[0], "push-up");
});

test("adding and removing keeps the others as they are", () => {
  let s = settings();
  const now = picksFor("back", s, 1);
  s = { ...s, ...choose(s, "back", 1, [...now, "machine-row"]) };
  assert.deepEqual(picksFor("back", s, 1), [...now, "machine-row"]);
  s = { ...s, ...choose(s, "back", 1, now) };
  assert.deepEqual(picksFor("back", s, 1), now);
});

test("turns picked by hand are followed, and none means it stays", () => {
  let s = settings();
  s = { ...s, ...chooseTurns(s, "chest", 0, "chest-press-machine", []) };
  assert.deepEqual([0, 1, 2].map((b) => picksFor("chest", s, b)[0]), Array(3).fill("chest-press-machine"));
  s = { ...s, ...chooseTurns(s, "arms", 0, "seated-db-curl", ["incline-db-curl"]) };
  assert.deepEqual([0, 1, 2].map((b) => picksFor("arms", s, b)[0]), ["seated-db-curl", "incline-db-curl", "seated-db-curl"]);
  assert.deepEqual(slotsFor("arms", s, 1)[0].turns, ["incline-db-curl", "seated-db-curl"]);
});

test("changing the weeks keeps this week's exercises", () => {
  for (const weeks of [0, 6, 8]) {
    const s = settings();
    const today = "2027-04-01";
    const before = GROUPS.map((g) => picksFor(g.id, s, blockOf(today, s, log, today)));
    const t = { ...s, ...changeWeeks(s, log, today, weeks) };
    assert.equal(blockOf(today, t, log, today), 0);
    assert.deepEqual(GROUPS.map((g) => picksFor(g.id, t, 0)), before);
    if (weeks) assert.equal(nextChange(t, log, today), addDays("2027-03-29", weeks * 7));
  }
});

test("settings saved by the first version get the newer ones filled in", () => {
  const saved = { personId: "p", trainDays: [1], legsResting: false, picks: { back: ["machine-row"] }, dayMuscles: {} };
  const s = withDefaults("p", saved);
  assert.equal(s.perDay, 2);
  assert.deepEqual(s.trainDays, [1]);
  assert.deepEqual(picksFor("back", s, 0), ["machine-row"]);
});

test("two muscles never share a color", () => {
  const c = withColor({}, "chest", colorOf("back", {}));
  assert.equal(colorOf("back", c), colorOf("chest", {}));
  let all = {};
  for (const g of GROUPS) for (const p of PALETTE) {
    all = withColor(all, g.id, p.color);
    assert.equal(new Set(GROUPS.map((x) => colorOf(x.id, all))).size, GROUPS.length);
  }
});

test("every exercise has a drawing", () => {
  assert.deepEqual(EXERCISES.filter((e) => !DRAWINGS[e.id]).map((e) => e.id), []);
});

test("every listed drawing is there, credited, and has its pictures", () => {
  const dir = new URL("../public/moves/", import.meta.url);
  for (const [id, d] of Object.entries(DRAWINGS)) {
    assert.ok(EXERCISES.some((e) => e.id === id), id);
    assert.ok(existsSync(new URL(`${id}.svg`, dir)), id);
    const svg = readFileSync(new URL(`${id}.svg`, dir), "utf8");
    assert.ok(svg.includes(`viewBox="0 0 ${400 * d!.frames} 400"`), id);
    assert.ok(svg.includes("CC BY-SA 4.0") || svg.includes("Made by the owner of this app"), id);
  }
  assert.equal(readdirSync(dir).length, Object.keys(DRAWINGS).length);
});
