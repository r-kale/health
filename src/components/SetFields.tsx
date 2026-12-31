import { readNumber } from "../engine/log";

export interface SetDraft {
  kg: string;
  reps: string;
}

export const toDraft = (s: { kg: number | null; reps: number }): SetDraft => ({
  kg: s.kg == null ? "" : String(s.kg),
  reps: String(s.reps),
});

/** The numbers to save, or null while something is missing or impossible. */
export function readDraft(d: SetDraft, bodyweight: boolean): { kg: number | null; reps: number } | null {
  const reps = readNumber(d.reps);
  if (reps == null || !Number.isInteger(reps) || reps < 1 || reps > 200) return null;
  if (bodyweight) return { kg: null, reps };
  const kg = readNumber(d.kg);
  if (kg == null || kg <= 0 || kg > 500) return null;
  return { kg, reps };
}

function Stepper({
  label,
  value,
  step,
  min,
  decimal,
  onChange,
}: {
  label: string;
  value: string;
  step: number;
  min: number;
  decimal?: boolean;
  onChange: (v: string) => void;
}) {
  const nudge = (dir: 1 | -1) => {
    const next = Math.max(min, (readNumber(value) ?? 0) + dir * step);
    onChange(String(+next.toFixed(2)));
  };
  return (
    <div className="stepper">
      <button aria-label={`Less ${label}`} onClick={() => nudge(-1)}>−</button>
      <label>
        <input
          inputMode={decimal ? "decimal" : "numeric"}
          value={value}
          placeholder="–"
          aria-label={label}
          onFocus={(e) => e.target.select()}
          onChange={(e) => onChange(e.target.value)}
        />
        <span>{label}</span>
      </label>
      <button aria-label={`More ${label}`} onClick={() => nudge(1)}>+</button>
    </div>
  );
}

export function SetFields({
  draft,
  bodyweight,
  step,
  onChange,
}: {
  draft: SetDraft;
  bodyweight: boolean;
  step: number;
  onChange: (d: SetDraft) => void;
}) {
  return (
    <div className="fields">
      {!bodyweight && (
        <Stepper label="kg" value={draft.kg} step={step} min={step} decimal onChange={(kg) => onChange({ ...draft, kg })} />
      )}
      <Stepper label="reps" value={draft.reps} step={1} min={1} onChange={(reps) => onChange({ ...draft, reps })} />
    </div>
  );
}
