# Arms Race (working title)

Spore's cell stage, set in the real Cambrian, for adults. Swim, eat, steal parts, rebuild your body, outgrow what hunted you,
from 545 to 490 million years ago. No quiz, no mascot, no lesson screen.

Not a Technopuritan-universe game. It lives in this repo because the launchers, rules and tooling do.
It grew out of the kids' tablet game *Ten Million Babies*; art and animal list come from there. See `DESIGN.md`.

## Start it

- Double-click `Play Arms Race.bat`: the desktop game, full screen (F11 or Alt+Enter: window, Alt+F4: quit).
- `npm start`: the browser version on http://127.0.0.1:5201 (`npm start -- --quiet` does not open a browser).

## Check it

- `npm test`: the rules, played start to shore by bots (about 15 s, files run side by side).
- `node tools/walk.cjs`: every screen, real mouse, hidden muted browser, pictures into `notes/screens/`.
- `node tools/play.cjs web` and `node tools/play.cjs desktop`: the first 50 seconds in real time through each launch path, mouse and keyboard only, no cheats.
- `node tools/fps.cjs`: frames a second in browser and desktop.

## Code

`src/data.ts` parts, animals, the eight stretches of time. `src/sim.ts` every rule, no browser code. `src/draw.ts` the picture.
`src/editor.ts` the body editor. `src/main.ts` screens, input, saving. `src/keys.ts` the one key table. `src/audio.ts` synthesized sound.
`tools/import-art.cjs` copied the art and its rigs from the RFab frontend; run again only if that art changes.

## Surface inventory

| Surface | Status |
|---|---|
| Title, with a live sea behind it | BUILT |
| New lineage: 5 bodies, 2 diets, 3 difficulties | BUILT |
| 8 stretches of time, each with its own sea, animals and apex | BUILT |
| Eating, biting, dashing, spines, armor, venom, shock | BUILT |
| Parts from kills, carcasses and moults | BUILT |
| Calling a mate, the body editor, full refund | BUILT |
| Siblings that swim with you and take over when you die | BUILT |
| Growing, the camera pulling back, giants becoming food | BUILT |
| Set pieces: sinking carcass, algae bloom, Burgess mudslide, dead water rising | BUILT |
| Field notes (what you have killed) | BUILT |
| Pause, settings, every key remappable | BUILT |
| The shore: lineage timeline and ending by diet and body | BUILT |
| Save and continue, one slot | BUILT |
| Sound and music | BUILT, NOT HEARD by anyone yet |
| Gamepad and touch | MISSING |
| Next stage (Spore's creature stage, on land) | MISSING, not designed |
