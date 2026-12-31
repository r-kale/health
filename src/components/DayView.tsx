import { useMemo, useState } from "react";
import { EXERCISE_BY_ID } from "../data/exercises";
import { GROUPS, groupTitle } from "../data/groups";
import { clock, dayLabel } from "../engine/days";
import { TARGET_SETS, hasSets, isDone, setsOf, skippedNames, trainedGroups } from "../engine/log";
import { exerciseIdsFor, planForDay } from "../engine/plan";
import { useStore } from "../state/store";
import type { Day, Group } from "../types";
import { Body } from "./Body";
import { ExerciseCard } from "./ExerciseCard";
import { MusclePicker } from "./MusclePicker";
import type { RestApi } from "./RestTimer";

export function DayView({ day, rest, onBack }: { day: Day; rest: RestApi; onBack: () => void }) {
  const { today, settings, workouts, workoutOn, setMuscles, setPicks, setFinished } = useStore();
  const w = workoutOn(day);
  const done = w != null && isDone(w, today);
  const past = day < today;
  const isToday = day === today;
  const live = isToday && !done;
  const editable = !past && !done;

  const plan = useMemo(() => planForDay(day, today, settings, workouts), [day, today, settings, workouts]);
  const muscles: Group[] = w ? (done ? trainedGroups(w) : w.muscles) : plan.muscles;

  // Today and later show the plan; a finished or past day shows only the log.
  const ids = useMemo(() => {
    if (!w) return exerciseIdsFor(muscles, settings);
    const logged = w.exercises.map((e) => e.id);
    return done ? logged : [...w.planned, ...logged.filter((id) => !w.planned.includes(id))];
  }, [w, done, muscles, settings]);

  const [changing, setChanging] = useState(false);
  const [picker, setPicker] = useState<{ group: Group; replacing: string | null } | null>(null);
  // undefined = follow the workout; null = all closed by hand.
  const [opened, setOpened] = useState<string | null | undefined>(undefined);
  const nextUp = live ? ids.find((id) => setsOf(w, id).length < TARGET_SETS) ?? null : null;
  const open = opened === undefined ? nextUp : opened;

  const toggleMuscle = (g: Group) => {
    const next = muscles.includes(g) ? muscles.filter((x) => x !== g) : [...muscles, g];
    void setMuscles(day, GROUPS.map((x) => x.id).filter((x) => next.includes(x)));
  };

  const showChips = editable && (changing || muscles.length === 0);

  return (
    <main className="page">
      <div className="topline">
        <button className="link" onClick={onBack}>‹ Calendar</button>
        <span className="muted">{isToday ? `Today, ${dayLabel(day)}` : dayLabel(day)}</span>
      </div>

      <div className="title">
        <h1>{past && !w ? "No workout" : groupTitle(muscles)}</h1>
        {editable && muscles.length > 0 && (
          <button className="link" onClick={() => setChanging(!changing)}>{changing ? "Done" : "Change"}</button>
        )}
      </div>

      {done && w && (
        <p className="done-line">
          Completed, {clock(w.startedAt)} to{" "}
          {clock(w.finishedAt ?? Math.max(...w.exercises.flatMap((e) => e.sets.map((s) => s.at))))}
        </p>
      )}

      {showChips && (
        <>
          {muscles.length === 0 && <p className="muted">Pick muscles if you want to train this day.</p>}
          <div className="chips">
            {GROUPS.map((g) => {
              const on = muscles.includes(g.id);
              const resting = g.id === "legs" && settings.legsResting;
              return (
                <button key={g.id} className={`chip ${on ? "on" : ""}`} aria-pressed={on} disabled={resting} onClick={() => toggleMuscle(g.id)}>
                  <i className="dot" style={{ background: g.color }} />
                  {g.label}
                </button>
              );
            })}
          </div>
        </>
      )}

      {muscles.length > 0 && (
        <>
          <Body
            active={muscles}
            legsResting={settings.legsResting}
            onPick={(g) => editable && setPicker({ group: g, replacing: null })}
          />
          {editable && <p className="muted center-text">Tap a muscle to choose its exercises.</p>}
        </>
      )}

      {ids.map((id) => (
        <ExerciseCard
          key={id}
          id={id}
          day={day}
          open={open === id}
          live={live}
          swappable={editable}
          onToggle={() => setOpened(open === id ? null : id)}
          onSwap={() => setPicker({ group: EXERCISE_BY_ID[id].group, replacing: id })}
          onLogged={(n) => {
            rest.start();
            // After the last planned set, move on to the next exercise.
            setOpened(n === TARGET_SETS ? undefined : id);
          }}
        />
      ))}

      {done && w && skippedNames(w).length > 0 && (
        <p className="muted">Skipped: {skippedNames(w).join(", ")}</p>
      )}

      {live && w && hasSets(w) && (
        <button
          className="finish"
          onClick={() => {
            rest.skip();
            void setFinished(true);
          }}
        >
          Finish workout
        </button>
      )}
      {isToday && done && (
        <button className="link center-text" onClick={() => void setFinished(false)}>Add more sets</button>
      )}

      {picker && (
        <MusclePicker
          group={picker.group}
          replacing={picker.replacing}
          onChange={(next) => {
            void setPicks(picker.group, next);
            if (!w && !muscles.includes(picker.group)) toggleMuscle(picker.group);
          }}
          onClose={() => setPicker(null)}
        />
      )}
    </main>
  );
}
