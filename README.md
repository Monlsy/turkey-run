# Turkey Run — The Great Thanksgiving Escape

A turkey escape game for make.fun's [Make the best turkey escape game](https://make.fun/bounty/turkey-run-game-01) bounty.

[![bounty](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/Monlsy/turkey-run/rank.svg)](https://make.fun/bounty/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/Monlsy/turkey-run/reward.svg)](https://make.fun/bounty/turkey-run-game-01)

The farmer is coming and the oven is hot. Run 1500 metres to freedom through
three places — the farmyard, the barn and the kitchen — jumping fences and hay
bales, dodging falling carving knives, clearing the oven, and grabbing corn and
pie on the way. Stumble and the farmer closes in; get caught three times and
you are Thanksgiving dinner.

- **Run:** the turkey runs on its own. **SPACE / W / ↑** jump, **S / ↓** slide,
  **SHIFT / X** dash. **P** pauses, **M** mutes.
- **The farmer:** he chases from the left and closes in whenever the turkey
  stumbles. Three lives; a catch costs one and shoves him back.
- **Stages:** the farmyard, the barn (knives start falling), the kitchen (the
  oven, faster knives, a faster farmer). Reach 1500 m to escape.
- **Sound:** synthesized with WebAudio, no audio files.

Run it with `node serve.ts`, then open http://localhost:8080. Screenshots are
taken with `?shot=title|play|kitchen|end&seed=4242` (see `shots.json`).
