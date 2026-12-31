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

/** "Back and arms", "Chest, back and core". */
export function groupTitle(groups: Group[]): string {
  const names = GROUPS.filter((g) => groups.includes(g.id)).map((g) => g.label);
  if (names.length === 0) return "Rest day";
  const words = names.map((n, i) => (i === 0 ? n : n.toLowerCase()));
  if (words.length === 1) return words[0];
  return `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`;
}
