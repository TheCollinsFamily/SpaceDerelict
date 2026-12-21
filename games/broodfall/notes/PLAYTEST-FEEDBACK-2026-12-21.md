# Playtest feedback, Dec 21 2026 (one tester, first report of a batch)

We checked each report against the code before we changed anything. Bruno kept the Marrow Tap unlimited.

| # | Report | Verdict | What was done |
|---|---|---|---|
| 1 | Phantom limbs after a sacrifice, some in the black off the map | Real. A withering limb is drawn at the screen point where it died, on the sim clock. Paused, it stood still at its first frame. After a turn of the view, that point was somewhere else on the board | `src/render/limbFx.ts`: a withering plays on real time, and a turn of the view ends it at once |
| 2 | A Marrow Tap milked many times breaks the game: the UI freezes, then the screen goes black | The unlimited tap is the design (DESIGN.md). The freeze was real: each bombard pip doubles reach, so 500 milkings gave a reach of 1e153 px. PixiJS draws a ring with 2.3 x sqrt(radius) points, and the reach ring hung the page | `BALANCE.maxReach` = 1024. At x64 every limb reaches across the largest board, so play does not change. Bruno: "keep it unlimited" |
| 3 | The letter field underlines words and gives no fix | Real | Spell check is off in the letter field, the intercom field and the codex search |
| 4 | Words cut off at the ends of some paragraphs in a letter | Real, in rfab.ai. Both cut lines were exactly 400 characters: the server cut every line there | rfab-backend `app/domain/broodfall/shipAi.js`: a letter line may run to 1,000 characters, and a long line ends at a sentence or a word |
| 5 | No way found to restore limb tissue, and the codex finds nothing | Real, but not a missing mechanic. Only a limb grown from an eaten Den or Brood Pit regrows. Both come from the Brood Womb, and the form was offered on landings without it | The form says how. The briefing offers it only where a Den or a Pit can come (`src/meta/feasible.ts`). The codex search finds both for "regenerate", "tissue" and "heal" |
| 6 | The fog has a hard edge | Real. Each smoke frame was cut off with alpha up to 36 of 255 at its border | The borders of the baked sheet fade to 0 (lossless). `tools/art/templates/board.mjs` `featherEdges` does the same at the next bake. The master is not on this PC |

## Measured

- A tap milked 10, 100 and 500 times on a bombard-pipped limb: reach x327,680, x4e32 and x1e153. The sim tick stays under 3 ms. The ring is the only part that hangs.
- Smoke frames: border alpha before, 0 to 36. After, 0 on every border of every frame.

## Played in the page (dev server, sound off)

- Paused, ate a lasher on the creep, turned the view. Before the fix, its sprite stood in the dark city. After it, no sprite stays.
- The pane was hidden and ran at 1 frame a second, so the withering was not watched at full speed.
- Not run: `npm start`, `Play Broodfall.bat` and `tools/shot-desktop.mjs`.

Tests: `tests/playtestDec21.test.ts`, `tests/sim.test.ts` (reach cap), `tests/codex.test.ts`, rfab-backend `tests/unit/broodfallShipAi.test.js`.
