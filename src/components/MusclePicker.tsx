import { GROUP_BY_ID } from "../data/groups";
import { exercisesFor, picksFor } from "../engine/plan";
import { useStore } from "../state/store";
import type { Group } from "../types";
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
  onChange: (ids: string[]) => void;
  onClose: () => void;
}) {
  const { settings } = useStore();
  const picks = picksFor(group, settings);
  const label = GROUP_BY_ID[group].label;

  const tap = (id: string) => {
    if (replacing) {
      onChange(picks.map((p) => (p === replacing ? id : p)));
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
      {list.length === 0 && <p className="muted">Nothing else to swap to right now.</p>}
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
              <span>
                <b>{e.name}</b>
                <small>{e.gear}</small>
              </span>
              {on && <span className="tick" style={{ color: GROUP_BY_ID[group].color }}>✓</span>}
            </button>
          );
        })}
      </div>
    </Sheet>
  );
}
