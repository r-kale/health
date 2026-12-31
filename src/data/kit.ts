import type { Kit } from "../types.ts";

/** Gym equipment that can be switched off in Setup. */
export const KIT: { id: Kit; label: string }[] = [
  { id: "machines", label: "Machines" },
  { id: "cables", label: "Cable machine" },
  { id: "dumbbells", label: "Dumbbells" },
  { id: "bench", label: "Bench" },
  { id: "mat", label: "Mat" },
  { id: "back-bench", label: "Back extension bench" },
];
