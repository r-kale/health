import { useState } from "react";
import { DRAWINGS } from "../data/drawings";

const url = (id: string) => `${import.meta.env.BASE_URL}moves/${id}.svg`;

/** The movement as a short loop. A tap holds it still. */
export function Moves({ id, name }: { id: string; name: string }) {
  const [held, setHeld] = useState(false);
  const [missing, setMissing] = useState(false);
  const drawing = DRAWINGS[id];

  if (!drawing) return <p className="no-drawing">No drawing for this exercise.</p>;
  if (missing) return <p className="no-drawing">The drawing did not load. It needs a connection the first time.</p>;

  const moves = drawing.frames > 1;
  const strip = (
    <span className="window">
      <img src={url(id)} alt={`${name}, ${moves ? "from start to finish" : "the position"}`} onError={() => setMissing(true)} />
    </span>
  );
  return (
    <figure className="moves">
      {moves ? (
        <button
          className={`reel of-${drawing.frames} ${held ? "held" : ""}`}
          aria-label={held ? "Play the movement" : "Hold the movement still"}
          onClick={() => setHeld(!held)}
        >
          {strip}
          <span className="reel-hint" aria-hidden="true">{held ? "Play" : "Pause"}</span>
        </button>
      ) : (
        <div className="reel">{strip}</div>
      )}
      {drawing.note && <figcaption>{drawing.note}</figcaption>}
    </figure>
  );
}

/** A small still for lists. Shows the end of the movement. */
export function Thumb({ id }: { id: string }) {
  return DRAWINGS[id] ? <img className="thumb" src={url(id)} alt="" loading="lazy" /> : <span className="thumb" />;
}
