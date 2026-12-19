# Arms Race (working title)

Spore's cell stage, set in the real Cambrian, for adults. Swim, eat, steal parts, rebuild your body, outgrow what hunted you,
from 545 to 490 million years ago. No quiz, no mascot, no lesson screen.

Not a Technopuritan-universe game. It lives in this repo because the launchers, rules and tooling do.
It grew out of the kids' tablet game *Ten Million Babies*; art and animal list come from there. See `DESIGN.md`.

## Start it

- Double-click `Play Arms Race.bat`: the desktop game, full screen (F11 or Alt+Enter: window, Alt+F4: quit).
- `npm start`: the browser version on http://127.0.0.1:5201 (`npm start -- --quiet` does not open a browser).

## Check it

- `npm test`: the rules, played start to shore by bots (about a minute, files run side by side); `node tools/test-one.cjs giants answers` runs only those files.
- `node tools/walk.cjs`: every screen, real mouse, hidden muted browser, pictures into `notes/screens/`.
- `node tools/play.cjs web` and `node tools/play.cjs desktop`: the first 50 seconds in real time through each launch path, mouse and keyboard only, no cheats.
- `node tools/turns.cjs out.png anomalocaris,olenoides,me`: animals turning round, frame by frame. Look at it after any change to movement or drawing.
- `node tools/store-shots.cjs`: the Steam screenshots. `python tools/art/capsules.py "Name"`: the Steam pictures. Store text and status: `promo/STEAM-PAGE.md`.
- `node tools/trace.cjs omnidens 7`: what one giant does, frame by frame, in text.
- `node tools/fps.cjs`: frames a second in browser and desktop.

## Code

`src/data.ts` parts, animals, the eight stretches of time and their fourteen seas, answers, combinations, giants, beginnings. `src/sim.ts` every rule, no browser code. `src/draw.ts` the picture.
`src/editor.ts` the body editor. `src/main.ts` screens, input, saving. `src/keys.ts` the one key table. `src/pad.ts` the controller. `src/audio.ts` synthesized sound.
`tools/art/` draws animals, bodies and parts through the RFab image API (`looks.cjs` says what each looks like; `raw/` has the originals). `tools/icons.cjs` measures the part icons.
`tools/import-art.cjs` copied the art and its rigs from the RFab frontend; run again only if that art changes.

## Surface inventory

| Surface | Status |
|---|---|
| Title, with a live sea behind it | BUILT |
| New lineage: 9 real animals in three columns (carnivores, herbivores, omnivores) and 9 more, each opened by eating three of it in any run; 3 difficulties | BUILT |
| 8 stretches of time; six of them offer a choice of two real fossil sites (14 seas), each with its own animals, water and giant | BUILT |
| The sea answers how you play: 7 adaptations, 3 levels, shown in the water and in the editor | BUILT |
| Giants with four ways of fighting, a health bar, and an opening when they are spent | BUILT |
| 8 combinations of parts that do more together | BUILT |
| A line remembers 12 kinds of part; the longest unused is lost | BUILT |
| Eating, biting, dashing, spines, armor, venom, shock | BUILT |
| Parts from kills, carcasses and moults | BUILT |
| First generation is the real animal, with no parts on it; the first mating turns it into an oval in its own pattern | BUILT |
| Calling a mate, the body editor: 31 parts in 4 sizes on sockets, girth and length handles, copy, full refund | BUILT |
| Siblings that swim with you and take over when you die | BUILT |
| Growing, the camera pulling back, giants becoming food | BUILT |
| Set pieces: sinking carcass, algae bloom, Burgess mudslide, dead water rising | BUILT |
| Species card on a first kill (pauses; can be switched to a corner note) and species book kept across runs, 141 animals by era | BUILT |
| Pause, settings, every key remappable | BUILT |
| The shore: lineage timeline and ending by diet and body | BUILT |
| Save and continue, one slot | BUILT |
| Sound and music | BUILT, NOT HEARD by anyone yet |
| Controller: stick swims, buttons act, a stick-driven pointer works every menu and the editor | BUILT, tried with a faked pad only |
| Touch | MISSING |
| Next stage (Spore's creature stage, on land) | MISSING, not designed |
