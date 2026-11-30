# TD genre conventions — checklist (per PLAYTEST_PROTOCOL.md)

Reference wall: `reference-td-map.png` (Collins, Sep 26 2026 — the bar for map structure),
Tower Dominion / Nordhold (expansion drafting), Kingdom Rush (lanes and telegraphs).

Assessed against live play + `tools/screenshots/beat-*.png`. Every iteration re-runs this list.

| # | Convention | Status Sep 26 2026 | Evidence |
|---|---|---|---|
| 1 | Towers stand BESIDE the path, never in it (walls excepted) | YES (enforced: shooters Block-only; audited in placement runs) | beat-3, terrain audit test |
| 2 | Paths are carved channels through raised buildable ground | YES (sunken streets, raised blocks with faces/shadows) | beat-3 |
| 3 | Verticality: raised build spots, mechanically meaningful | YES (heights 1-3, +10% range per level, autoplayer prefers) | beat-5; sim statsOf |
| 4 | Paths wind; switchback pockets create prime real estate | YES (hand-authored plate patterns) | plates.ts, beat-5 |
| 5 | Lanes merge at architectural chokepoints | PARTIAL (confluence merging only when drafted plates route through shared approaches; start plate has 4 separate exits) | beat-5 |
| 6 | Map starts small and EXPANDS by player draft | YES (district draft every 3 waves, 3 offers, camera grows) | beat-4 |
| 7 | Waves are discrete: telegraph, assault, cleared-banner, reward | YES (ASSAULT FORMING + banners + wave bonus + call-early) | beat-3/5; rhythm test |
| 8 | Distinct build phase vs combat phase | YES (growth countdown / siege; researchers only in growth) | rhythm test |
| 9 | Placement measurably matters | YES (guardrail: outcome flips smart 2 : 1 random, smart 7/8 wins) | tests/placement.test.ts |
| 10 | Complete loop: menu → run → debrief → meta → next run | YES (menu, debrief, ship gene bay, standing persists) | beat-1, beat-6/7 (prior shoot) |
| 13 | Blocks are typed by openings; openings centered; opening-to-opening only; no blocked openings | YES (canPlace algebra + invariant test) | plates.test.ts |
| 14 | Run starts with a district beyond every entrance (guns before contact) | YES (pre-placed connector ring) | beat-2b-onegate-start |
| 15 | Entrance count is a chosen difficulty wager with a reward modifier | YES (insertion profile: 1-3 gates, +25% meat each) | menu/ship pickers |
| 11 | Block-vs-street read stays clear UNDER the creep at far zoom | WEAK — membrane helps but at 3+ districts the distinction blurs | beat-5 |
| 12 | The city looks alive before you eat it | PARTIAL (doorway lights; no wandering civilians yet) | beat-2 |

Known WEAK/PARTIAL items are the top of the next iteration's list.

## Moving between a base's rooms (added Oct 4 2026 for the ship's arrivals)

Reference games, from knowledge of them (no screenshots were collected this iteration): XCOM 2's Avenger (the camera goes
to the room, its screen comes up on arrival, a second click cuts it short), Darkest Dungeon's hamlet (a building opens at
once, with a short settle), Hades' House (the hero walks to each station himself).

Assessed against live play (`node tools/shot-ship-arrivals.mjs`) and `notes/screens/2026-10-04/arrivals/`.

