# Evolution: Cambrian Explosion

Named by Collins on 2026-12-20. Until then it was called Arms Race: the folder, the save names and older notes still say so.

Spore's cell stage, set in the real Cambrian, for adults. Swim, eat, steal parts, rebuild your body, outgrow what hunted you,
from 545 to 445 million years ago (the Cambrian, then the Ordovician). No quiz, no mascot, no lesson screen.
Two ways to play: **Extinction** (the default, a roguelite: three eggs, a mutation to choose in every sea, about 25 minutes) and **Endless** (death never ends it).

Not a Technopuritan-universe game. It lives in this repo because the launchers, rules and tooling do.
It grew out of the kids' tablet game *Ten Million Babies*; art and animal list come from there. See `DESIGN.md`.

## Start it

- **The game as a player has it:** `Evolution Cambrian Explosion` on the Desktop or in the Start menu runs `release/Evolution Cambrian Explosion/Evolution Cambrian Explosion.exe` (the game's icon and name, only the built game inside; the same folder goes to Steam). Remake it after every round with `node tools/release.cjs` (it builds, packages and refreshes the shortcuts); it does not update itself from src.
- Double-click `Play Evolution Cambrian Explosion.bat`: the desktop game, full screen (F11 or Alt+Enter: window, Alt+F4: quit).
- `npm start`: the browser version on http://127.0.0.1:5201 (`npm start -- --quiet` does not open a browser).

## Check it

- `npm test`: the rules, played start to shore by bots (about a minute, files run side by side); `node tools/test-one.cjs giants answers` runs only those files.
- `node tools/deck.cjs [out] [w] [h]`: the screens a player meets most at the Steam Deck's 1280 x 800 (or the size given), pictures as `deck-*.jpg`.
- `node tools/stranger.cjs [minutes] [out]`: ten real-time minutes as a newcomer (intro, default animal); reports every stretch with nothing new, deaths and screens that held.
- `node tools/hatch.cjs [times] [watch|skip]`: time from the Hatch click to the draft on fresh profiles.
- `node tools/crossing.cjs [tier] [out]`: one crossing between seas at 4 frames a second; reports spans with no control and no new words.
- `node tools/walk.cjs`: every screen and every sea, real mouse, hidden muted browser, pictures into `notes/screens/` (about 35 s; name parts to run only those).
- `node tools/play.cjs web` and `node tools/play.cjs desktop`: the first 50 seconds in real time through each launch path, mouse and keyboard only, no cheats.
- `node tools/tune.cjs 16 1:1 9:1`: 16 whole Extinction runs by bots on ladder step 1 and on 9 (`step:care`). `node tools/tune.cjs worth 12 [keys]`: what each mutation and pair is worth by itself. Run both after touching a number in a mutation.
- `node tools/scars.cjs` captures a fresh bite, returning prey and the hunter before and after you outgrow it, then a hunter crossing wounded prey and a healed survivor waiting its turn.
- `node tools/life.cjs`: one animal at ease, at food, hunted and hurt, and the slow key.
- `node tools/stalk.cjs`: a stalk, a pounce and a hunter that looks away. `node tools/tune.cjs stalk`: hunting straight, dashing, by stalking and by creeping.
- `node tools/graze.cjs`: drift lines and full flow. `node tools/tune.cjs graze`: grazing beside hunting, by the bot; `node tools/tune.cjs eyes`: by a pilot who sees only the screen.
- `node tools/fear.cjs`: one hunter before and after you grow, and last sea's hunters in the next. `node tools/tune.cjs fear`: the share that hunts you or runs, sea by sea.
- `node tools/shoal.cjs`: a shoal, the shoal bursting, and two seconds later. Add `notes/screens 86-graze` to see a plant eater cut through it. `node tools/live.cjs`: what a player really sees, sea by sea. `node tools/tune.cjs crowd 8`: how often the screen is nearly empty.
- `node tools/feed.cjs`: food going in and down, and the brood new and grown. `node tools/seams.cjs [out]`: all 25 seas, photographed near where the backdrop repeats.
- `python tools/art/tile.py <in> <out> [name]`: makes a new backdrop repeat without a seam or a mirror. Every `bg_` of a sea needs it once.
- `node tools/shapes.cjs`: every shape, the editor wearing some, and a hunter's wind-up and rest. `node tools/tune.cjs reach`: how often each hunter's strike lands on a player who stands still and on one who steps aside.
- `node tools/parts.cjs`: every form on a body, every skin, every icon, as pages to look at. `node tools/years.cjs`: one sea in every kind of year.
- `node tools/turns.cjs out.png anomalocaris,olenoides,me`: animals turning round, frame by frame. Look at it after any change to movement or drawing.
- `node tools/store-shots.cjs`: the Steam screenshots. `python tools/art/capsules.py "Name"`: the Steam pictures. Store text and status: `promo/STEAM-PAGE.md`.
- `node tools/ages.cjs [out]`: the moves between ages as a player meets them, films and age screens included.
- `node tools/cell.cjs [out] [prefix]`: both deep stages played in real time at the game's own speed, a picture every 1.5 s, with the frame rate.
- `node tools/deep.cjs [out] [origin]`: the deep past as a player meets it, from the first death to the Cambrian. `node tools/ice.cjs [out]`: the ice waves. `node tools/terrors.cjs`: every terror.
- `node tools/art/films.cjs clips o_rna1 ...` and `cut o_rna ...`: the ten origin films.
- `node tools/art/voice.cjs` (`--check`, `--encode`, or line names such as `sea_burgess`): the narrator. All 251 lines (origins, seas, species, body plans) are written in that file; it makes only lines that are missing or whose words changed, into `public/voice/`.
- `node tools/trace.cjs omnidens 7`: what one giant does, frame by frame, in text.
- `node tools/fps.cjs`: frames a second in browser and desktop.

## Code

`src/data.ts` parts, animals, the eleven stretches of time and their 25 seas, answers, combinations, giants, beginnings. `src/shapes.ts` the outlines of a body (data). `src/forms.ts` the forms of the parts, skins and colors (data). `src/run.ts` mutations, pairs, conditions, ladder and deeds of the Extinction mode (data). `src/sim.ts` every rule, no browser code; `sim.run` is null in the endless game. `src/draw.ts` the picture.
`src/editor.ts` the body editor. `src/main.ts` screens, input, saving. `src/keys.ts` the one key table. `src/pad.ts` the controller. `src/audio.ts` synthesized sound.
`tools/art/` draws animals, bodies and parts through the RFab image API (`looks.cjs` says what each looks like; `raw/` has the originals). `tools/icons.cjs` measures the part icons.
`tools/art/layers.cjs` draws each sea's middle distance, floor, ice and the logo. `tools/art/mutations.cjs` draws the mutation cards. `tools/art/films.cjs` makes the three films in `public/film/` (stills, clips, cut).
`tools/import-art.cjs` copied the art and its rigs from the RFab frontend; run again only if that art changes.

## Surface inventory

| Surface | Status |
|---|---|
| Title, with a live sea behind it | BUILT |
| New lineage: 9 real animals in three columns (carnivores, herbivores, omnivores) and 9 more, each opened by eating three of it in any run; Extinction with its ladder, or Endless with 3 difficulties | BUILT |
| At sea choice, sweep the pointer over the right portrait to compare inherited changes. The DNA panel names an available build even with a large reserve. | BUILT |
| 11 stretches of time in two chapters, each a choice of two or three real fossil sites (25 seas), each with its own animals, water and giants | BUILT |
| Intro film at first launch (any key skips; "Watch the intro" on the title), a film between the chapters and one at the end | BUILT, NOT HEARD by anyone yet |
| Ice that comes down, a sea that drains away: water you cannot breathe from above | BUILT |
| The deep past: a first death plays the rewind; you choose one of 10 ideas of how life began, watch its film (any key skips), and play first life and the cell, with inventions at each division and things eaten that stay alive inside you; back in the Cambrian with them. Later lineages may start there (From the first life) | BUILT, sound not heard |
| The ice at the end of a run: waves of ice from above, dead water from below and starving hunters; a crack after each wave to leave by; waves lived through open four boons for every run (Unlocks screen) | BUILT |
| Four ages with their own parts: an animal gives only what its age has (the Ediacaran garden has no weapons to give); the sea choice marks parts new to an age in gold; crossing into an age plays its film the first time, then a screen of what has just evolved, with the fossil date of each | BUILT, film sound not heard |
| Terrors: five giant events (the pass, the maw, the arms, the stare, the chase), each with a way to beat it for a trophy part | BUILT |
| Every sea painted in layers: backdrop, middle distance, floor, out-of-focus front; light rays, caustics, shoals, drifting motes | BUILT |
| The sea answers how you play: 7 adaptations, 3 levels, shown in the water and in the editor | BUILT |
| Giants with five ways of fighting (the fifth throws out its arms and hauls you in), a health bar, and an opening when they are spent | BUILT |
| 12 combinations of parts that do more together | BUILT |
| A line remembers 15 kinds of part; the longest unused is lost | BUILT |
| Eating, biting, dashing, spines, armor, venom, shock | BUILT |
| Parts from kills, carcasses and moults | BUILT |
| First generation is the real animal, with no parts on it; the first mating turns it into an oval in its own pattern | BUILT |
| Calling a mate, the body editor: 43 parts in 4 sizes on sockets, girth and length handles, copy, full refund | BUILT. On short landscape screens page through parts and change forms under the animal. Hover a card to see its fit and remaining DNA. A turquoise + completes an organ pair now. Amber dots mean check sockets or DNA. Compare New, Active and Lost above the stat bars. Select an empty limb and hover a mouth, weapon or sense to try it at the tip. Click to fit. The row under the limb forms trades or resizes a tip. S and M show the net DNA change for each size. Pick Mouths, Weapons or Senses to browse by job. Arrows or the wheel turn pages of four named parts. The mounted part comes first in its group. Check with `node tools/pairs.cjs --limbs`. Check with `node tools/pairs.cjs` and `node tools/nest.cjs` after building. |
| Forms: 39 of the parts come in three forms at one price, chosen as pictures in the bar over a part; each gains and loses something | BUILT |
| Skins (24) and second colors (12), free; parts take the skin's color at the root and turn into the second color at the tip | BUILT |
| A body that reacts: eyes lean toward danger or food, mouths open for a bite, spines rise when hunted, wounds show on the skin, the young watch you | BUILT |
| Bite scars on your body and surviving swimmers, with two moving pointers, remaining health for returning prey and a turn for a third survivor when space opens | BUILT |
| Returning attacker identified among its own species, with a second cue when you outgrow it and a message on killing it | BUILT |
| Stalking: animals see ahead and poorly behind; a fan of light shows where the nearest one looks (red: a hunter); a surprise bite hits double and a clean kill leaves more meat | BUILT |
| Drift lines: algae gather in winding rows, one is always ahead of a plant eater; eating without a pause is "full flow" (faster, each mouthful pays more) | BUILT |
| Growing turns the tables: a hunter no bigger than you lets you be, a clearly smaller one runs if you can bite; last sea's hunters turn up small in the next | BUILT |
| Shoals: small swimmers travel together, burst when you or a hunter charges, close up again; when the water on the screen is empty one comes by | BUILT |
| Grazing in open water: dash through a sparkling shoal to scatter swimmers and expose plankton, then circle back to eat | BUILT |
| Feeding: a mouth pulls in what it can eat, the mouthful goes down the body as a swelling, mouthfuls in a row sound a rising note | BUILT |
| Young hatch small and grow up beside you | BUILT |
| Shapes: 9 outlines for the body, free, each gains and loses something; the handles still fatten or thin it | BUILT |
| Ordinary hunters draw back and glow before they strike; a dodge pays back breath, slows the water for an instant and leaves the hunter open | BUILT |
| The kind of year shows in the water (15 of the 18 kinds) | BUILT |
| Siblings that swim with you and take over when you die | BUILT |
| Growing, the camera pulling back, giants becoming food | BUILT |
| Set pieces: sinking carcass, algae bloom, Burgess mudslide, dead water rising | BUILT |
| Species card on a first kill (pauses; can be switched to a corner note) and species book kept across runs, 204 animals by era | BUILT |
| Pause, settings, every key remappable | BUILT |
| The shore (end of the Cambrian, then on into the Ordovician) and the ice (the end): lineage timeline and ending by diet and body | BUILT |
| Extinction mode: counted eggs shown above the health, an egg laid by the first brood of every sea, the line gone for good when they run out | BUILT |
| Choosing a mutation: 1 of 4 (60 in all, each with a gift and a price, 22 pairs), or look again for DNA, or let them pass for DNA; at birth, after every sea, every giant, every lost line | BUILT |
| Mutations that show on the body: 14 of the 60 | BUILT |
| A condition on every way on (17 besides an ordinary year), with its risk and its prize | BUILT |
| A lost line comes back wild in the sea where it died, in its own body, and can be eaten | BUILT |
| The ladder: Gentle, Fair, Hard 1 to 8, each opened by winning the one below | BUILT |
| The end of a line: its body in stone, what killed it, what it found; one click starts the next | BUILT |
| Mutations and lost lines page: what is found, how to find the rest, every line so far | BUILT |
| Save and continue, one slot for each way to play | BUILT |
| Sound and music | BUILT, NOT HEARD by anyone yet |
| The narrator (Dec 21 2026): a spoken line over each origin-of-life film (it runs on into the game), on entering each sea, the first time a species goes into the book (and when its card is opened from the book), and for each new body plan. One line at a time, the music steps back under it; Narrator slider in Settings (far left is off); silent with `?mute` | BUILT, words checked by transcript, NOT HEARD by anyone yet |
| Controller: stick swims, buttons act, a stick-driven pointer works every menu and the editor | BUILT, tried with a faked pad only |
| Touch | MISSING |
| Next stage (Spore's creature stage, on land) | MISSING, not designed |
