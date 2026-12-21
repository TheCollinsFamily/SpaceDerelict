# Evolution: Cambrian Explosion — the hourly improvement run (started 2026-12-20, 22:00)

Collins (2026-12-20): "review the evolution the cambrian explosion game and think through how we can improve it and set a heart beat
for every hour with tasks like ui improvement, review other games like this and what people liked, polish between ages ... and start
by thinking of the other heartbeat tasks".

Game folder: `C:\Users\Merry\dev\space-derelict\games\arms-race` (README.md = how to run and check; DESIGN.md = every round so far).
Rounds 1 to 18 are in DESIGN.md and `notes/2026-12-*-personas-round-*.md`. Each hour of this run is the next round (19, 20, ...).

## What every hour does

1. Sync silently (`git fetch`, `git pull --rebase` in `C:\Users\Merry\dev\space-derelict`; a dirty tree is committed first, `git add -A`).
2. Read this file. Take the first task marked `[ ]`, mark it `[~] round N`.
3. Do it fully: change the code, then `npm test`, then the walk tools the task names (`node tools/walk.cjs`, `tools/ages.cjs`,
   `tools/fps.cjs` ...). Run ONE headless browser walk at a time (several at once froze this PC on Dec 14). Everything is muted:
   no sound plays on the computer. A sound is checked by rendering it offline and reading the numbers, never by listening.
   LOOK at every screenshot the change touches.
4. Write the round the way rounds 1-18 were written: a section in DESIGN.md, `notes/<date>-personas-round-N.md` (Spore fan, history
   reader, roguelite player, plus whoever the task needs), the README surface table brought up to date, and ONE page Collins can read:
   `notes/Evolution Cambrian Explosion round N.html` with before/after pictures and a plain verdict a change. Mark the task `[x]`, add a
   line to the Log below. Commit and push to main (`git add -A`).
5. A task too big for an hour is split here into parts, and the first part done.
6. When every task is `[x]`: run a fresh review (task 1 again with new eyes, the persona passes, the competitor list) and write the next
   tasks here from what it finds. Never stop on an empty list.
7. The heartbeat is stopped (`node C:/Users/Merry/dev/claude-deck/src/beat.js --stop`) only when Collins says stop.

Money: pictures and short films through the RFab API (default tier, every independent one at once) are fine; say the cost.
His alone: the Steam fee and anything published to Steam, and the name.

## Tasks, in order

- [x] round 19 **1. UI pass, every screen.** Run `tools/walk.cjs`, look at every screen as a new player at 1920x1080 AND Steam Deck 1280x800:
  the title, new lineage, sea choice, the mutation card, the editor, the HUD in a fight, the species card, pause, settings, the end of a
  line, the age screen. Write the worst problems (unreadable text, crowding, what is not explained, the eye not knowing where to look),
  fix the top three, shoot again.
- [ ] **2. What players loved in games like this.** In the browser, the real pages, never search snippets: Steam reviews (most helpful
  positive AND negative) of Everything is Crab, Sipho, Thrive, Spore, Feed and Grow: Fish, Maneater, Hungry Shark World, flOw,
  Ecco the Dolphin, Abzû, Cell to Singularity; one long review or forum thread each. A table: what they praised, what they hated, the
  one mechanic worth borrowing (a mechanic, never a copy). End with the five borrowings ranked, each added below as a task.
- [ ] **3. Polish between ages.** Walk `tools/ages.cjs` as a player: garden -> Cambrian -> arms race -> Ordovician, and the deep
  past -> Cambrian. Each crossing should feel like time passing: the water, light and life changing over a few seconds as you swim
  through (not only a film and a card), the music changing key, the body you made carried across visibly, the age screen readable in
  ten seconds, and the first sea of the new age showing off its new parts in the first minute. Check film timing and that skip never
  loses a choice.
- [ ] **4. The Ordovician as rich as the Cambrian.** It adds six parts and none was drawn for it (round 18). Draw them (chambered
  shell, paddles, sea-scorpion pincers, conodont teeth, sucker mouth, ink), add its signature animals and giants where the record
  allows (Cameroceras, Megalograptus, Isotelus, Aegirocassis), check with `tools/parts.cjs` and the editor.
- [ ] **5. The first ten minutes for a stranger.** Steam refunds within two hours of play, so the opening has to hook. Play a fresh
  save with `tools/play.cjs` both ways: what is shown, what is said, when the first part is stolen, the first mating, the first
  mutation. Cut what stalls, make the first steal and the first body edit happen early and be obvious.
- [ ] **6. Game feel.** Hits, kills, a stolen part going on, growing, a giant falling: hit-stop, shake, flashes, particles, the sound
  of each (rendered offline: levels, no clipping, nothing louder than the music by much). One change a moment, looked at frame by frame.
- [ ] **7. A second run not like the first.** The old weakness ("a second run is too much like the first"): measure with bots how
  different two runs are (seas visited, parts held, mutations, giants met); add variety where it is thinnest (seeded giant pools,
  rarer seas, run modifiers, a daily seed).
- [ ] **8. Balance.** `tools/tune.cjs` on every ladder step: run length, win rate per step, which mutations and pairs are never
  worth it, which always are. Fix the worst three.
- [ ] **9. Controller, keys and Steam Deck.** `tools/deck.cjs` shoots the main screens at 1280 x 800 (round 19 fixed the first-animal screen; the editor, pause, settings, the book and the end were NOT checked there yet). Every menu and the editor by pad only, every key remapped and back, text size at
  1280x800, nothing lost under the screen edge.
- [ ] **10. Speed.** `tools/fps.cjs` in browser and desktop on the busiest seas (shoals, a giant, ice, gore); fix the worst frame.
- [ ] **11. Bug hunt.** The whole-game walk, then an hour-long Endless soak (memory, frame time, save and load at odd moments).
- [ ] **12. Steam readiness.** Screenshots from the current build, a 60-90 s trailer cut from in-game capture (silent check only),
  store text checked against the game. Upload and fee stay with Collins: get everything ready.
- [ ] **13. What comes after the sea** (README: "next stage, on land: missing, not designed"). A design page with two or three ways it
  could go, the cost of each, numbered for Collins to choose. Design only.

## Log

- 2026-12-20 22:00: the run set up; heartbeat every 60 minutes.
- 2026-12-20 22:40, round 19 (task 1): the first-animal screen fits at 1280 x 800 (it ran under its panel); the demo sea no longer writes over menus; the sea choice names the part pointed at; the walk passes again (it had stopped at the first age film since round 18); new `tools/deck.cjs`. 136 tests, whole walk, play.cjs web: pass. Desktop launch not run. Page: `notes/Evolution Cambrian Explosion round 19.html`. Cost: none.
