import { GROUP_BY_ID, paint } from "../data/groups";
import { blockOf, exercisesFor, picksFor } from "../engine/rotation";
import { useStore } from "../state/store";
import type { Group } from "../types";
import { Thumb } from "./Moves";
import { Sheet } from "./Sheet";

/**
 * The exercises for one muscle group. With `replacing`, a tap swaps that
 * exercise and closes. Without it, taps add and remove.
 */
export function MusclePicker({
  group,
  replacing,
  onChange,
  onClose,
}: {
  group: Group;
  replacing: string | null;
  onChange: (ids: string[], swapped?: string) => void;
  onClose: () => void;
}) {
  const { settings, workouts, today } = useStore();
  const picks = picksFor(group, settings, blockOf(today, settings, workouts, today));
  const label = GROUP_BY_ID[group].label;

  const tap = (id: string) => {
    if (replacing) {
      const next = picks.includes(replacing) ? picks.map((p) => (p === replacing ? id : p)) : [...picks, id];
      onChange(next, replacing);
      onClose();
    } else {
      onChange(picks.includes(id) ? picks.filter((p) => p !== id) : [...picks, id]);
    }
  };

  const list = exercisesFor(group, settings).filter((e) => !replacing || !picks.includes(e.id));

  return (
    <Sheet title={replacing ? "Swap for" : label} onClose={onClose}>
      {settings.legsResting && (
        <p className="muted">Seated exercises only, while legs are resting.</p>
      )}
      {list.length === 0 && (
        <p>Nothing {replacing ? "else " : ""}fits your equipment and leg settings. You can change both in Setup.</p>
      )}
      <div className="options">
        {list.map((e) => {
          const on = !replacing && picks.includes(e.id);
          return (
            <button
              key={e.id}
              className={`option ${on ? "on" : ""}`}
              aria-pressed={replacing ? undefined : on}
              disabled={on && picks.length === 1}
              onClick={() => tap(e.id)}
            >
              <Thumb id={e.id} />
              <span>
                <b>{e.name}</b>
                <small>{e.gear}</small>
              </span>
              {on && <span className="tick" style={{ color: paint(group) }}>✓</span>}
            </button>
          );
        })}
      </div>
    </Sheet>
  );
}
