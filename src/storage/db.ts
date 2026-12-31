import { openDB, type DBSchema } from "idb";
import type { Person, Settings, Workout } from "../types.ts";
import type { Snapshot } from "../engine/exportFile.ts";

// ---- The new log --------------------------------------------------------

interface LogDB extends DBSchema {
  people: { key: string; value: Person };
  settings: { key: string; value: Settings };
  workouts: { key: string; value: Workout; indexes: { byPerson: string } };
  meta: { key: string; value: string };
}

const opened = openDB<LogDB>("gym-log", 1, {
  upgrade(db) {
    db.createObjectStore("people", { keyPath: "id" });
    db.createObjectStore("settings", { keyPath: "personId" });
    db.createObjectStore("workouts", { keyPath: "id" }).createIndex("byPerson", "personId");
    db.createObjectStore("meta");
  },
});

export const db = {
  async people() {
    return (await opened).getAll("people");
  },
  async savePerson(p: Person) {
    await (await opened).put("people", p);
  },
  async deletePerson(id: string) {
    await (await opened).delete("people", id);
  },
  async currentId() {
    return (await (await opened).get("meta", "currentId")) ?? null;
  },
  async setCurrentId(id: string) {
    await (await opened).put("meta", id, "currentId");
  },
  async settings(personId: string) {
    return (await opened).get("settings", personId);
  },
  async saveSettings(s: Settings) {
    await (await opened).put("settings", s);
  },
  async workouts(personId: string) {
    return (await opened).getAllFromIndex("workouts", "byPerson", personId);
  },
  async saveWorkout(w: Workout) {
    await (await opened).put("workouts", w);
  },
  async deleteWorkout(id: string) {
    await (await opened).delete("workouts", id);
  },
  async snapshot(): Promise<Snapshot> {
    const d = await opened;
    return {
      people: await d.getAll("people"),
      settings: await d.getAll("settings"),
      workouts: await d.getAll("workouts"),
    };
  },
  /** Adds what is missing in one step. What is already here always wins. */
  async restore(snap: Snapshot): Promise<number> {
    const tx = (await opened).transaction(["people", "settings", "workouts"], "readwrite");
    let added = 0;
    const people = tx.objectStore("people");
    for (const p of snap.people) if (!(await people.getKey(p.id))) await people.put(p);
    const settings = tx.objectStore("settings");
    for (const s of snap.settings) if (!(await settings.getKey(s.personId))) await settings.put(s);
    const workouts = tx.objectStore("workouts");
    for (const w of snap.workouts) {
      if (await workouts.getKey(w.id)) continue;
      await workouts.put(w);
      added++;
    }
    await tx.done;
    return added;
  },
};
