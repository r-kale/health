import { useEffect, useState, type CSSProperties } from "react";
import { Calendar } from "./components/Calendar";
import { DayView } from "./components/DayView";
import { RestBar, useRestTimer } from "./components/RestTimer";
import { SetupSheet } from "./components/SetupSheet";
import { paintValues } from "./data/groups";
import { isDay } from "./engine/days";
import { useStore } from "./state/store";
import type { Day } from "./types";

/** The open day lives in the address, so the phone's back gesture works. */
function useOpenDay(): [Day | null, (d: Day | null) => void] {
  const read = () => {
    const h = window.location.hash.slice(1);
    return isDay(h) ? h : null;
  };
  const [day, setDay] = useState<Day | null>(read);
  useEffect(() => {
    const on = () => {
      setDay(read());
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  return [
    day,
    (d) => {
      window.location.hash = d ?? "";
    },
  ];
}

export function App() {
  const { person, problem, settings } = useStore();
  const [day, openDay] = useOpenDay();
  const [setup, setSetup] = useState(false);
  const rest = useRestTimer();

  return (
    <div
      className={`app ${rest.endsAt != null ? "resting" : ""}`}
      style={paintValues(settings.colors) as CSSProperties}
    >
      {problem && <div className="problem" role="alert">{problem}</div>}
      {day ? (
        <DayView key={`${person.id}:${day}`} day={day} rest={rest} onBack={() => openDay(null)} />
      ) : (
        <Calendar onOpen={openDay} onSetup={() => setSetup(true)} />
      )}
      {setup && <SetupSheet rest={rest} onClose={() => setSetup(false)} />}
      <RestBar rest={rest} />
    </div>
  );
}
