import type { Group } from "../types.ts";

/** Order used by the key, the chips and the dots. No green: that means done. */
export const GROUPS: { id: Group; label: string; color: string }[] = [
  { id: "chest", label: "Chest", color: "#38bdf8" },
  { id: "back", label: "Back", color: "#fb923c" },
  { id: "shoulders", label: "Shoulders", color: "#a78bfa" },
  { id: "arms", label: "Arms", color: "#f472b6" },
  { id: "core", label: "Core", color: "#facc15" },
  { id: "legs", label: "Legs", color: "#d6b892" },
];

export const GROUP_BY_ID = Object.fromEntries(GROUPS.map((g) => [g.id, g])) as Record<
  Group,
  (typeof GROUPS)[number]
>;

/** Colors to choose from in Setup. The standard ones come first. No greens. */
export const PALETTE: { name: string; color: string }[] = [
  { name: "Blue", color: "#38bdf8" },
  { name: "Orange", color: "#fb923c" },
  { name: "Purple", color: "#a78bfa" },
  { name: "Pink", color: "#f472b6" },
  { name: "Yellow", color: "#facc15" },
  { name: "Sand", color: "#d6b892" },
  { name: "Red", color: "#ef4444" },
  { name: "White", color: "#f1f5f9" },
  { name: "Deep blue", color: "#4f6df5" },
  { name: "Brown", color: "#a8693a" },
];

export type Colors = Partial<Record<Group, string>>;

export const colorOf = (g: Group, colors: Colors): string => colors[g] ?? GROUP_BY_ID[g].color;

/** Gives a group a color. If another group has it, the two trade places. */
export function withColor(colors: Colors, g: Group, color: string): Colors {
  const other = GROUPS.find((x) => x.id !== g && colorOf(x.id, colors) === color);
  return { ...colors, ...(other ? { [other.id]: colorOf(g, colors) } : {}), [g]: color };
}

/** What the screens paint with. The values are set once, on the app element. */
export const paint = (g: Group): string => `var(--g-${g})`;
export const paintValues = (colors: Colors): Record<string, string> =>
  Object.fromEntries(GROUPS.map((g) => [`--g-${g.id}`, colorOf(g.id, colors)]));

/** "Back and arms", "Chest, back and core". */
export function groupTitle(groups: Group[]): string {
  const names = GROUPS.filter((g) => groups.includes(g.id)).map((g) => g.label);
  if (names.length === 0) return "Rest day";
  const words = names.map((n, i) => (i === 0 ? n : n.toLowerCase()));
  if (words.length === 1) return words[0];
  return `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`;
}
