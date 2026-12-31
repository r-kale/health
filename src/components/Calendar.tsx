import { useMemo, useState } from "react";
import { GROUPS, groupTitle } from "../data/groups";
import { MONTHS, addDays, dayLabel, fromDay, toDay } from "../engine/days";
import { isDone } from "../engine/log";
import { cellGroups, upcomingPlans } from "../engine/plan";
import { useStore } from "../state/store";
import type { Day } from "../types";

const WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function Calendar({ onOpen, onSetup }: { onOpen: (d: Day) => void; onSetup: () => void }) {
  const { today, settings, workouts, workoutOn } = useStore();
  const [offset, setOffset] = useState(0);

  const t = fromDay(today);
  const first = new Date(t.getFullYear(), t.getMonth() + offset, 1, 12);
  const start = toDay(first);
  const length = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const end = addDays(start, length - 1);
  const lead = (first.getDay() + 6) % 7; // Monday first

  const plans = useMemo(
    () => upcomingPlans(today, end, settings, workouts),
    [today, end, settings, workouts]
  );

  return (
    <main className="page">
      <ul className="key" aria-label="Muscle colors">
        {GROUPS.map((g) => {
          const resting = g.id === "legs" && settings.legsResting;
          return (
            <li key={g.id} className={resting ? "muted" : undefined}>
              <i className={`dot ${resting ? "hollow" : ""}`} style={{ background: resting ? undefined : g.color }} />
              {g.label}
              {resting && " (resting)"}
            </li>
          );
        })}
      </ul>

      <div className="month">
        <h1>
          {MONTHS[first.getMonth()]} <span>{first.getFullYear()}</span>
        </h1>
        <div className="month-nav">
          <button className="icon" aria-label="Previous month" onClick={() => setOffset(offset - 1)}>‹</button>
          <button className="icon" aria-label="Next month" onClick={() => setOffset(offset + 1)}>›</button>
        </div>
      </div>

      <div className="cal">
        {WEEK.map((d) => (
          <span key={d} className="cal-dow" aria-label={d}>{d[0]}</span>
        ))}
        {Array.from({ length: lead }, (_, i) => <span key={`x${i}`} />)}
        {Array.from({ length }, (_, i) => {
          const day = addDays(start, i);
          const w = workoutOn(day);
          const done = w != null && isDone(w, today);
          const groups = cellGroups(w, plans.get(day), today);
          const says = [
            dayLabel(day),
            groupTitle(groups),
            done ? "completed" : day === today ? "today" : "",
          ];
          return (
            <button
              key={day}
              className={`cell ${groups.length ? "has" : ""} ${done ? "done" : ""} ${day === today ? "today" : ""}`}
              aria-label={says.filter(Boolean).join(", ")}
              onClick={() => onOpen(day)}
            >
              <span>{i + 1}</span>
              <span className="dots">
                {groups.map((g) => (
                  <i key={g} className="dot" style={{ background: GROUPS.find((x) => x.id === g)!.color }} />
                ))}
              </span>
            </button>
          );
        })}
      </div>

      <div className="legend muted">
        <span><i className="bar" /> Completed</span>
        <span><i className="box" /> Today</span>
        <button className="link" onClick={onSetup}>Setup</button>
      </div>
    </main>
  );
}
