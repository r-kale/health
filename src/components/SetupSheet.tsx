import { useRef, useState } from "react";
import { KIT } from "../data/kit";
import { useStore } from "../state/store";
import { fmt, type RestApi } from "./RestTimer";
import { ColorsPage, EquipmentPage, RotationPage } from "./SetupPages";
import { Sheet } from "./Sheet";

const WEEK = [
  { d: 1, label: "Mon" },
  { d: 2, label: "Tue" },
  { d: 3, label: "Wed" },
  { d: 4, label: "Thu" },
  { d: 5, label: "Fri" },
  { d: 6, label: "Sat" },
  { d: 0, label: "Sun" },
];

/** Hands the file to the phone's share sheet, or downloads it. */
async function handOver(text: string, name: string): Promise<boolean> {
  const file = new File([text], name, { type: "application/json" });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return true;
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return false;
    }
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return true;
}

export function SetupSheet({ rest, onClose }: { rest: RestApi; onClose: () => void }) {
  const { today, settings, saveSettings, people, person, switchPerson, addPerson, exportText, restore } =
    useStore();
  const [note, setNote] = useState<string | null>(null);
  const [name, setName] = useState<string | null>(null);
  const [page, setPage] = useState<"equipment" | "rotation" | "colors" | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const toggleDay = (d: number) =>
    void saveSettings({
      trainDays: settings.trainDays.includes(d)
        ? settings.trainDays.filter((x) => x !== d)
        : [...settings.trainDays, d],
    });

  const doExport = async () => {
    try {
      if (await handOver(await exportText(), `gym-log-${today}.json`)) setNote("Export ready.");
    } catch {
      setNote("The export did not work. Nothing in your log changed.");
    }
  };

  const doRestore = async (file: File) => {
    try {
      const n = await restore(await file.text());
      setNote(n === 0 ? "Nothing new in that file." : `Added ${n} workout${n === 1 ? "" : "s"}.`);
    } catch (e) {
      setNote(e instanceof Error ? e.message : "That file could not be read.");
    }
  };

  if (page === "equipment") return <EquipmentPage onClose={() => setPage(null)} />;
  if (page === "rotation") return <RotationPage onClose={() => setPage(null)} />;
  if (page === "colors") return <ColorsPage onClose={() => setPage(null)} />;

  return (
    <Sheet title="Setup" onClose={onClose}>
      <h3>Training days</h3>
      <div className="week">
        {WEEK.map(({ d, label }) => {
          const on = settings.trainDays.includes(d);
          return (
            <button key={d} className={`chip ${on ? "on" : ""}`} aria-pressed={on} onClick={() => toggleDay(d)}>
              {label}
            </button>
          );
        })}
      </div>

      <h3>Muscles per day</h3>
      <div className="week three">
        {[1, 2, 3].map((n) => (
          <button key={n} className={`chip ${n === settings.perDay ? "on" : ""}`} aria-pressed={n === settings.perDay} onClick={() => void saveSettings({ perDay: n })}>
            {n}
          </button>
        ))}
      </div>

      <label className="switch">
        <span>
          <b>Rest my legs</b>
          <small>Hides leg work and standing exercises. Turn it off once your doctor clears you.</small>
        </span>
        <input
          type="checkbox"
          role="switch"
          checked={settings.legsResting}
          onChange={(e) => void saveSettings({ legsResting: e.target.checked })}
        />
      </label>

      <div className="line">
        <b>Rest between sets</b>
        <span className="inline">
          <button className="icon" aria-label="Shorter rest" onClick={() => rest.setDuration(rest.duration - 15)}>−</button>
          <span className="time">{fmt(rest.duration)}</span>
          <button className="icon" aria-label="Longer rest" onClick={() => rest.setDuration(rest.duration + 15)}>+</button>
        </span>
      </div>

      <div className="options rows">
        <button className="option" onClick={() => setPage("equipment")}>
          <span>
            <b>Gym equipment</b>
            <small>
              {settings.lacks.length
                ? `Without ${KIT.filter((k) => settings.lacks.includes(k.id)).map((k) => k.label.toLowerCase()).join(", ")}`
                : "Everything"}
            </small>
          </span>
          <span aria-hidden="true">›</span>
        </button>
        <button className="option" onClick={() => setPage("rotation")}>
          <span>
            <b>Exercise rotation</b>
            <small>{settings.rotateWeeks ? `New exercises every ${settings.rotateWeeks} weeks` : "Exercises stay the same"}</small>
          </span>
          <span aria-hidden="true">›</span>
        </button>
        <button className="option" onClick={() => setPage("colors")}>
          <span>
            <b>Colors</b>
            <small>{Object.keys(settings.colors).length ? "Your own" : "Standard"}</small>
          </span>
          <span aria-hidden="true">›</span>
        </button>
      </div>

      <h3>Who is training</h3>
      <div className="chips">
        {people.map((p) => (
          <button key={p.id} className={`chip ${p.id === person.id ? "on" : ""}`} aria-pressed={p.id === person.id} onClick={() => void switchPerson(p.id)}>
            {p.name}
          </button>
        ))}
        {name == null && <button className="link" onClick={() => setName("")}>Add someone</button>}
      </div>
      {name != null && (
        <form
          className="inline"
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) return;
            void addPerson(name);
            setName(null);
          }}
        >
          <input className="text" value={name} placeholder="Name" aria-label="Name" autoFocus onChange={(e) => setName(e.target.value)} />
          <button className="small" disabled={!name.trim()}>Add</button>
        </form>
      )}

      <h3>Your log</h3>
      <p className="muted">
        It lives on this phone only, so export it now and then. Your older history is kept and goes
        into the export too.
      </p>
      <div className="inline">
        <button className="small" onClick={() => void doExport()}>Export</button>
        <button className="small" onClick={() => fileRef.current?.click()}>Restore from a file</button>
      </div>
      {note && <p role="status">{note}</p>}
      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void doRestore(f);
          e.target.value = "";
        }}
      />

      <p className="credit">
        Body drawing:{" "}
        <a href="https://github.com/HichamELBSI/react-native-body-highlighter" target="_blank" rel="noreferrer">
          react-native-body-highlighter
        </a>
        , © 2022 ELABBASSI Hicham, MIT License.
      </p>
      <p className="credit">
        Exercise drawings:{" "}
        <a href="https://github.com/bryllim/workout-guide" target="_blank" rel="noreferrer">Workout Guide</a>
        , © 2026 Bryl Lim, based on{" "}
        <a href="https://github.com/everkinetic/data" target="_blank" rel="noreferrer">Everkinetic</a>
        , <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>.
        Changed here: the pictures are lined up and joined, the lines made equally thick, and some put
        together from parts. Four machines are drawn by the owner of this app with Gemini.
      </p>
    </Sheet>
  );
}