| # | Convention | Status Oct 4 2026 | Evidence |
|---|---|---|---|
| 16 | A change of menu is never held up by its animation: the new screen answers the first click | YES (the screen is the new room's in 81 to 144 ms; it answered a click mid-walk in 7 of 7 rooms tried) | beat `tour` |
| 17 | A transition ends exactly on the resting picture | YES (each clip's last frame is 42.1 to 45.9 dB from its loop's first; the watched hand-over changes by at most 2.4 of 255 between two pictures in a row, a real jump being 15 and up) | `tests/shipArrivals.test.ts`, beat `tour` |
| 18 | A change of mind mid-transition restarts cleanly | YES (the other room's walk takes over, one clip, nothing left behind; fourteen rooms in under three seconds end on one loop) | beats `switch`, `break` |
| 19 | It is short, and it can be turned off | YES (3.7 to 3.8 s, in his place by about 2 s; Settings > Reduce motion shows the room's still) | beat `calm` |
| 20 | The person on screen is the same person in every transition | YES by eye (black shirt, sleeves up, the stylus behind his ear) | `notes/art-review/ship-arrivals/*-strip.jpg` |
| 21 | Leaving is shown as well as arriving | NO (he is in one room, then walks into the next: a cut) | persona notes, Breaker |
| 22 | A repeated transition varies | YES (two takes a room, played in turn; his steps are picked from six, never the same one twice running) | beat `takes`, `tests/shipArrivals.test.ts` |

## A collection he keeps, and a reader for it (the comics shelf, Oct 4 2026)

References: Hades' codex (every entry there is, the locked ones saying what fills them), a vault of unlockables on a
game's hub screen (the door carries the count of what is new), a comic reader's guided view (one control reads on,
the end of an issue offers the next). Collins: "somewhere in the ship interface where people can unlock comics they
can go back through as they play".

Assessed against live play (`node tools/shot-comics.mjs`) and `notes/screens/2026-10-04/comics-*.jpg`.

| # | Convention | Status Oct 4 2026 | Evidence |
|---|---|---|---|
| 23 | A collection shows how much there is in all, and what is missing | YES ("1 OF 3 UNLOCKED", a tile for every comic) | walk A, `comics-a-shelf-one-of-three.jpg` |
| 24 | A locked entry says how it is earned and gives nothing of itself away | YES (no cover, no title, one line of what to do) | walk A, `tests/comics.test.ts` |
| 25 | What is new is marked until it is opened, and the door to the collection carries the count | YES (NEW on the tile, the number on COMICS; gone when opened, still gone after a reload) | walks A, B |
| 26 | An unlock is said at the moment it happens | YES (a notice in the corner names the comic; a click on it opens the shelf) | walk D, `comics-d-after-the-call.jpg` |
| 27 | A reader says where you are, and one control reads forward through everything | YES (PAGE 1 OF 2; a click, Space or the down arrow goes down the page and turns it at its foot) | walk B |
| 28 | The end of one hands on to the next | YES ("NEXT: SHIP'S NIGHT ▶"; "BACK TO THE SHELF" after the last) | walk B |
| 29 | A collection outlives a run | YES (kept apart from the campaign; a new campaign leaves it whole) | walk C, `tests/comics.test.ts` |
| 30 | Reading resumes where it was left | NO (a comic opens on its first page every time) | persona notes, Veteran |

## A mission that opens with a rule of its own (the last mission, Oct 4 2026)

References: Into the Breach (a mission's bonus objective is marked on the board before the first turn), StarCraft II
campaign missions (an objective named in the opening line is pinged on the map), XCOM 2 (the objective marker stands
until it is reached). Assessed against live play (`node tools/shot-lastmission.mjs --build`) and
`notes/screens/2026-10-04/last-b7*.jpg`.

| # | Convention | Status Oct 4 2026 | Evidence |
|---|---|---|---|
| 31 | A message on the screen is read whole: inside the picture, and up long enough to read | YES since Oct 4 (a banner wraps, a long one is set smaller, it stands by its length; before, twelve of twenty banners ran off both sides) | `tools/shot-lastmission.mjs` B (`b7-start`) |
| 32 | A thing the opening text names is pointed at on the board | YES for the last mission's shelter (a ring and a chevron until the first wave) | `tests/lastMission.test.ts`, `b7c-shelter-marked` |
| 33 | Every destination has its picture | YES (17 of 17 landings, each with its loop) | `tests/territoryPictures.test.ts` |


## Subtitles on films, and the question at the first start (Nov 30 2026)

References (named, no pictures collected for this pass): the Netflix timed text style guide (two lines of 42 letters
at most, a subtitle up for 5/6 of a second at least), the Game Accessibility Guidelines ("provide subtitles for all
important speech", "offer them before any sound is played"), The Last of Us Part II and Assassin's Creed Valhalla (a
subtitle question on the first start, before the first film). Assessed against the real page
(`BROODFALL_BROWSER=chrome node tools/shot-onboarding.mjs D`, `notes/screens/2026-09-30/onboard-21*.jpg` to `23*.jpg`)
and `tests/subtitles.test.ts`. Persona notes: `notes/PERSONA-SUBTITLES-2026-11-30.md`.

| # | Convention | Status Nov 30 2026 | Evidence |
|---|---|---|---|
| 34 | The player is asked about subtitles before the first film with speech | YES (one card before the opening film, asked once) | `src/ui/subtitleAsk.ts`, `onboard-21-subtitles-ask-on` |
| 35 | The question shows what the answer does before it is given | YES (the pointer over ON sets a sample line as a subtitle is set) | `onboard-21-subtitles-ask-on` |
| 36 | Every film that speaks has its words | YES for the 19 cut scenes, the Roach King's addresses, the newsreels and the opening film | `tests/subtitles.test.ts` |
| 37 | A subtitle is two lines of 42 letters at most | YES (75 long lines show in 150 parts, the longest 84 letters) | `tests/subtitles.test.ts` |
| 38 | A subtitle comes on with its words and stays a second at least | YES (each part starts 0.12 s before its first word, by the word's heard time; the shortest part is up 1.2 s) | `public/media/scenes/subs.json` |
| 39 | A subtitle names its speaker when the speaker changes or is not seen | YES for the cut scenes and the radio in the opening film. The narrator and the announcer have no name: each film has one such voice | `onboard-23-film-subtitle-radio` |
| 40 | Sounds that carry the story have captions (a scream, a siren) | PARTLY (Settings → Closed captions: 13 in the opening film, the newsreels' music and break, 14 silent shots of the cut scenes). Not checked by ear. No caption for a sound inside a shot with speech | `tests/subtitles.test.ts`, `onboard-25-film-closed-caption` |
| 41 | Closed captions are a choice apart from subtitles, and they carry the words too | YES (`Settings.captions`; the first start's third answer, WITH SOUNDS) | `onboard-24-subtitles-ask-sounds` |
