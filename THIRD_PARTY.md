# Third-party work in this app

## Body drawing

The front and back body in `src/data/bodyPaths.ts` comes from
[react-native-body-highlighter](https://github.com/HichamELBSI/react-native-body-highlighter).

```
MIT License

Copyright (c) 2022 ELABBASSI Hicham

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Exercise drawings

Except for the four named at the end, the strips in `public/moves/` are adapted from
[Workout Guide](https://github.com/bryllim/workout-guide) (commit `aac5992`),
© 2026 Bryl Lim. It builds on
[Everkinetic](https://github.com/everkinetic/data). Both are licensed under
[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), and so are the
strips in this repository.

Changes made here:

- The two or three pictures of an exercise are lined up and joined into one
  strip, from start to finish.
- Lines were made thicker or thinner so they match within a strip.
- A dark background was added, and coordinates were rounded.
- Unusable pictures were left out: the second one of "Pallof Press". "Cable
  Crunch" mixes two exercises and was split into a seated and a kneeling one.
- `cable-crunch`: legs and upper body of two "Cable Crunch" pictures put
  together, the end position bent from the start, the cable redrawn.
- `ab-crunch-machine`: the body from "Cable Crunch" without its cable, the end
  position bent from the start, the machine drawn new.
- `seated-hammer-curl` and `seated-lateral-raise`: the upper bodies from "Hammer
  Curl" and "Lateral Raise" on seated legs from Everkinetic, see below.

These come straight from [Everkinetic](https://github.com/everkinetic/data),
CC BY-SA 4.0, joined into strips with the lines redrawn thicker:

- `seated-dip-machine`: "Tricep Dips using Machine".
- `seated-db-curl`: "Seated Bicep Curl with Dumbbell". Its legs are also used in
  `seated-hammer-curl` and `seated-lateral-raise`.

### Made by the owner of this app with Gemini

Split into two pictures each, with the lines redrawn thicker. No licence is
given for these four here.

- `reverse-pec-deck`
- `triceps-machine`: weight stack and grip simplified.
- `incline-press-machine`: a stray mark removed.
- `high-row-machine`: the machine behind the user was replaced by one in front,
  and the chest pad raised.
