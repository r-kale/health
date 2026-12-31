import { openDB } from "idb";
import type { Person } from "../types.ts";

// ---- The log from before the calendar version ---------------------------
// It stays in its own database, at its own version, exactly as it was. This
// app only reads it: for the names of the people, and for the export. Keeping
// it separate also means the previous version of the app still opens.

const NAME = "gym-tracker";
const VERSION = 3;
const STORES = ["profiles", "equipment", "sessions", "rotation", "routine", "templates"];

function open() {
  return openDB(NAME, VERSION, {
    // Same steps as the previous version, for a phone that never had it.
    upgrade(db, oldVersion) {
      if (oldVersion < 1) {
        db.createObjectStore("profiles", { keyPath: "id" });
        db.createObjectStore("equipment", { keyPath: "id" }).createIndex("byProfile", "profileId");
        db.createObjectStore("sessions", { keyPath: "id" }).createIndex("byProfile", "profileId");
        db.createObjectStore("rotation", { keyPath: "profileId" });
        db.createObjectStore("meta");
      }
      if (oldVersion < 2) db.createObjectStore("routine", { keyPath: "profileId" });
      if (oldVersion < 3) db.createObjectStore("templates", { keyPath: "id" });
    },
  });
}

export async function legacyPeople(): Promise<{ people: Person[]; currentId: string | null }> {
  const db = await open();
  try {
    const profiles = (await db.getAll("profiles")) as Person[];
    const currentId = ((await db.get("meta", "currentProfileId")) as string | undefined) ?? null;
    return { people: profiles.map(({ id, name }) => ({ id, name })), currentId };
  } finally {
    db.close();
  }
}

/** Everything in the old log, or null if there is none. */
export async function legacyDump(): Promise<Record<string, unknown[]> | null> {
  const db = await open();
  try {
    const out: Record<string, unknown[]> = {};
    for (const s of STORES) out[s] = await db.getAll(s);
    return out.profiles.length || out.sessions.length ? out : null;
  } finally {
    db.close();
  }
}

/** Puts back old records that are missing. Existing ones are never changed. */
export async function legacyRestore(dump: unknown): Promise<void> {
  if (typeof dump !== "object" || dump === null) return;
  const db = await open();
  try {
    const tx = db.transaction(STORES, "readwrite");
    for (const s of STORES) {
      const rows = (dump as Record<string, unknown>)[s];
      if (!Array.isArray(rows)) continue;
      const store = tx.objectStore(s);
      const key = store.keyPath as string;
      for (const row of rows as Record<string, IDBValidKey>[]) {
        if (row?.[key] != null && (await store.getKey(row[key])) === undefined) await store.put(row);
      }
    }
    await tx.done;
  } finally {
    db.close();
  }
}
