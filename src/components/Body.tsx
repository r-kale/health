import {
  BACK_OUTLINE,
  BACK_VIEWBOX,
  BODY_BACK,
  BODY_FRONT,
  FRONT_OUTLINE,
  FRONT_VIEWBOX,
  type BodyPart,
} from "../data/bodyPaths";
import { paint } from "../data/groups";
import type { Group } from "../types";

interface Props {
  /** Groups drawn in their color. The rest stay grey. */
  active: Group[];
  legsResting: boolean;
  onPick: (g: Group) => void;
  /** The greyed-out legs were tapped. */
  onResting: () => void;
}

function Side({
  label,
  viewBox,
  outline,
  parts,
  active,
  legsResting,
  onPick,
  onResting,
}: Props & { label: string; viewBox: string; outline: string; parts: BodyPart[] }) {
  return (
    <svg className="body-side" viewBox={viewBox} role="img" aria-label={label}>
      <path d={outline} fill="none" stroke="var(--line)" strokeWidth={4} />
      {parts.map((p, i) => {
        const g = p.group;
        const open = g != null && !(g === "legs" && legsResting);
        const fill =
          g == null
            ? "var(--body-plain)"
            : active.includes(g)
              ? paint(g)
              : open
                ? "var(--body-idle)"
                : "var(--body-plain)";
        return (
          <g
            key={i}
            fill={fill}
            className={open ? "tappable" : undefined}
            data-group={g ?? undefined}
            onClick={g == null ? undefined : open ? () => onPick(g) : onResting}
          >
            {p.paths.map((d, j) => (
              // The clear outline makes thin muscles easier to hit with a thumb.
              <path key={j} d={d} stroke="transparent" strokeWidth={open ? 22 : 0} />
            ))}
          </g>
        );
      })}
    </svg>
  );
}

/** Front and back of the body. Tap a muscle to see its exercises. */
export function Body(props: Props) {
  return (
    <div className="body">
      <Side {...props} label="Front of the body" viewBox={FRONT_VIEWBOX} outline={FRONT_OUTLINE} parts={BODY_FRONT} />
      <Side {...props} label="Back of the body" viewBox={BACK_VIEWBOX} outline={BACK_OUTLINE} parts={BODY_BACK} />
    </div>
  );
}
