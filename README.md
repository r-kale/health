# Gym Tracker

A calendar that tells you what to train today, and a log that fills itself as
you tick sets. It works offline and keeps the log on your phone.

## How it works

- **Calendar.** The home page. One color per muscle group, with the key at the
  top. A green line marks a completed day. Missed days stay plain.
- **Day.** Tap a date for its muscles, a body you can tap, the exercises, the
  equipment, a looping drawing of the movement and one line on posture.
- **Log.** Only a set you tick is saved, and it is saved the moment you tick it.
  Weights start empty and are then filled in from your last workout.
- **Rotation.** Muscles rotate over your training days. If you miss a day, the
  same muscles come up on the next one. Each exercise takes turns with up to two
  others that train the same movement, and they change every four weeks.
- **Setup.** Training days, muscles per day, gym equipment, exercise rotation,
  colors, rest length, people, export and restore, and a switch that hides leg
  work and standing exercises while your legs rest.

## The log

- It lives in the browser database `gym-log`, on the phone only.
- **Export** gives a readable JSON file. **Restore** adds what is missing and
  never changes a workout that is already there.
- The log from before this version stays in its own database, `gym-tracker`.
  Its weights are never used, and it is part of the export. Restoring a file can
  add old records that are missing, and never changes one that is there.

## Next

1. A copy of the log in a private GitHub repo
2. A 3D body, if a complete free one turns up

## Develop

```bash
npm install
npm run dev        # local dev server
npm run typecheck  # type checking
npm test           # rules for the plan and the log (Node 22.18 or newer)
npm run build      # production build (dist/)
```

## Where things are

- `src/data/` has the exercises, the muscle groups and the body drawing.
- `public/moves/` has the exercise drawings, named by exercise id and listed in
  `src/data/drawings.ts`. To replace one, save the new strip under the same
  name: start to finish from left to right, each picture 400 by 400, white
  lines on `#0f172a`. Set `frames` to the number of pictures, and say in
  `THIRD_PARTY.md` where it comes from.
- `src/engine/` has the rules, as pure functions: `plan.ts` decides what a day
  is for, `rotation.ts` which exercises it gets, `log.ts` holds the logging rules, `exportFile.ts` reads and writes the
  export.
- `src/storage/` has the new database (`db.ts`) and the old one (`legacy.ts`).
- `src/state/store.tsx` connects storage and rules to the screens.
- `src/components/` has the screens.

The body drawing is by ELABBASSI Hicham, under the MIT License. The exercise
drawings are adapted from Workout Guide by Bryl Lim and from Everkinetic, under
CC BY-SA 4.0, except four made by the owner of this app with Gemini. See
[THIRD_PARTY.md](THIRD_PARTY.md).
