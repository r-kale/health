import { useState } from "react";
import { EXERCISE_BY_ID } from "../data/exercises";
import { GROUPS, PALETTE, colorOf, paint, withColor } from "../data/groups";
import { KIT } from "../data/kit";
import { dayLabel } from "../engine/days";
import { MAX_TURNS, ROTATE_CHOICES, blockOf, exercisesFor, nextChange, slotsFor } from "../engine/rotation";
import { useStore } from "../state/store";
import type { Group } from "../types";
import { Sheet } from "./Sheet";
import { Thumb } from "./Moves";

// The parts of Setup that open on their own page.

/** What the gym has. Exercises that need something else are not offered. */
export function EquipmentPage({ onClose }: { onClose: () => void }) {
  const { settings, saveSettings } = useStore();
  const empty = GROUPS.filter(
    (g) => !(g.id === "legs" && settings.legsResting) && exercisesFor(g.id, settings).length === 0
  );
  return (
    <Sheet title="Gym equipment" onClose={onClose}>
      <p className="muted">Turn off what your gym does not have. You will only be offered what is left.</p>
      <div className="chips">
        {KIT.map((k) => {
          const on = !settings.lacks.includes(k.id);
          return (
            <button
              key={k.id}
              className={`chip ${on ? "on" : ""}`}
              aria-pressed={on}
              onClick={() =>
                void saveSettings({
                  lacks: on ? [...settings.lacks, k.id] : settings.lacks.filter((x) => x !== k.id),
                })
              }
            >
              {k.label}
            </button>
          );
        })}
      </div>
      {empty.length > 0 && (
        <p role="status">
          Nothing is left for {empty.map((g) => g.label.toLowerCase()).join(", ")}
          {settings.legsResting ? " while your legs rest" : ""}.
        </p>
      )}
    </Sheet>
  );
}

export function ColorsPage({ onClose }: { onClose: () => void }) {
  const { settings, saveSettings } = useStore();
  const [group, setGroup] = useState<Group>("chest");
  const current = colorOf(group, settings.colors);
  return (
    <Sheet title="Colors" onClose={onClose}>
      <p className="muted">Pick a muscle, then its color. Green stays for completed days.</p>
      <div className="chips">
        {GROUPS.map((g) => (
          <button key={g.id} className={`chip ${g.id === group ? "on" : ""}`} aria-pressed={g.id === group} onClick={() => setGroup(g.id)}>
            <i className="dot" style={{ background: paint(g.id) }} />
            {g.label}
          </button>
        ))}
      </div>
      <div className="swatches">
        {PALETTE.map((p) => (
          <button
            key={p.color}
            className="swatch"
            style={{ background: p.color }}
            aria-label={p.name}
            aria-pressed={p.color === current}
            onClick={() => void saveSettings({ colors: withColor(settings.colors, group, p.color) })}
          >
            {p.color === current && "✓"}
          </button>
        ))}
      </div>
      <button className="link" onClick={() => void saveSettings({ colors: {} })}>Back to the standard colors</button>
    </Sheet>
  );
}

export function RotationPage({ onClose }: { onClose: () => void }) {
  const { settings, setRotateWeeks, workouts, today } = useStore();
  const [editing, setEditing] = useState<{ group: Group; id: string } | null>(null);
  const block = blockOf(today, settings, workouts, today);
  const next = nextChange(settings, workouts, today);

  if (editing) return <TurnsPage {...editing} block={block} onClose={() => setEditing(null)} />;

  return (
    <Sheet title="Exercise rotation" onClose={onClose}>
      <p className="muted">
        Exercises change together, for variety. The weeks in between let you see your weights go up.
      </p>
      <div className="week four">
        {ROTATE_CHOICES.map((n) => (
          <button
            key={n}
            className={`chip ${n === settings.rotateWeeks ? "on" : ""}`}
            aria-pressed={n === settings.rotateWeeks}
            onClick={() => n !== settings.rotateWeeks && void setRotateWeeks(n)}
          >
            {n ? `${n} weeks` : "Never"}
          </button>
        ))}
      </div>
      {next && (
        <p>{workouts.length ? `Next change: ${dayLabel(next)}.` : "The weeks start with your first workout."}</p>
      )}
      {next &&
        GROUPS.filter((g) => !(g.id === "legs" && settings.legsResting)).map((g) => (
          <section key={g.id}>
            <h3>{g.label}</h3>
            <div className="options">
              {slotsFor(g.id, settings, block).map((slot) => (
                <button key={slot.now} className="option" onClick={() => setEditing({ group: g.id, id: slot.now })}>
                  <span>
                    <b>{EXERCISE_BY_ID[slot.now].name}</b>
                    <small>
                      {slot.turns.length > 1
                        ? `Then ${slot.turns.slice(1).map((id) => EXERCISE_BY_ID[id].name).join(", then ")}`
                        : "Stays the same"}
                    </small>
                  </span>
                  <span aria-hidden="true">›</span>
                </button>
              ))}
            </div>
          </section>
        ))}
    </Sheet>
  );
}

/** Up to two exercises that take turns with the one that is on now. */
function TurnsPage({ group, id, block, onClose }: { group: Group; id: string; block: number; onClose: () => void }) {
  const { settings, setTurns } = useStore();
  const slots = slotsFor(group, settings, block);
  const others = slots.find((s) => s.now === id)?.turns.slice(1) ?? [];
  const full = others.length >= MAX_TURNS - 1;
  const list = exercisesFor(group, settings).filter((e) => e.id !== id && !slots.some((s) => s.now === e.id));
  return (
    <Sheet title={EXERCISE_BY_ID[id].name} onClose={onClose}>
      <p className="muted">
        Takes turns with up to {MAX_TURNS - 1} others, in the order you tick them. Untick all to keep
        this one for good.
      </p>
      {list.length === 0 && <p>Nothing else fits your equipment and leg settings right now.</p>}
      <div className="options">
        {list.map((e) => {
          const at = others.indexOf(e.id);
          return (
            <button
              key={e.id}
              className={`option ${at >= 0 ? "on" : ""}`}
              aria-pressed={at >= 0}
              disabled={at < 0 && full}
              onClick={() => void setTurns(group, id, at >= 0 ? others.filter((x) => x !== e.id) : [...others, e.id])}
            >
              <Thumb id={e.id} />
              <span>
                <b>{e.name}</b>
                <small>{e.gear}</small>
              </span>
              {at >= 0 && <span className="tick">{at + 2}</span>}
            </button>
          );
        })}
      </div>
    </Sheet>
  );
}
