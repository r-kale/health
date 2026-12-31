import type { Exercise, Group, Kit } from "../types.ts";

// ---- Exercise list ------------------------------------------------------
// Hand-picked and short on purpose. `seated` marks exercises done seated with
// support and without pushing through the feet. It decides what is offered
// while legs are resting; it is a filter, not medical advice.

const M = "Machine";
const C = "Cable machine";
const D = "Dumbbells";
const DB = "Dumbbells and bench";
const B = "Body weight";
const MAT = "Mat";
const BB = "Back extension bench";

const NEEDS: Record<string, Kit[]> = {
  [M]: ["machines"],
  [C]: ["cables"],
  [D]: ["dumbbells"],
  [DB]: ["dumbbells", "bench"],
  [B]: [],
  [MAT]: ["mat"],
  [BB]: ["back-bench"],
};

const ex = (
  group: Group,
  move: string,
  id: string,
  name: string,
  gear: string,
  seated: boolean,
  cue: string,
  extra: Partial<Exercise> = {}
): Exercise => ({ id, name, group, move, gear, needs: NEEDS[gear], seated, cue, step: gear === M || gear === C ? 2.5 : 1, ...extra });

export const EXERCISES: Exercise[] = [
  ex("chest", "press", "chest-press-machine", "Chest press machine", M, true, "Handles level with mid-chest. Shoulder blades back, press without locking the elbows."),
  ex("chest", "fly", "pec-deck", "Pec deck", M, true, "Back flat on the pad, elbows slightly bent. Bring the arms together slowly."),
  ex("chest", "press", "incline-press-machine", "Incline press machine", M, true, "Handles level with the upper chest. Keep your lower back on the pad."),
  ex("chest", "press", "db-bench-press", "Dumbbell bench press", DB, false, "Lower until the elbows are level with the bench, then press up and slightly in."),
  ex("chest", "press", "db-incline-press", "Incline dumbbell press", DB, false, "Bench at about 30 degrees. Wrists stay straight above the elbows."),
  ex("chest", "fly", "cable-crossover", "Cable crossover", C, false, "Small step forward, elbows softly bent. Hands meet in front of the chest."),
  ex("chest", "press", "push-up", "Push-up", B, false, "Body in one straight line. Elbows about 45 degrees from your sides.", { bodyweight: true }),

  ex("back", "pulldown", "lat-pulldown", "Lat pulldown", C, true, "Chest up. Pull the elbows down until the bar reaches the upper chest."),
  ex("back", "row", "machine-row", "Chest-supported row machine", M, true, "Chest stays on the pad. Pull the elbows back and squeeze the shoulder blades."),
  ex("back", "pulldown", "close-grip-pulldown", "Close-grip pulldown", C, true, "Palms facing each other. Pull to the upper chest without leaning back."),
  ex("back", "row", "high-row-machine", "High row machine", M, true, "Chest stays on the pad. Reach up fully, then drive the elbows down and back."),
  ex("back", "row", "seated-cable-row", "Seated cable row", C, false, "Knees soft, back tall. Pull to the waist without rocking."),
  ex("back", "row", "one-arm-db-row", "One-arm dumbbell row", DB, false, "Hand and knee on the bench, back flat. Pull the elbow towards the hip."),
  ex("back", "extension", "back-extension", "Back extension", BB, false, "Hinge at the hips and rise until the body is straight, not further.", { bodyweight: true }),

  ex("shoulders", "overhead", "shoulder-press-machine", "Shoulder press machine", M, true, "Handles start at ear height. Press up without arching the back."),
  ex("shoulders", "raise", "seated-lateral-raise", "Seated lateral raise", DB, true, "Slight bend in the elbows. Raise to shoulder height, lower slowly."),
  ex("shoulders", "raise", "lateral-raise-machine", "Lateral raise machine", M, true, "Pads against the outside of the arms. Lift to shoulder height, lower slowly."),
  ex("shoulders", "rear", "reverse-pec-deck", "Reverse pec deck", M, true, "Chest on the pad. Open the arms wide with the elbows slightly bent."),
  ex("shoulders", "overhead", "seated-db-press", "Seated dumbbell press", DB, true, "Back against the pad. Press from ear height until the arms are nearly straight."),
  ex("shoulders", "rear", "face-pull", "Face pull", C, false, "Rope at face height. Pull towards the forehead with the elbows high."),

  ex("arms", "curl", "seated-db-curl", "Seated dumbbell curl", DB, true, "Elbows stay by your sides. Lower all the way, slowly."),
  ex("arms", "triceps", "triceps-machine", "Triceps extension machine", M, true, "Upper arms stay on the pad. Straighten the elbows, return slowly."),
  ex("arms", "curl", "preacher-curl-machine", "Preacher curl machine", M, true, "Armpits against the top of the pad. Do not drop the weight at the bottom."),
  ex("arms", "curl", "seated-hammer-curl", "Seated hammer curl", DB, true, "Palms face each other the whole way."),
  ex("arms", "curl", "incline-db-curl", "Incline dumbbell curl", DB, true, "Back flat on the raised bench, arms hanging. Curl without moving the upper arms."),
  ex("arms", "triceps", "seated-overhead-triceps", "Seated overhead triceps extension", DB, true, "One dumbbell in both hands. Elbows point up and stay close to the head."),
  ex("arms", "triceps", "seated-dip-machine", "Seated dip machine", M, true, "Shoulders down. Push the handles until the elbows are nearly straight."),
  ex("arms", "triceps", "triceps-pushdown", "Triceps pushdown", C, false, "Elbows pinned to your sides. Only the forearms move."),
  ex("arms", "curl", "cable-curl", "Cable curl", C, false, "Stand tall, elbows still. Curl without swinging."),

  ex("core", "crunch", "ab-crunch-machine", "Ab crunch machine", M, true, "Curl the ribs towards the hips. Breathe out as you curl."),
  ex("core", "crunch", "seated-cable-crunch", "Seated cable crunch", C, true, "Sit with your back to the cable, rope beside the head. Curl down, do not pull with the arms."),
  ex("core", "crunch", "cable-crunch", "Kneeling cable crunch", C, false, "Hips stay still. Curl the elbows towards the thighs."),
  ex("core", "brace", "pallof-press", "Pallof press", C, false, "Stand side-on to the cable. Press straight out and resist the twist."),
  ex("core", "crunch", "crunch", "Crunch", MAT, false, "Lift only the shoulder blades. Lower back stays on the mat.", { bodyweight: true }),
  ex("core", "brace", "dead-bug", "Dead bug", MAT, false, "Lower back pressed down. Opposite arm and leg reach out slowly.", { bodyweight: true }),

  ex("legs", "knee", "leg-press", "Leg press", M, false, "Feet hip-width. Lower until the knees reach about 90 degrees, back on the pad.", { step: 5 }),
  ex("legs", "hip", "seated-leg-curl", "Seated leg curl", M, false, "Thigh pad snug. Pull the heels under you, return slowly."),
  ex("legs", "calf", "seated-calf-raise", "Seated calf raise", M, false, "Full stretch at the bottom, pause at the top."),
  ex("legs", "knee", "leg-extension", "Leg extension", M, false, "Knees in line with the hinge of the machine. Straighten without a jerk."),
  ex("legs", "knee", "goblet-squat", "Goblet squat", D, false, "Dumbbell at the chest. Sit between the hips with the heels down."),
  ex("legs", "hip", "db-romanian-deadlift", "Dumbbell Romanian deadlift", D, false, "Hips go back, back stays flat, knees soft."),
  ex("legs", "hip", "glute-bridge", "Glute bridge", MAT, false, "Push through the heels until the body is straight from knee to shoulder.", { bodyweight: true }),
];

export const EXERCISE_BY_ID: Record<string, Exercise> = Object.fromEntries(
  EXERCISES.map((e) => [e.id, e])
);

/** What each group starts with until it is changed in the day view. */
export const DEFAULT_PICKS: Record<Group, string[]> = {
  chest: ["chest-press-machine", "pec-deck"],
  back: ["lat-pulldown", "machine-row"],
  shoulders: ["shoulder-press-machine", "seated-lateral-raise"],
  arms: ["seated-db-curl", "triceps-machine"],
  core: ["ab-crunch-machine", "seated-cable-crunch"],
  legs: ["leg-press", "seated-leg-curl", "seated-calf-raise"],
};
