import { useRef, useState, type MutableRefObject } from "react";
import { EXERCISE_BY_ID } from "../data/exercises";
import { paint } from "../data/groups";
import { TARGET_SETS, lastSets, setLabel, setsOf, suggestSet } from "../engine/log";
import { useStore } from "../state/store";
import type { Day, Exercise } from "../types";
import { Moves } from "./Moves";
import { SetFields, readDraft, toDraft, type SetDraft } from "./SetFields";
import { Sheet } from "./Sheet";

interface Props {
  id: string;
  day: Day;
  open: boolean;
  /** Sets can be ticked (today, not finished). */
  live: boolean;
  /** Can be swapped (today or later, not finished). */
  swappable: boolean;
  onToggle: () => void;
  onSwap: () => void;
  onLogged: (setsNow: number) => void;
}

export function ExerciseCard({ id, day, open, live, swappable, onToggle, onSwap, onLogged }: Props) {
  const { workoutOn, workouts, changeSet } = useStore();
  const [editing, setEditing] = useState<number | null>(null);
  const tried = useRef<Tried | null>(null);

  const logged = workoutOn(day)?.exercises.find((e) => e.id === id);
  const known: Exercise | undefined = EXERCISE_BY_ID[id];
  const name = known?.name ?? logged?.name ?? id;
  const group = known?.group ?? logged?.group;
  const sets = setsOf(workoutOn(day), id);
  const previous = lastSets(workouts, id, day);

  return (
    <section className={`ex ${open ? "open" : ""}`}>
      <button className="ex-head" aria-expanded={open} onClick={onToggle}>
        <i className="dot" style={{ background: group && paint(group) }} />
        <span>
          <b>{name}</b>
          <small>{known?.gear ?? logged?.gear}</small>
        </span>
        {sets.length > 0 && (
          <span className="count">{sets.length} {sets.length === 1 ? "set" : "sets"}</span>
        )}
      </button>

      {sets.length > 0 && (
        <div className="sets">
          {sets.map((s, i) => (
            <button key={i} className="set" aria-label={`Set ${i + 1}, ${setLabel(s)}, change`} onClick={() => setEditing(i)}>
              {setLabel(s)}
            </button>
          ))}
        </div>
      )}

      {open && (
        <div className="ex-body">
          {known && <Moves id={id} name={name} />}
          {known && <p className="cue">{known.cue}</p>}
          {previous.length > 0 && (
            <p className="muted">Last time: {previous.map(setLabel).join(", ")}</p>
          )}
          {live && known && (
            <Next key={sets.length} exercise={known} day={day} tried={tried} onLogged={onLogged} />
          )}
          {swappable && sets.length === 0 && (
            <button className="link" onClick={onSwap}>Swap exercise</button>
          )}
        </div>
      )}

      {editing != null && sets[editing] && (
        <EditSet
          title={`${name}, set ${editing + 1}`}
          draft={toDraft(sets[editing])}
          bodyweight={sets[editing].kg == null}
          step={known?.step ?? 2.5}
          onSave={(v) => {
            void changeSet(day, id, editing, v);
            setEditing(null);
          }}
          onClose={() => setEditing(null)}
        />
      )}
    </section>
  );
}

/** What was typed for a set, so it is still there if the phone could not save it. */
interface Tried {
  n: number;
  draft: SetDraft;
}

/** Weight, reps and the one button that logs the next set. */
function Next({
  exercise,
  day,
  tried,
  onLogged,
}: {
  exercise: Exercise;
  day: Day;
  tried: MutableRefObject<Tried | null>;
  onLogged: (n: number) => void;
}) {
  const { workoutOn, workouts, logSet } = useStore();
  const done = setsOf(workoutOn(day), exercise.id);
  const previous = lastSets(workouts, exercise.id, day);
  const bodyweight = !!exercise.bodyweight;
  const [draft, setDraft] = useState<SetDraft>(() =>
    tried.current?.n === done.length + 1 ? tried.current.draft : toDraft(suggestSet(done, previous))
  );
  const [busy, setBusy] = useState(false);
  const ready = readDraft(draft, bodyweight);
  const n = done.length + 1;

  const tick = async () => {
    if (!ready || busy) return;
    setBusy(true);
    tried.current = { n, draft };
    const ok = await logSet(exercise.id, ready.kg, ready.reps);
    if (ok) {
      tried.current = null;
      onLogged(n);
    } else setBusy(false);
  };

  return (
    <>
      {!bodyweight && done.length === 0 && previous.length === 0 && (
        <p className="hint">First time. Start light, with a weight you could lift about 15 times.</p>
      )}
      <SetFields draft={draft} bodyweight={bodyweight} step={exercise.step} onChange={setDraft} />
      <button className={`log ${n > TARGET_SETS ? "extra" : ""}`} disabled={!ready || busy} onClick={tick}>
        {n > TARGET_SETS ? `Log extra set ${n}` : `Log set ${n} of ${TARGET_SETS}`}
      </button>
    </>
  );
}

function EditSet({
  title,
  draft: initial,
  bodyweight,
  step,
  onSave,
  onClose,
}: {
  title: string;
  draft: SetDraft;
  bodyweight: boolean;
  step: number;
  onSave: (v: { kg: number | null; reps: number } | null) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState(initial);
  const ready = readDraft(draft, bodyweight);
  return (
    <Sheet title={title} onClose={onClose}>
      <SetFields draft={draft} bodyweight={bodyweight} step={step} onChange={setDraft} />
      <button className="log" disabled={!ready} onClick={() => ready && onSave(ready)}>Save change</button>
      <button className="link danger" onClick={() => onSave(null)}>Remove this set</button>
    </Sheet>
  );
}

