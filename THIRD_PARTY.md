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

The strips in `public/moves/` are adapted from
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
