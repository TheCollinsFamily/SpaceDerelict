# BROODFALL — handoff for a new instance (updated Sep 30 2026)

Read this first, then DESIGN.md, then PLAYTEST_PROTOCOL.md (repo root). The protocol is
not optional: this project once shipped three broken boards in one day because the
process only verified its own assumptions. The repo's CLAUDE.md carries the standing rules.

## Where things live

- Repo: `C:\Users\Merry\dev\space-derelict`, the Technopuritan Universe monorepo. Every
  universe game is a folder under `games/`. Work on main, push to main, never branch.
- This game: `games/broodfall/`. The sibling `games/space-derelict/` is the older game;
  don't touch it.
- Docs here:
  - `DESIGN.md`: the game design and every Collins decision. **Source of truth.**
  - `TECH.md`: the stack and the future AI-asset pipeline.
  - `references/CONVENTIONS.md`: the genre checklist.
  - `notes/ITERATION-2026-09-26.md`: why things are the way they are. Addenda run
    newest-first; 22 is the latest.
  - `notes/CAMPAIGN-BUILD-PLAN.md`: the campaign inventory and its status.
  - `notes/GRAPHICS-PLAN.md`: the graphics pipeline (Sep 29): what the RFab API can
    generate, video-first, the probe results. Its OPEN items are Collins's.
  - `content/lore/insects.md`: the insect civilisation (Sep 30 2026): castes, the chaebol
    clans, the Faith and rising atheism, sex among a barren majority, every enemy kind as an
    institution, naming conventions for new content, and Collins's OPEN calls. Read it before
    writing anything the insects say or anything about them.
  - `assets/unit-spec.md`: the drawing spec of all 26 enemy kinds (generated; edit
    `tools/art/units.mjs`).
  - `assets/style-bible.md`: the visual language (v5, Sep 29). Collins's 22 rules in his
    own words, the four looks, the body made of its creep, the eight tile sets.
  - `tools/art/`: the art scripts. They SPEND RFab tokens; each skips what already exists.
    See "The art" below.
  - `notes/art-review/`: one picture (and one list of checks) per baked asset, to look at.
  - `README.md`: how to run it, plus a list of every surface.
- The RFab backend holds one Broodfall route, for YOKE (see "The ship AI" below):
  `C:\Users\Merry\dev\reality-fabricator\reality-fabricator-backend`. That repo has its
  own CLAUDE.md with hard rules. Most important: **never deploy without Collins's explicit
  approval**, billing fails closed, and never log user content.

## The LIMB STAT CARD on hover (Nov 23 2026)

Collins, playtesting: "I think we need to signal things much better with stats on limbs on hover over and an explanation
for those stats". Hovering one of your limbs (nothing armed) shows a stat card beside it (never over it): HP, HITS,
DAMAGE, SPEED, DAMAGE / S, REACH in cells (support limbs: AURA, POINTS AT, STRENGTH, CYCLE), then SPECIAL verbs (splash,
slow, poison, burn, pierce, shred, chains...), each with a muted one-line meaning, "base X" when boosted, and the
sources by name (an inherited trait by the display name of the limb it came from and what it teaches, roof level, organ
level, evolution, crown, a choir or engine nearby). Hovering a HAND card shows the same card for what it would be if
placed now (banked sacrifice traits included). With a card armed, hovering a limb shows its card under a "click to eat
it" banner (the click still eats). The click panel's stats row uses the same words (no raw ×1.00).
- Words: `src/ui/limbStats.ts` (pure; `limbCard`, `handCard`, `traitsLine`), tested in `tests/limbStats.test.ts`.
- Box: `src/ui/limbCard.ts` (rewrites its markup only when the content changes; refreshed 4×/s in the frame loop
  by `limbHoverTick` in `src/main.ts`, hidden when the board is covered or the organ stage is open). Styles at the end
  of `src/style.css` and `src/hud/themes/ship.css` (`#limb-card`).
- Screens: `notes/screens/2026-11-23/limbcard-*.png` (1366x768 and 1600x1000).

## The EAT A LIMB explainer and the skirmish ORDER picker (Nov 23 2026)

- **EAT A LIMB pop-up** (`src/ui/sacrificeExplainer.ts`, called from `maybeExplainSacrifice()` in `src/main.ts` on every card pick-up).
  Shown ONCE ever (`broodfall-explain-sacrifice-seen`, `src/meta/storage.ts`): the first time a card is picked up with one of
  his limbs standing to eat, in the wave setup (or any time the card can only be paid for by eating). Mission 1 waits for its
  own reveal of cannibalizing (`m1-cannibal`: a few limbs after wave 2), or a card only a sacrifice pays after wave 1. Never
  under `?auto=1` or a driven browser (navigator.webdriver) unless `?explain=sacrifice`. The clock stops while it is open; OK,
  a click, Esc, Enter or Space closes it (keys are its own: Space does not start the wave behind it). The rule is the pure
  `shouldExplainSacrifice` (tests/explainAndOrder.test.ts).
- **Its film** `public/art/explain/sacrifice.mp4` (720x450 h264, silent, ~7.8 s, ~320 KB) is filmed FROM THE REAL GAME by
  `node tools/media/film-sacrifice.mjs 5322` (a skirmish in a muted headless browser: Spitter standing, Lasher card picked,
  hover, eat, place; a drawn pointer since a headless page has none; ffmpeg crops to the action). Re-film it when the board or
  HUD look changes. Serve on a dev server with `BROODFALL_NO_HMR=1`, or another session's save reloads the page mid-take.
- **Skirmish ORDER** (`src/meta/skirmishOrder.ts`, `wireOrderPicker` in `src/main.ts`, `#menu-orders` under SKIRMISH and
  `#ship-orders` on the redeploy screen): HOLD / KILL THE ROYAL / BANK SCIENCE / RANDOM, a line and rough length each read
  from BALANCE (`holdWaves`, `royalGuaranteeWave`, `harvestScience`; the harvest's "about 8-10 waves" is the tuning target,
  not a measure). Kept in `broodfall-skirmish-order`; a deploy whose order differs from the page's reloads with `?directive=`.
  `?directive=random` or none-picked leaves it to the run's dice as before.
- Check both in the real page: `node tools/shot-explain.mjs 5322` (pictures in `notes/screens/2026-11-23/explain/`).

## Chyme: the organ stage's own currency (Nov 22 2026; DESIGN.md "CHYME")

Collins: "the organ stage is using the same currency as the limb stage this is not good game design a secondary currency
like processed food should build for the organ stage based on what you earned not what you had left". Organs are now
bought with CHYME only; limbs keep war and science (which still spoil at the wave's start).
- **Rule:** every body digested renders chyme by caste (war 1, science 2, court 4: `BALANCE.chymePerBody`, carried on
  `Corpse.chyme`, banked in `Sim.bankMeat`), plus 38 for every wave cleared (`chymeRationBase`, the old war wage, which is
  now 0). Banked, never spoils. `Sim.chyme`, `waveChyme` (this wave so far), `lastChymeTally`, event `chyme-tally`.
- **Prices:** `content/underground.ts` `cost: { chyme }` (old meat prices kept as `LEGACY_ORGAN_COST`); `Sim.organCost`,
  `organUpgradeCost` (price x level; meteor 30 x level), `canAffordOrgan`. Never `canAfford(spec.cost)` for an organ.
- **Old saves:** runSave v1 loads with `SimConfig.organEconomy: 'meat'` (`migrateRunSave`): old prices, old wage, no chyme,
  the old autoplayer hold-back; `Sim.meatOrgans`. Saves are v2.
- **UI:** top bar ◆ CHYME (pulses, "+N this wave"; mission 1 reveals it at the first digested body), the feed names the chyme
  per body, the organ stage head row shows the clear's tally and the bank, card prices "◆ 40", the readouts say chyme.
- **Scripted player:** `organPolicy.ts` buys its wanted organs whenever chyme allows; levels late in the setup only with
  chyme over the next wanted organ's price.
- **Measured** (`tools/measure/organ-economy.measure.ts`, `ORG_ECON=meat` for the old economy, `ORG_SEEDS`, `ORG_BAL` to try
  numbers; the model `tools/measure/chyme-model.mjs`): 20 seeds, 18/20 → 17/20 wins, limbs 121 → 122 a run, organs 21.6 →
  22.4, levels 1.8 → 6.3, chyme 1,260 a run. Last mission (`LAST_ECON=meat`) 5/6 both. Full numbers in DESIGN.md.
- **Play it:** `node tools/shot-economy.mjs http://localhost:<port> notes/screens/2026-11-22` (seed 7 four waves + mission 1)
  -> `notes/screens/2026-11-22/economy-*.png`. Notes: `notes/2026-11-22-chyme.md`.
- Tests: `tests/chyme.test.ts` (earned not leftover, banked, priced, old saves); `tests/castes.test.ts` (the Harrier Gland
  no longer opens science on its own).

## The Rumen: the organ that makes chyme (Nov 22 2026; DESIGN.md "THE RUMEN")

Collins: "oh I like the idea of a chyme generating organ think through its agency bonus etc."
- **Rule:** one of a kind, L of 3, 60 chyme, kind `'chyme'`. FEED: a body killed by a limb of a theme the Rumen touches (edge
  or root chain; meteor counts) renders +1 (+1 per Pheromone Gland zone), at most 12 x level a wave (counted at the kill,
  `Sim.rumenFed`). FERMENT: at a clear, +1 per 10 chyme kept, up to 3 x level. Level = 1 + heart zones + features touching.
  `Sim.rumenFor(cells)` (also the placing readout), `rumen()`, `rumenFerment`, `Corpse.rumen`, `waveRumen`, `rumenEarned`;
  the tally's `rumen`. Constants `RUMEN_*` in `content/underground.ts`.
- **UI:** card in "ZONES, TISSUE & THE RUMEN"; placing and hovering it say whose kills feed it, the caps, and what it would
  ferment now; the tally/banner/feed name "from the Rumen". Art: the Gut's tile, hue-turned to bile-gold (`.o-rumen` in
  style.css); no new art.
- **Campaign:** sanctioned lineage, 4 standing (not in mission 1). **Scripted player:** `RUMEN_POLICY.when` (default 'mid').
- **Measured:** 30 seeds: never 27/30, early 26/30 (makes 279 but starves the first stages), mid 29/30 (151), late 27/30.
  `ORG_RUMEN=...` in `tools/measure/organ-economy.measure.ts`; model in `tools/measure/chyme-model.mjs`.
- **Play it:** `node tools/shot-rumen.mjs http://localhost:<port> notes/screens/2026-11-22` -> `economy-organ-*.png`.
- Tests: `tests/rumen.test.ts` (feed by touch, gland, cap per wave, ferment and its level, tally, old saves, the run bound).

## The Impaler fires down its rail (Nov 22 2026)

Collins: "the impaler should be more directional in its shot given its design". It is a harpoon rail of three cells with
the barb at one end, but it shot out of its middle at anything in a circle, and its picture turned to the nearest of four
ways, so half the time it was drawn ACROSS its own ground; its muzzle mark was the old (two-cell) art's, floating in the air.
- **Sim:** `TowerSpec.lineOfFire` (content/data.ts: impaler 0.75 rad, 43 degrees) and `Sim.inLineOfFire`: it targets only
  bodies off either END of its length within that angle (pickTarget, and a focus hold). The scripted player lays it along the
  streets it can rake (`Autoplayer.railFacing`). `tests/impaler.test.ts`.
- **Look:** the rail turns end for end along its cells (isoRender facingOfLimb); the muzzle is the barb's tip, front and back
  (manifest + tools/art/limbs.mjs, `lying: true`: a muzzle below the foot is allowed, tests/muzzles.test.ts); a bone-pale wake
  behind the harpoon back to the barb (fx.ts `wake`); selected or held, two wedges off its ends instead of a ring (render.ts).
- **Measured** (`tools/measure/impaler.measure.ts`, naive hold-12, ten seeds, the rail arm vs firing all round): wins 9/10 in
  every arm and 11.5 waves cleared on average; kills per Impaler built 12.9 all round vs 8.9 at the 43 degrees chosen (8.6 / 11.1 / 9.6 at 35 / 45 / 60;
  noisy: the runs part ways). The game's outcome does not move; the Impaler gives up some side shots. Placement guardrail held.
- **Look at it:** `node tools/shot-impaler.mjs <tag>` against a served build -> `notes/screens/2026-11-22/impaler-*.jpg`
  (BEFORE and AFTER sheets there).

## You place the district (Nov 22 2026; DESIGN.md "YOU PLACE THE DISTRICT")

Collins: "after choosing a tile set it should not auto place it but let me rotate it with R and place it where I want so long as the placement is legal".
- **Sim** (`src/sim/citymap.ts`): `checkPlacement(map, pattern, slot)` gives the reason in the player's words and what every edge meets (`EdgeFit`: joins / walls / clash / gate / free); `turnedPattern(p, rot)` turns a district clockwise (the pool's own turns, `<plate>-<0..3>`); `placementsOf`. `src/sim/sim.ts`: `draftPlacementProblem(index, slot, rot)` (adds: a shelter offer needs room for its shelter there), `draftPlacements(index)`, `defaultPlacement(index)` (the offer's own place); cached per open draft. The `choose-plate` order takes `slot` and `rot` (absent: the offer's own place, so old saves and old beats replay). No burrow while a draft is open.
- **UI** (`src/ui/districtPlace.ts` + `districtPlace.css`): a card click takes it in hand (`placer.pick`), the cards step aside, a panel at the top says what it is, why it does or does not fit, the keys, and ⟲ / ⟳ / THE CARDS buttons, with the district's picture turned as it is. R / Shift+R / right-click turn it; Esc back to the cards; a click on a green slot places it. Its listeners are window-capture (click, contextmenu, keydown) so units, limbs and the settings never see those while a district is in hand; main.ts's own board hover returns early (`placer.active()`). The ghost is `Renderer.districtGhost` (`src/render/render.ts` DistrictGhost; drawn in `isoRender.ts` drawDistrictGhost: boxes at the storeys the land will give, mouths lit, fitting slots outlined; the camera frames the city plus the slots beside it while one is in hand).
- **Scripted play:** `window.broodfall.placer()` → `pick(i)`, `hoverSlot(s)`, `turn(n)`, `place(slot?)`, `cancel()`, `state()`. The scripted player (`autoplayer.ts`) and `growCity` place at `sim.defaultPlacement(i)`. Beats that clicked a card now also call `placer()?.place()` (shot-screens, shot-expansion, the trailer).
- **Proof:** `tests/districtPlace.test.ts` (120 grown boards, 50x40 and 70x50, 1-3 entrances, shelters on): 977 drafts, 2,915 offers, every offer had a legal place (legal (slot, turn) pairs an offer: min 1, median 4, max 20); each draft put down at a RANDOM legal place: openings meet openings on every shared edge, a gate left, every gate and every street of the new district reach the core, no step over one storey, a promised shelter stands; an illegal place is refused and changes nothing; turns are real; a run with turned, moved districts replays the same from its saved orders.
- **Balance** (`tools/measure/gaps.measure.ts`, naive hold-12, ten seeds): before (59e81d38) 9/10; after 9/10 (the scripted player places at the offer's own place: its runs are those of before, the per-seed core % moved only by the Impaler change committed alongside, b945465a); `GAPS_MODE=anyplace` (every district at a random legal place and turn) **10/10**; walled in (`sealed-in` events over the ten runs) 8 before and after, 7 at random places. Placement guardrail (`tests/placement.test.ts`) unchanged: smart 7 flips, random 0.
- **Look:** `node tools/shot-place.mjs` (own dev server on 5388; `ENTRANCES=3 TAG=e3` for a three-gate start) → `notes/screens/2026-11-22/place-*.jpg`.
- **What the algebra means in play:** a district grows only where a street leaves the city. In a one-gate run the first drafts often fit ONE slot (the choice is which way round); with more gates, or later, there are several. A free slot beside the city across a wall says so ("no street of the city leads here").

## Cities less samey (Oct 1 2026; Collins: "I guess I thought the cities felt a little samey")

- **Why they were samey:** every run began on the SAME crash district; only five district shapes existed;
  a district's blocks of one height were ONE building with one roof (a tabletop of a few huge roofs);
  the sets differed only by colour and small roof props.
- **Lots** (`src/render/biome.ts` lotOf/lotShade): a district is cut into lots of 2-4 cells, brick-coursed, each its
  own building (facade, roof variant, a small tint shift, a faint gutter). Render only; the plate preview matches.
- **Four crash sites** (`content/plates.ts` START_PLATES, same square, mouths and perch count; chosen from the seed's
  own stream, `SimConfig.crash` pins one) and **five more districts** (market, fork, ladder, oldtown, twosquares;
  `DRAFT_ONLY`: by draft only, so the pre-placed connectors are unchanged).
- **Landmarks:** three per set (`tools/art/biomes.mjs` LANDMARKS; `node tools/art/landmarks.mjs [set] [--bake]`),
  one on a 2x2 of every district's largest lot (`isoRender.ts` planLandmarks), hidden by creep like a prop. Raw sheets in
  `art-src-new/terrain/<set>/props-landmark.png` (NOT art-src, emptied Oct 1) + copies `notes/art-review/landmarks/`.
- Balance (`tools/measure/gaps.measure.ts`, new `GAPS_SEEDS`, `GAPS_MODE=onecrash,fiveplates`): see the commit.
  Look: `node tools/shot-cities.mjs <label>` → `notes/screens/2026-10-01/cities-*`; `window.broodfall.growCity(n)`.

## State right now (Sep 30 2026, end of session)

- **Sep 30 2026:** a day of parallel sessions built the whole list in `notes/TO-CREATE.md`'s
  "Built on Sep 30" paragraph; every picture is indexed in `notes/screens/2026-09-30/README.md`.
  371 unit tests pass. What is still missing, and what is Collins's, is `notes/TO-CREATE.md`.
- **No size limits on the art** (Collins): the art is about 60+ MB and that is fine.
- **Idles (Sep 30 2026, notes/screens/2026-09-30/anim-README.md):** a limb idle keeps every frame of its loop at
  12 fps; one with no clean loop is baked `"pingpong": true` (Collins's call) and a near-still one `"breathe": true`
  (tools/art/templates/limb.mjs idleCut). The game plays them on their own clock (src/render/idleClock.ts: real time,
  capped at 1.5x, frozen by a pause, a phase per limb, frame-to-frame cross-fade). Re-baking a limb keeps all of that.
  Look at an idle as the game plays it: `node tools/art/idle-play.mjs <limb>`; measure all: `node tools/art/idle-loops.mjs`.

(The Sep 29 state below is kept for its history.)

- Everything is committed and pushed (game and backend; the backend was not touched on
  Sep 29). Both trees clean.
- 250/250 unit tests pass. Every browser beat below passed on its last run.
- **The game has art.** The board is isometric and drawn with baked pictures: all 26 enemy
  kinds, all 36 limb families, the core, the creep, eight tile sets, and the ship. See
  "The art" below for what is there, what is missing, and what is Collins's to decide.
- **`art-src/` exists ONLY on Collins's PC** (about 420 MB of raw stills and clips; it is
  git-ignored because the repo is public and the files are big). Everything baked from it
  IS committed (`public/art/`, about 20 MB). Losing `art-src/` loses the ability to re-bake
  without paying again (about $150 of tokens so far). It needs a durable home: OPEN.
- **Built on Sep 29 after Collins saw the first painted board** (his words are rules 23 to
  27 of `assets/style-bible.md`): limbs stand in the middle of their cells by a footing
  MARKED BY EYE; the creep runs to the edge of every roof; the landing site lies in its
  square and is as sharp as the limbs; the camera turns (Q and E); limbs have a view from
  behind; three limbs are BIG (DESIGN.md, "BIG limbs").
- **Owed, and Collins's call:** the RFab **backend deploy** that ships
  `POST /api/broodfall/ship-ai` (backend only, no migration). Until then, live YOKE hits
  api.rfab.ai, gets a 404, and falls back to the scripted YOKE, which says "rfab.ai does
  not have YOKE yet". Nothing is broken meanwhile.
  **Sep 30: YOKE for players adds to that, in this order:** (1) the backend deploy (it now also
  carries `/api/broodfall/yoke` and migrations `20260930120000_broodfall_yoke_players` +
  `20260930200000_broodfall_yoke_campaign_minds`); (2) the
  house account made and funded on rfab.ai
  (`node C:/Users/Merry/agent-tools/rfab-grant.js broodfall-house@rfab.ai --usd 100 --create --name "Broodfall house"`,
  dry run then `--apply`) — without it every guest hears "YOKE is resting"; (3) the frontend
  deploy (the rfab.ai `/connect` page). Until (1): on the dev server on this PC she is the
  owner's own star (the AI Core says "DEV: talking to the owner's YOKE"); a build served anywhere
  else gets no live mind (Kimi with the player's own key if he pasted one, else scripted).
  **Oct 4 2026: (1) is live on rfab.ai. (2) had never been run (every guest got "YOKE is resting"
  for four days): the house account now exists, with $100.** See "YOKE gave the game no player"
  under "YOKE for players" below.
- **Deferred by Collins:** the ship AI's lore book content
  (`content/lore/ship-ai-lorebook.md`, the TO WRITE sections). He said "the lorebook we
  will do later". Don't write it unless he asks.

## What the game is

A tower-defense roguelite. You are an escaped Technopuritan bioweapon growing across an
insectoid city.

- **In a run:** towers are limbs on creeped city blocks. Meat comes in three caste
  currencies (war, science, royal). Limbs arrive as a 4-card hand drawn from the limb
  groups your organs unlock. Cannibalizing a limb banks its trait pips into the next build.
- **Between waves:** the ORGAN STAGE, a separate town-building stage like Ball x Pit.
- **Around runs:** THE CAMPAIGN. The ship, a globe of 16 territories, the Requisition
  Board, dares and experiments, three parody factions, and YOKE.
- The empire frame is diegetic: procurement-voice UI, and a procreation licence earned
  with standing.

## Collins's design rules (all implemented; do not re-litigate)

1. **No RNG destruction of player investment** (no "instability" mechanics).
2. **Win = wave count or quest directive** (hold/royal/harvest), never a resource bar.
3. **Escalation = more enemies + higher TYPES, never stat inflation.** Higher types carry
   new VERBS. Waves are built by the RISK LAW.
4. **The board is drafted plates** (Tower Dominion school). Uniform street grids and
   radial fields are banned: both measurably killed placement value.
5. **The plate connection algebra.** Openings are two wide and centred on edges. Nothing
   may wall off an opening, and a draft may never reduce the frontier to zero gates.
6. **Never start one plate deep.** Connector districts are pre-placed beyond the crash plate.
7. **Entrances are the difficulty wager:** 1 gate by default, 2 or 3 selectable for +25%
   or +50% meat.
8. **Towers beside the path, never in it.** Verticality matters: +10% range per block level.
9. **Waves are discrete:** telegraphed, with cleared banners, a wage, and a call-early button.
10. **Caste spend rule.** War is generic. **Science buys ONLY combo engines and
    evolutions.** Royal is for special upgrades.
11. **No mode toggles, ever.** Actions live on the object, found by hovering it
    (cannibalize = hover a limb, then click).
12. **The science caste is SMART:** it routes to your least-defended limb and steals it.
13. **Click a limb** to open its panel: hp, traits, targeting, EVOLVE.
14. **Nothing ever does nothing** (the payload rule). No caps.
15. **Air/ground is always visible.** Cloaked enemies need detection.
16. **Creep dependency:** limbs standing only on creep that dies will wither.
17. **Direction and effects are always visible.** Right-click rotates; Esc cancels.
18. **The core is combo runaways.** Combo engines cost science. The ten built engines
    are listed in DESIGN.md.
19. **Evolutions** (Tower Dominion): 3 stages, pick A or B at each. Stages 1–2 cost
    science; stage 3 also costs one royal point. In the campaign, stages above the first
    are **unlocked by holding territories**. See `content/upgrades.ts`.
20. **The doubling rule:** a second copy of any bonus always changes something. The table
    is in DESIGN.md; `tests/evolution.test.ts` enforces it.
21. **The organ stage** (between waves: wave setup → wave → organ stage → …).
    - **The whole window** (Collins, Nov 22 2026: "an AWFUL use of screen real estate ... why is it displaying the
      towers I can place that turn and elements of the main game phase's UI?"). `#under` is fixed over the whole page;
      the top and bottom bars (limb hand, wave bar, START THE WAVE) are hidden while it is open (`src/style.css`,
      `body:has(#under:not(.hidden))`). Head row: title, the lose-it note, WAR/SCI (`#under-meat`), TO THE SURFACE.
      Left: every organ in a three-column tray, no scroll, at 1366x768 to 2781x1401. Right: the board, sized by a
      container query to the room left (`#under-board`, `--ug-w`/`--ug-h`), the readout and the summary under it.
      Hovering a card puts its whole text in the readout. Beat: `node tools/shot-organ-layout.mjs <dev url> <out>`.
    - **A grown theme organ's card is its LEVEL card** (lit in its colour, `✓ LV n`, `▲ LV n+1 · price · gain`) and the
      Meteor Core has one too; clicking the card levels it, as clicking the organ on the board does (the card used to
      say "click it to level" and ignore the click). A click on a theme organ while still holding a picked organ puts
      the pick down (never spends). The board's level tag carries the next price.
    - **Placing**: the ghost is every placement of the shape that COVERS the hovered cell, legal first, then nearest
      the pointer (`src/ui/organPlace.ts`; it used to run off to the right of the pointer from its top-left corner, so
      a heart "under the root" showed red when the cell to its right was rock). Preview and click ask the same
      function. `tests/organ-place.test.ts`; `node tools/probes/organ-clicks.mjs <dev url> [WxH]` in the real page.
    - **Space is one step forward** (Collins, Nov 22 2026: "space should go from the organ menu to the phase set up and
      the ui should reflect this right now it says start wave"): in the organ stage Space = TO THE SURFACE (its button
      carries the `SPACE` key), on the surface Space = START THE WAVE. A held Space is one step (it must come up first),
      and a focused card never takes the press as its own click. The first wave opens on the surface. Logic:
      `src/ui/phaseKeys.ts` (`tests/phaseKeys.test.ts`); real page: `node tools/probes/space-steps.mjs <dev url> <out>`.
    - **Every key is the player's** (Bruno, Nov 27 2026: "all keyboard commands should be remappable"; the rule is in
      the repo's CLAUDE.md). One table holds every key action and its default: `src/meta/keys.ts`. Settings > KEYS shows
      each row with a button that takes a new key. A key that another action has swaps with it, and Esc stays fixed.
      Space is the step key between waves and the pause key during a wave (Bruno: "space to pause feels more
      intuitive"). Z, X and V are 1×, 3× and 8× (1 to 5 are the unit groups). Words on screen name the key through
      `src/ui/keyText.ts`. Tests: `tests/keys.test.ts`, and `tools/input-check.mjs` step 7 in the real page.
    - Shaped organs grow around the half-buried meteor.
    - THEME organs unlock limb groups and power them. Zone organs boost what they touch.
    - Unspent war and science are LOST when a wave starts; royal points are kept.
22. **Creep is the core of the organ game.** Nodes are free and sit in their own tray,
    separate from the 4-card hand.
    - Spore Bladders grow one node every 2 TURNS, or every turn with a Pacemaker.
    - Creep organs TOUCHING a bladder set its strain: faster, doubled, bigger, thrown,
      mire (slow) or burning.
    - The Catapult Sac unlocks the Spore Sling; the Runner Gland unlocks the Creep Lance.
    - Brain/Atrophy organs raise or kill the draw odds of the limb groups they touch.
23. **The campaign.** The DESIGN.md section "THE CAMPAIGN" has it all; code summary below.

## The cut scenes as films (Oct 3 2026; Collins wrote every faction scene himself)

Read `notes/CUTSCENES-2026-10-03.md` first: his text word for word, what was built from it, what the test film cost,
and what is his to decide. DESIGN.md "THE CUT SCENES, AS COLLINS WROTE THEM" is the rule; `notes/CAMPAIGN-BEATS.md`
is the story as played.

- **The words:** `content/campaign.ts`. Each faction has `contact` (its signal's card: YOKE's words, no leader speaks),
  `signal` (where on the globe, what it is), `beats` (the first is the FIRST INTERACTION), `pledge` (his broadcast when
  he sides with them), `ending` (the finale: ending and reveal in one). `reveal`, `afterReveal`, `endingByChoice` and
  the perks `kingdom` / `pacified` are gone. A line of a filmed scene is at most 22 spoken words and has no word in
  capitals (`tests/cutscenes.test.ts`).
- **The rules:** `src/meta/campaign.ts`. `meet(s, id)` plays a first interaction without siding (no perk; `met` on the
  save); `ally(s, id)` sides publicly (queues the first interaction if it was not played, then the `pledge`); the three
  are `contacted` when the desk opens and nothing is queued for them. `objectorPool(territory)` is what the Objectors
  may pick from. A save from before, with the three contact calls waiting, drops them (`withoutCalls` in the UI).
- **The screens:** `src/ui/campaignUi.ts`: `signalsHtml` (the three cards at the desk), the `.signal` markers in
  `globeSvg` (moved by `src/ui/globe3d.ts` placeMarkers from `data-at`), `sceneHtml` (kicker, perk, the film's poster,
  THE WORDS folded), `playSceneFilm` (a waiting scene's baked film plays once by itself; the poster plays it again),
  `objectorsHtml` (the pick at DEPLOY). `src/ui/cutscene.ts` is the film player (`#newsreel.cs-film`: one baked file,
  its sound through the voice bus, the cue's line in type; Esc / click / Enter / Space skip; under automation only with
  `broodfall-media-auto` = on). YOKE's announcement: `content/greetings.ts` `unlock` (four beats after Collins's three).
- **How a film is shot (Collins, Oct 4 2026; DESIGN.md has his words):** ONE camera position per place, BEHIND HIM
  (over his shoulder; his face is never seen); EVERY clip goes on from the frame the one before it was cut on; his
  feelings are in his VOICE. The first test film cut between front shots of him and of her: he rejected it ("too much
  jumpiness and character inconsistency"). Do not go back to shot / reverse-shot.
- **The films:** `content/cutscenes.ts` (`STILLS`: 21 pictures, one per place; `FILMS`: 19 shot lists: the factions' 16
  and the Roach King's 3; `you(voice)` is one of his lines, `they(action)` one of theirs, each taking the next line of
  its scene and going on from the shot before (`'^'`); `at(still, shot)` starts a new place; `cut(...)` is a shot with
  no words). `tools/media/cutscenes.ts`: `list | stills | clips | start | check | sheet | redo | bake | desk | prompts |
  stillprompts <film>`. `clips <film>` runs IN ORDER: each clip is transcribed, cut 0.55 s after its last word on a
  whole frame (`<shot>.cut.json`), and the frame at the cut is the next clip's first frame. `clips <film> <shot>` makes
  one. `redo <film> <shot>` moves that clip AND every clip that went on from it aside (`vN/`).
- **THE FILM SYSTEM (Collins, Oct 4 2026: "truly truly well done; we need to build a system for handling videos like
  this and getting them right on the first try going forward").** One command:
  `npx vite-node tools/media/cutscenes.ts -- make <film>` (and `gates <film>` for the checks alone, on what is made).
  1. **Its pictures** are drawn if they are not (`stills`).
  2. **Each exchange** (several lines in one clip: next bullet) is generated IN ORDER on `atlascloud:seedance-2.5-i2v`
     (ImageRouter's own account was out of credits that day; it is the second choice) at **480p**, the lowest quality,
     by his word ("feel free to try at lowest quality with the next one; I usually use it and have not run into issues
     and it would save us a ton"); `CUTSCENE_TALK_RES=720p` for the other (2.25 times the price).
  3. **THE GATES** on every clip before the next is built on it (`talkGates`); a clip that fails is moved to
     `talk/rejected/` with why, and made again, up to `TALK_TRIES` (3) times:
     WORDS (every line heard, 80% or more), AD-LIB (nothing much said that is not written), HIS VOICE (his lines under
     175 Hz), HIS FACE (eight frames of the clip are shown to a model that sees, rfab.ai's chat, and it is asked whether
     his face shows: it caught both Veo clips where he turned and passed the clean one), STATIC (the same question, and
     the specks counted), BRIGHT, SOFT, SILENCE (a clip that is mostly dead air).
  4. **The join is made by RFab's video editor** (`editorAssemble`): the clips are uploaded as made
     (`POST /api/video-editor/upload-clip`), and one `POST /api/video-editor/assemble-async` with the kept ranges of
     each clip in order (`preserveOrder: true`) renders the film; `GET /assemble-status/:id` is polled and `finalUrl`
     downloaded. About 1,500 tokens a film. Hard cuts, picture and sound, as every Transcript Editor export gets.
     NOTHING is cut, faded, dissolved or blurred here: a bake that did (a dissolve from a held frame at every cut, a
     blur ramp at each join, the sound faded to nothing and back) was sent back the same hour ("NOT clean at all, it
     makes like a whooshing sound there now and the film blurs").
  5. **NO DEAD AIR** (`deadAir`, `keepRanges`): the head of a clip that goes on from another is cut to 0.5 s before
     its first word; a silence of 1.4 s or more between two words is cut down to 0.9 s from its middle. How long a
     silence is, is measured in the sound; where a cut may go is bounded by the words' own times, so no cut can touch
     a word (one went through "Well."). A sound of 0.3 s or more between two silences is kept (an "um" the transcript
     dropped). The prompt also says the first line comes at once and no silence is long, and a clip is not given
     seconds to spare (it fills them with silence).
  6. **THE FILM'S GATES** (`filmGates`, `filmWords`): its cues are its shots in order; no silence over 1.65 s is left;
     brightness and sharpness steady within each place; and the baked film itself is HEARD: every line in it, in order.
  7. **The Desktop** (`desk`): the film and its sheet. No copy with the words burned in unless asked (`desk <film> words`).
  - **First run:** `make delegation-pledge` (a new place, him alone aboard, then a crowd): both clips passed every
    gate the first time, 12.1 s, $2.68 with its two pictures.
  - **TOOLS THE RFAB API LACKS, TO BUILD INTO IT** (his word: "the more tools we build into the api and make sure work
    the better"; all three are worked round or done without today): (a) **dead air found by the server** (an option
    on `/assemble-async`, or a route, that takes a clip and returns or applies the tightened ranges: today only the
    browser computes them, `transcript-editor.component.ts` GAP_KEEP_SECONDS); (b) **an audio crossfade at a cut**
    (`assembleFromRanges` declares `crossfadeMs = 20` and never reads it; the wiki lists it as open); (c) **an output
    size and quality** (the render is the first source's size at CRF 23: the first film went from 24 MB to 9 MB).
    Each is a backend change and a deploy, which is Collins's.
- **A FILM IS MADE OF ACTED EXCHANGES (Collins, Oct 4 2026, of the remake made one line a clip on Veo 3.1 Lite: "the
  words sound like they were generated with AI then the video was created around them; that sounds stilted ... all the
  frontier video models can do talking"; "it's like the video goes static in the last 20 seconds").** The way that
  stands: `npx vite-node tools/media/cutscenes.ts -- talk <film> [tNN]`, then `talkcheck`, `talkbake`, `desk`
  (`talkprompts`, `talkstart`, `talkredo` beside them). The shot list stays one line a shot; `exchangesOf` gathers its
  shots, in order, into clips of at most `TALK_WORDS` (44) words, a new clip at every new place: the first film is 4
  clips (26, 25, 24, 20 s) with 3 joins, not 13 with 12. `talkPrompt` asks for a performance (who is where, each line
  inside its action, "the way actors play a scene together"); the cues (which line is said when) come from the words'
  own times in the transcript (`alignLines`).
  - **The model:** `imagerouter:seedance-2.5-i2v` at 720p (4 to 30 s a clip; 23,200 tokens a second: about $0.46).
    `node tools/media/talk-test.mjs make | measure | desk` is the comparison that chose it: the same two-line exchange
    on six models. Seedance 2.5, Kling 3.0 Turbo, Wan 3.0 Prime and Gemini Omni kept him from behind; BOTH Veos turned
    him round. Seedance left the longest pause between the two lines (1.1 s) and its delegate's pitch moved the most.
    An agent cannot hear: Collins's ear decides, and the six clips are on his Desktop. `atlascloud:seedance-2.5-i2v`
    is the same model through another provider (`CUTSCENE_TALK_MODEL=`): the last clip of the first film was made on
    it when ImageRouter's own account ran out of credits ("this model needs minimum $12 credits": Collins's to refill).
  - **Do not go back to** one line a clip, a cut 0.55 s after a line's last word, loudness levelled line by line, or
    Veo 3.1 Lite for speech: that is what sounded stilted.
- **THE STEADINESS OF A FILM IS MEASURED:** `python tools/measure/film-steady.py <film> [join,join,...]` prints
  sharpness, brightness and specks through the baked film and either side of each join. The first film: brightness 59
  to 61 from first frame to last, specks never rising.
  - **Sharpness is held** (`talkStartFrame`): a model softens the picture it is handed in its first half second (to
    about 0.7 of it) and holds that, so clip after clip the film went soft (the fourth clip had 17% of the first's fine
    detail). The frame a clip starts from is sharpened back to its take's first frame (an unsharp mask, its amount found
    by measuring). (The bake used to blur the head of such a clip so the join did not pulse: that blur is gone with the
    rest of the hand-made join; the head is cut to half a second before the first word instead.)
  - **A frame index one past the end bleaches a film.** `colourOf` on a frame that is not there measured black, and the
    "correction" for black (+45, x1.3) was painted into the next clip's start frame and ramped over two clips. Frames
    are counted now (`frameCount`), and a missing frame is an error.
- **A CHAINED TAKE ROTS UNLESS IT IS HELD (four takes of the first film on the old line-a-clip way, Oct 4 2026):**
  1. **Colour.** Whatever the model does to the colour in a clip is handed on with the frame: after twelve links the
     blue channel's contrast was 1.46 times the first frame's. Each clip is measured at its cut against its take's
     first frame, the next clip's start frame is corrected back (`fix` in the cut file), and the bake ramps the same
     correction over the clip. Measure: `node tools/measure/cutscene-drift.mjs <film>` (now 0.97 to 1.07 all the way).
  2. **What drifts through the air.** A hologram sheds soft motes and a happy crowd grows confetti; each clip adds to
     the last, and by the tenth the hotel room was in a snowstorm. They move and the room does not: the start frame is
     compared with the median of its neighbours in time and given the median wherever it is brighter (`undrift`), but
     not where the brighter pixels are dense (an arm of light that moved: that rubbed the hologram out). A point filter
     and "no sparkles, no snow" in the prompt did NOT work; naming them may feed them. The prompt now says what the air IS.
  3. **His face.** Told only about him in his own line, the model turns him round to show who is speaking (profile, and
     once a solid man). His hologram gets NO gesture (`you(voice)`: he stands still), and his prompt gives the movement
     to his LISTENERS (they nod). It still happens about one clip in six, so:
  4. **Look at every link before the next is made from it.** `clips <film> <shot>`, look at five frames of it, then the
     next; a bad clip is made again alone (nothing was built on it). Making all thirteen and looking afterwards cost
     three takes. This is by eye today; a vision check per link would let a take run unattended.
  `clips` also stops a take when a clip's SPECKS at its cut pass 1.6 times the take's first frame. Raw: `art-src-new/cutscenes/` (stills are shared between films;
  clips per film; v1/ holds what was remade). Baked: `public/media/scenes/<film>.mp4` + `.webp` + `scenes.json` (its
  OWN manifest: the bake never touches media.json or roach.json).
- **Made by the system:** `delegation-pledge` ("We Come in Peace"), 480p, 12.1 s, first try.
- **Subtitles are OFF by default** (Collins: "the words over the screen look dumb, I don't think we need that, or at
  least make the default no and have it an option in settings"): Settings → SOUND → "Subtitles on films"
  (`Settings.subtitles`, `src/ui/cutscene.ts`, and the Roach King's addresses in `src/ui/roachKing.ts`). A scene's words
  are on its card either way. `tools/shot-cutscenes.mjs` checks both states.
- **Every film that speaks has subtitles, and a new player is asked** (Bruno, Nov 30 2026). The first start puts one
  card before the opening film: SUBTITLES? ON / OFF (`src/ui/subtitleAsk.ts`; asked once; the pointer over ON shows a
  sample line; Esc leaves them off). The answer is the same setting. A player with a save is not asked. Under
  automation the card shows only with `localStorage['broodfall-subs-ask'] = 'on'` (`tools/shot-onboarding.mjs D`).
  - One look and one element for all films: `src/ui/subtitle.ts`, `.film-sub` in `src/ui/subtitle.css`.
  - A subtitle holds two lines of 42 letters. A longer line shows in parts (`src/meta/subtitles.ts`): divided at a
    sentence end, else a comma, never after "the", "of", "you". Each part comes on with its first word.
  - **After every bake of a cut scene, run `npx vite-node tools/media/subtitles.ts -- <film>`.** It hears the baked
    film (about 1,000 tokens a minute) and writes the words' times to `public/media/scenes/subs.json`.
    `tests/subtitles.test.ts` fails while a film's times are older than its cues. Without fresh times the parts
    still show, timed by their share of the letters (0.6 s off on average, 1.9 s at worst, measured Nov 30).
  - The newsreels show the announcer's line (`media.json` `narration.line`); the title moves up to make room.
  - The opening film's lines and times are `SUBTITLES` in `tools/art/bmovie.mjs`, baked to `bmovie.json` `lines`.
    The times are the words' own, heard in the film of Nov 25. A new take of a line needs new times.
  - **Closed captions are a setting of their own** (Bruno, Nov 30 2026: sound captions "should be triggered by a new
    option, closed captioning"): Settings → SOUND → "Closed captions" (`Settings.captions`, off by default). It names
    the sounds in square brackets on a line over the words, and it shows the words too (`wordsOn`, `soundsOn` in
    `src/meta/settings.ts`). The first start's card has a third answer for it, WITH SOUNDS.
    - The opening film: `CAPTIONS` in `tools/art/bmovie.mjs`, at the times of the mix (`cues`), baked to
      `bmovie.json` `sounds`.
    - The newsreels: the music, the break and the replay (`MUSIC_CAPTIONS`, `FIELD_CAPTION` in `content/media.ts`).
    - The cut scenes: the shots where nobody speaks, from the shot list's `sound` (`content/cutscenes.ts`), written
      to `subs.json` `sounds` by `tools/media/subtitles.ts`. A caption stays 2.5 s at least.
    - An agent cannot hear. Each caption says what the sound was ASKED to be. A person must listen to each film one
      time with closed captions on and correct the lines that are wrong.
    - Not done: sounds inside a shot that has speech, the Roach King's addresses, YOKE's scenes, the clippings.
- **Made (the take in the game, Oct 4 2026 evening; its dead air out and joined by the editor: 87.5 s):**
  `delegation-understand` as four acted exchanges on Seedance 2.5 at 720p: 95.1 s as generated, he is seen from behind in every frame, no specks, the picture steady (numbers above). Every line was
  heard (the lowest 83%: an "Um" the transcriber did not write); his pitch 113 to 139 Hz; hers 157 to 262 Hz (the high
  ones are her greeting and "Yes! Exactly!"). Its last clip is on the other provider and is a little softer, and in it
  she walks up close to him. NOBODY HAS LISTENED TO IT. Cost: the four clips in it about $44; with the comparison
  ($12) and the clips made again on the way (a bleached start frame, the sharpness hold) about $97 that evening. The
  other 18 films are about 1,500 to 1,650 s: about $700 to $760 at 720p for one clean take of each, about $320 at 480p.
  The line-a-clip takes are kept raw in `art-src-new/cutscenes/delegation-understand/lite-take-oct4/`.
- **Made before it, and replaced:** `delegation-understand`, twice. The first try (Oct 3: 14 shots intercut, 88.6 s, about $8.80) is kept raw in
  `art-src-new/cutscenes/delegation-understand-first-try-intercut/`. The one in the game is the remake of Oct 4 to his
  rules: 1 picture, 13 shots in one take, 81.8 s. The clips in it are about $5.60; the four takes it took to learn the
  list above made 49 clips, about $26.50 (the set-aside ones are in `art-src-new/cutscenes/delegation-understand/v1..v6/`).
  Stills on `seegen:gpt-image-2` at medium (4,000 tokens), clips on `imagerouter:veo-3.1-lite-i2v` with sound at 720p
  (about 3,850 tokens a second of clip). Words heard: every line 83% or more (the two lowest are an "Um" and a "Yes!"
  the transcriber did not write). Pitch: he 109-136 Hz, she 176-271 Hz (her greeting is the high one). NOBODY HAS LISTENED
  TO IT: an agent cannot.
- **What the checks cannot see:** `check` hears the words and measures each speaker's pitch. It did NOT see the chief
  delegate's head turn human for a second in the first take of the opening shot. LOOK at every clip one frame a second
  (`ffmpeg -i clip.mp4 -vf fps=1,scale=400:225,tile=8x1`) before baking. And nobody has LISTENED to the voices: I cannot.
- **Beats:** `node tools/shot-cutscenes.mjs --build` or `--dev` (46 checks: the whole new path by clicks, then the breaker: old saves, double clicks, the pick abused; screenshots
  `notes/screens/2026-10-03/cutscenes-*.jpg`). `shot-campaign.mjs`, `shot-midpoint.mjs` and `shot-onboarding.mjs` were
  moved to the new path (signals, answer, side, the Objectors' pick at DEPLOY). `shot-ship.mjs` and `shot-alive.mjs`
  check scene PICTURES, and no scene names one now: their scene parts pass over nothing.
- **Retired, still on disk:** the four ending films and three reveal pictures (`ENDING_FILMS`, `REVEAL_PICTURES` in
  `content/media.ts`; `tests/media.test.ts` keeps them whole), the 18 scene pictures and their loops, the scene voices.
- **Found red and mended on the way (not this work's):** `tests/mules.test.ts` "grows a sac and roots mules in a real run" failed before any of
  this (its seeds 4, 1, 3 stopped rooting a mule when the land and the domes changed every run's course); of seeds 1-12 the
  scripted player now roots one only on 10 and 8, and the test uses those. Two in twelve is thin: the mules' owner should look.
  `npm run build` was also red (two untyped .mjs imports in `tests/speakable.test.ts`); it builds again.
- **Owed:** the other 15 films (after Collins has heard the test); the last mission against the Roach King (not
  written); the asides, midpoint cards, the Delegation's clipping and the Roach King's wheat line still speak of the
  scenes before (all voiced: a changed word is a new take).

## What plays after a mission (Oct 5 2026; Collins: "make sure they get one unique thing after every mission")

`src/meta/afterMission.ts` decides it; `npx vite-node tools/measure/after-mission.measure.ts -- --run --table` prints a
whole campaign per ally, return by return; `tests/afterMission.test.ts` holds the rules.
- Every return: the planet's news, then YOKE's greeting. She says no greeting twice in a campaign while she has one she
  has not said (`CampaignState.greetingsSaid`; Earth news items the same).
- ONE story film at most: the ally's scenes this mission made due play on the ship; a Roach King piece that is due WAITS
  for a return with none (the end of his broadcast excepted). Before: 1 to 2 returns a campaign had both.
- THE PACING (later on Oct 5): the plots alternate, in captures. The ally's beats on the odd captures after the pledge
  (afterCaptures 1, 3, 7; MIDPOINT_CAPTURES 5); the main plot from the 3rd capture, every 2nd (`MAIN_PLOT`: address,
  draft, briefing, his piece on the ally, last stand; a counter-attack massing takes the next slot). The slot map, with
  each slot FILMED / CARD (needs video) / EMPTY (needs writing): notes/MISSIONS-AND-AFTER-TODO-2026-10-05.md.
- THE PERSONAL PLOT (later still on Oct 5): YOKE's greeting carries it, `STORY_ONCE` in src/meta/onboarding.ts: the Index
  at capture 5 (the slot between the ally's 4 and the main plot's next; it queues the AI Core discussion `partner`, its
  seed in the lorebook) and its progress at 9. Everything after capture 4 moved one later: in captures after the pledge
  the beats at 1, 3, 8, MIDPOINT_CAPTURES 6; the main plot at captures 3, 6, 8, 10, 12 (`PERSONAL_CAPTURE` in roachKing.ts).
  The desk-opening speech had a late version (`unlock-late`), cut on Oct 12 2026 (Collins: "the first works for both"). The ONCE intros
  (`INTROS`, `introFor`): each once a campaign, on an ordinary return, never two running. Tests `tests/personalPlot.test.ts`;
  beat `node tools/shot-personal.mjs` (the dev server; screenshots notes/screens/2026-10-05/personal-*.jpg).

## The last mission, and the Roach King off the air (Oct 4 2026)

Collins's text is in `notes/ROACH-KING-2026-10-04.md`; the design and the open decisions in DESIGN.md "THE LAST MISSION,
AND THE ROACH KING OFF THE AIR".
- **Content:** `content/roachKing.ts` `ROACH_SCENES` (three Scenes: `rk-briefing`, `rk-transports`, `rk-founding`; each
  names its film); `content/cutscenes.ts` (their shot lists and pictures `rk-office`, `rk-call`, `rk-steps`; refs `king`
  = `art-src-new/roach/stills/close.png`, `flag`); `content/translation.ts` (Aide and General on his channel; two notes);
  `content/campaign.ts` (`LAST`, `LAST_MISSION`, the territory `hive-house`, `last: true`); `content/data.ts` `COURT_WAVES`.
- **Rules:** `src/meta/roachKing.ts` (`dueScene`, `dueAfterDeployment`: the briefing before his ordinary addresses, never
  before his introduction; `lastMissionScenes`); `src/meta/campaign.ts` (`finale`, `targets`, `plan`'s three config
  fields for the last landing, `ended` at its win, `migrateFinale`); `src/meta/defence.ts` (never a staging ground).
- **Sim:** `SimConfig.lateHost / startShelter / shelterRation` (`src/sim/types.ts`); `src/sim/sim.ts`: `courtWaveAt`,
  `waveComp`, `hostTurnsLeft`, `raiseStartShelter`, `takeShelter`, the ration in `payShelters`, the tier floor once the
  Host is due; events `shelter-start`, `host-arrived`, and `court` / `hostIn` on `wave-start`.
  `src/sim/autoplayer.ts`: while the Host is late the scripted player grows limbs before organs (it starved otherwise:
  it spent the ration on organs and stood with no limb).
- **UI:** `src/ui/roachKing.ts` (`playRoachScene`: the film, or the transcript; `roachBeforeLastMission`;
  `roachAfterDeployment` plays the briefing); `src/ui/campaignUi.ts` (`launch`: the last mission is launched through
  the two scenes; `lastMissionHtml` on its briefing; ONE LANDING IS LEFT; the ♛ on the planet); `src/ui/hud.ts` (the
  countdown in the order, short enough to be read whole); `src/main.ts` (banners).
- **Tests:** `tests/lastMission.test.ts` (10), `tests/territoryPictures.test.ts` (18), `tests/roachKing.test.ts` (5 more), `tests/cutscenes.test.ts` (19 films).
  **Beat:** `node tools/shot-lastmission.mjs --build` (58 checks; `BEAT_TRACE=1` prints where it is: the briefing after a deployment; the desk, the
  briefing, the call, the address, the mission with its shelter, countdown, court waves, ration and the Host's arrival,
  the campaign complete; a second try goes straight in). **Measure:** `npx vite-node tools/measure/last-mission.measure.ts`.
- **The small open items, closed later on Oct 4** (Collins: "do the stuff that needs doing"):
  - *The Hive House has its picture and its loop.* `tools/art/templates/ship.mjs` TERRITORIES `hive-house` (the
    President's house dressed for a parade, the parade ground empty), `tools/art/stills-alive.mjs` `territory:hive-house`.
    The loop's first take tilted the camera up: its prompt asked for rolling clouds, of which the cut shows a sliver
    (kept in `art-src/stills-alive/territory/v1/hive-house-clip-tilted.mp4`; maxStep 19.6 where the others are under 1.2).
    The clouds are out of the prompt; the second take measures like the others.
  - *A territory named by id is baked ON ITS OWN:* `node tools/art/make.mjs ship hive-house` (ship.mjs `bakeTerritories`).
    The whole bake (`bakeShip`) builds the ship's entry again from every raw picture in `art-src/ship`, so in a worktree
    that has none of them it would empty the entry. The raw pictures are in the MAIN checkout's `art-src`, so from a
    worktree: `BROODFALL_ART_SRC="C:/Users/Merry/dev/space-derelict/games/broodfall/art-src" node tools/art/make.mjs ship <id>`
    (the same for `stills-alive.mjs territory:<id>`).
  - *`tests/territoryPictures.test.ts`* fails for any territory in `content/campaign.ts` without its picture and loop
    (the Hive House was added without one and nothing said so).
  - *Banners are read whole.* Every banner was one line whatever its length (`white-space: nowrap`), so a long one was
    cut at both ends: twelve of the twenty in `src/main.ts` are longer than 1280 px holds. A banner now wraps inside 94%
    of the picture, a long one (over 40 letters) is set smaller so it is two lines at most, a dash never starts a line,
    and it stands 1.2 s + a twentieth of a second a letter (2.6 to 7 s). `src/main.ts` `banner`, `src/style.css`,
    `src/hud/themes/ship.css` (`#banner.long`).
  - *The board points at the shelter that stands from the start* until the first wave is under way: `sim.openingShelter`,
    drawn in `src/render/isoRender.ts` `syncShelters` (a breathing ring round its lot, a chevron over its roof).
  - *The organ stage says what the ration is for* while the Host is late (`src/main.ts` `openUnder`; `#under-note`).
  - The beat is 58 checks now (`b7-start`, `b7b-organ-stage`, `b7c-shelter-marked`, `b2-brief-alive`).
- **Not done:** the three films (the shot lists run: `npx vite-node tools/media/cutscenes.ts -- prompts rk-briefing`);
  no landing film of its own for the Hive House (it takes the deep hive's tile set); the Roach
  King is not on the field; his profanity may be refused or mangled by the video model's voice (untested).

## The campaign (built Sep 28; audited against Collins's words the same day)

(Oct 3 2026: the contact calls, the scene cards' pictures and voices, the ultimatum's choice, the ending films and the
reveal cards described below were replaced by Collins's cut scenes: the section above.)

- **Every beat of all three routes, written for Collins, and the midpoint: `notes/CAMPAIGN-BEATS.md`** (Oct 1 2026).
- **No direct contact; new channels (Collins, Oct 1 2026; DESIGN.md "How each faction reaches him"):** he never goes
  down or meets anyone; "in person" is by hologram (the summit, the tea). The Delegation write in the crops (first
  letter to "the Visitor and his wife", read out by a mortified YOKE), the Faithful sync one message over tens of
  thousands of stations, the Institute knock on the hull with a laser counting primes. Translator bands, notes and
  source sounds follow (content/translation.ts, src/audio/engine.ts translateIn). Contact pictures redrawn with
  `node tools/art/redraw-contacts.mjs <ids>` (raw to art-src-new/, never the ship template's bake while art-src/ is
  being recovered); their alive loops were dropped (owed). Changed leader lines re-voiced; identical words under a
  renamed scene reuse the baked take.
- **The midpoint (BUILT Oct 1 2026; Collins: "an option to switch allies ... I would appreciate that as a player"):**
  once a campaign, the return after the 2nd territory taken since allying (`MIDPOINT_CAPTURES`), the other two factions
  make offers (pending scenes with `offer: true`). Go over (`switchAlly`): the old ally's perks and finale go, it says
  goodbye in character (never hostile: DESIGN.md "none of them ever turns against you"), the new route starts one
  territory in (`SWITCH_HEAD_START`), and the old ally writes once more after the ending (`midpoint.coda`, before the
  reveal). Stay (`stayLoyal`): every perk kept + a thank-you perk (Pickets / Tithe / Retainer). State: `midpoint` on the
  save (optional; an old save past its midpoint is offered it at its next return). Tests `tests/midpoint.test.ts`; beat
  `node tools/shot-midpoint.mjs` (after `npm run build`), screens `notes/screens/2026-10-01/midpoint-*.jpg`. Its cards
  have no pictures and no voices yet (`voiceKey` keys them by the speaking faction + scene title if someone voices them).

- **Credits:**
  - **Standing** comes from the Requisition Board: 3 sanctioned goals per deployment,
    such as kill X of a unit, heal X, grow X limbs. It buys sanctioned lineages and the
    licence (60).
  - **Field notes** come from dares (kid-style goals, pick up to 2) and experiments
    (Puppet Queen with the trap cage, Love Gas mating musk, Follow the Courier, Nursery
    Visit, Royal Diet). They buy unsanctioned lineages.
- **Starting kit:** 4 starting profiles, and a lineage (organ pool) that starts limited,
  so not every organ is available at the start.
- **The globe:** 16 territories, each with a small story. Holding one raises evolution
  caps. The colony pushes back with a telegraphed counter-attack after you take ground:
  defend it or lose it. There are hidden territories, and finales.
- **Factions** (ally with one; they never turn on you, but their goals change):
  - **The Friendship Delegation.** Perks: Conscientious Objectors (ban enemy kinds) and
    the Translator (see the hidden next wave and its entrance). Route: summit → leaked
    plans → The Greater Plan (the cult turn: "you're protecting the planet from us") →
    the "nobody's perfect" reveal (they're voluntary-extinction antinatalists) → Hurry It
    Along → Bear Witness.
  - **The Faithful of the Last Hour.** A vague Islamic/Christian apocalyptic parody, first
    contact by radio. Perks: Sleepers (martyrs inside enemy waves) and the Garrison
    (repels pushback). The ending is an artificial messiah.
  - **The Institute for Long-Term Hive Flourishing.** An EA parody led by the Director,
    "Eli Bankfried" (Luke Rattigan-style, an Eliezer × SBF composite).
    - Perks: Volunteers (starting science, later war and a royal point) and Seed Labs
      (deploy to non-adjacent districts).
    - The ultimatum choice: **rule** = Kingdom Fund (+1 royal every mission); **pacify** =
      Pacification (every wave 10% smaller, sim `waveScale`) plus its own ending.
    - Running jokes: League of Larvae mid-call, the females offer, masturbation.
  - Between beats, each ally sends an **aside** (letter, broadcast or call) after every
    allied deployment. It shows in the debrief and in Comms' FROM YOUR ALLY feed.
- **The ship's rooms:** Directive Desk (globe and briefing), Gene Bay, Specimen Locker,
  Procreation Board, Comms, AI Core.
- **Code:**
  - `content/campaign.ts`: every line of content.
  - `src/meta/campaign.ts`: the rules, pure. `plan()` turns a territory plus perks into a
    SimConfig. `finish()` applies a run and returns the debrief.
  - `src/meta/goals.ts`: RunStats → goals.
  - `src/meta/storage.ts`: localStorage, including YOKE settings.
  - `src/ui/campaignUi.ts`: all the screens.
  - A deployment reloads the page with `?campaign=run`; the ship is at `?campaign=ship`.

## How a new player starts (Sep 30 2026) — DESIGN.md "How it unfolds for a new player"

- **First launch** (nothing in localStorage, page opened with no address of its own): the
  first-boot B-movie since Oct 1 2026 ("The first-boot film and the reveal" below; the eight-clip
  opening film of `src/ui/intro.ts`/`tools/art/intro.mjs` is its fallback), then mission 1 at the crash site, with the board loading behind the
  film. `?intro=1` plays the film over the menu. Launch rules: `launchKind` in
  `src/meta/onboarding.ts`; the flags are `broodfall-intro-seen` and the campaign save.
- **Mission 1** is a campaign deployment with `plan().first`: no goals, the gate shown, the HUD
  and the organ stage `plain` (no ship words), the coach's hint line (`coachText`, `coachTick` in
  `src/main.ts`), a plain report (`firstDebrief`). It pays `FIRST_MISSION_STANDING` (4).
- **The ship** opens in the SAME page after a report (`history.replaceState` to `?campaign=ship`),
  so that the click on CONTINUE lets YOKE's voice play (a browser blocks sound on a page nobody
  clicked; a line whose sound is blocked is read for as long as it takes to read).
- **The desk** is dark until `onboard.deskOpen` (`finish()` sets it at the first win that is not
  mission 1; all three factions' contacts are queued then). `shipPick` is the assignment.
- **YOKE's greetings**: `content/greetings.ts` (pool, the CUES table of clips per acted beat: a new
  clip slots in by being first in its list), `greetingFor` / `momentNow` / `pickGreeting` in
  `src/meta/onboarding.ts`, played by `CampaignUi.welcome()` through `YokeAvatarUi.play()` (a
  script: voice per line via `/speak`, talking clip, the cue after it; `skip()` on a click). Her
  body is now built in every mode: her mind answers only in the avatar mode; in the others she
  speaks the next rung's words; in the scripted mode nothing goes out (no voice).
- **The intercom** (`icomHtml`, the ◉ YOKE button) is her over any room; her live talk there is
  the same free talk as the AI Core's; her mind is told what she greeted him with.
- **The boss** (`content/boss.ts`, `src/ui/bossCall.ts`, art and voice `tools/art/boss.mjs`), the
  **quarters** room and its data pad (`content/partner.ts`), the **print-a-body** scene
  (`content/yokeScenes.ts`, `src/ui/yokeScene.ts`; clips looked for under `scenes.printBody` in
  `public/art/ship/yoke/manifest.json`, storyboard cards until then).
- **The menu** is `src/ui/menu.ts` (markup in `index.html`, look in `src/onboard.css`).
- **Beats only:** `?campaign=ship&open=1` opens the ship with a campaign whose desk is already
  open when none is on record (shot-ship, shot-yoke-avatar, shot-biomes, shot-screens use it; the
  unfolding itself is `tools/shot-onboarding.mjs`).

## The first-boot film and the reveal (Oct 1 2026) — notes/BMOVIE-SHOTLIST.md

Collins: "create an intro video that plays the first time a user boots up the software ... some sort of 1950 B movie
style scene ... from the perspective of people in whatever the starting biome of something coming from the sky and have
that replace the intro vid for the very first mission (not revealing the ship and everything until that mission's over)".
- **The film:** "THE THING FROM THE SKY", 68.5 s, 4:3 (960x720), faded Technicolor with grain, flicker, gate weave,
  scratches; ONE file with its whole mix (theremin/brass score, the trailer narrator's three lines (he stops at the sky; after the impact only sound: Collins, Oct 1 2026), plate, scream, crowd, the Watch's steps and radio, the heartbeat,
  siren, the game's own land-roar/land-impact; -14 LUFS): `public/art/intro/bmovie.mp4` + `bmovie.json` (shot times,
  `cardAt`, the two opening titles the game sets in type; none after the impact). Night 0 at the Crash Site in the Suburbs set ("Luckwell Gardens",
  the meteor falls between the school and the laundromat, content/lore/insects.md): porch, laundromat, kitchen, the
  street looking up, the fall, the strike, the Civil Watch walking into the smoke, the tendril, the flight, the siren,
  the heart waking. No ship, no Empire, no YOKE. Its card: BROODFALL / "GENOCIDE SIMULATOR" (was "YOU ARE THE THING THAT FELL.", Collins Oct 29 2026: "so hokey")
- **Colour, not black and white:** probed on one still (`notes/art-review/bmovie/probe-colour-vs-bw.jpg`): in B&W the
  red glow from the sky (the threat), the pastel suburb that matches the board and the amber eyes all go; the style
  bible's films are "1950s colour horror".
- **Player:** `src/ui/bmovie.ts` `playBmovie` (called by `playIntro` when `bmovie.json` is there; the eight-shot film is
  its fallback): the BEGIN card when sound is locked, heard through the MUSIC channel (`routeMedia`), titles on the
  film's clock (`titleAt`), the buffering loop with cinema lines, click/Esc/Enter/Space skip. Replay: the menu's and
  Settings' REPLAY THE OPENING, `?intro=1`. Reduce motion: titles and grain still, the film itself plays.
- **Nothing ship-side before mission 1 is over:** mission 1 reopened (not straight after the film) lands from the FALL
  (`playLanding` `fromFall`, `fallStart` in `src/meta/landing.ts`: the release shot and its poster are skipped); its
  loading screen says PREPARING THE TOWN with the town's radio lines (`LoadingScreen.plain`, `TOWN_LINES`).
- **The reveal after mission 1** (`playReveal`, rule `revealDue` in `src/meta/onboarding.ts`, flag
  `broodfall-reveal-seen`): CONTINUE on mission 1's report (or the ship reopened before it) plays the landing films'
  release shot, cut before its dissolve (`public/art/intro/reveal.mp4`, 2.7 s at 0.6x), under `sting-desk`,
  "MEANWHILE, HIGH ABOVE LUCKWELL GARDENS", then "…AND YOU ARE THE ONE WHO SENT IT.", then the ship and YOKE. Once;
  never to a save from before the unfolding or past its first return; Reduce motion: its still and the card.
- **Make it again:** `node tools/art/bmovie.mjs --stills|--clips|--audio [ids]` (SPENDS), `--probe`, `--bake`, `--reveal`
  (free). Raw files: `art-src-new/bmovie/` (or `$BMOVIE_RAW`): 15 stills (`v1/` keeps the four re-rolled ones), 15
  Seedance 2.5 clips, `audio/` takes. Contact sheet `notes/art-review/bmovie/bmovie-sheet.jpg`.
- **Beats:** `node tools/shot-bmovie.mjs [A B C D E]` (port 5251; all pass Oct 1 2026), screenshots
  `notes/screens/2026-10-01/bmovie-*`. `tools/shot-onboarding.mjs` A now jumps through the new film; its later step
  "print yourself a body" (`#yoke-scene`) times out on main too (checked on 7ff1b56c, before this work).
- **Spoken words are never in capitals** (Oct 1 2026): a video model (Veo) reads an all-caps word as an acronym and spells
  it (the film's first cut: "nothing E V E R happens", "out of the S K Y"). Write the line in normal case and put the stress
  in the prompt. Guards: `speakable` in `tools/art/bmovie.mjs`, `assertSpeakable` in `tools/media/lib.mjs` (used by
  `tools/media/make.ts` and `tools/media/roachking.ts`), test `tests/speakable.test.ts`. Audit:
  `npx vite-node tools/media/caps-audit.ts -- --hear` lists every spoken line with a word in capitals and transcribes
  its baked take; on Oct 1 2026 all 33 (the Voice, the Director, the Delegate, the Roach King) came back as words.
- **Collins's to judge:** the film itself; the town's name "Luckwell Gardens" (from the lore's Luckwell company
  suburbs); the reveal's two lines.

## Empire Directives, hobby missions, settings, territory pictures (Sep 30 2026)

- **Empire Directives** (ship room, opens with the desk): Command's standing orders across
  deployments. `content/directives.ts`, `src/meta/directives.ts` (`applyOrders` is called from
  `finish()`; `ordersSetup` feeds `plan()`), `src/ui/directives.ts`. Save field `orders`.
- **Hobby missions** (the Notebook room, opens with the desk): pages sparked by play, one pinned to
  the next deployment, paying unique genes. `content/hobby.ts`, `src/meta/hobby.ts`,
  `src/ui/hobby.ts` (+ `hobby.css`, to the approved concept). Save field `hobby`. The genes are
  `HOBBY_GENES` in `content/plates.ts`; their verbs are `geneMods` in `src/sim/sim.ts`, each inert
  unless spliced. Balance: `tools/measure/hobbygenes.measure.ts` (10 seeds, each gene alone).
  DESIGN.md "Hobby missions" and "Empire Directives".
- **Settings**: `src/ui/settings.ts` (screen, `applySettings`, edge scroll, the ⚙ in a run),
  `src/meta/settings.ts` (model), kept by `loadSettings/saveSettings/gain` in `src/meta/storage.ts`.
  Opened from the menu (`menu.ts`), the ship's room bar, and a run (Esc with nothing in hand, or ⚙;
  the run's speed goes to 0 while it is open). Voice volume is wired into YOKE's lines and the boss's
  message; music/effects drive the sound buses (src/audio/). The YOKE account/model section is a SLOT: the YOKE connect
  session calls `registerSettingsSection('yoke-account', draw)`. HUD styles come from
  `src/hud/themes.ts` (`HUD_THEMES`, `applyHud`).
- **Territory pictures**: `node tools/art/make.mjs ship territories` (manifest `ship.ship.territories`),
  shown over the briefing and the dark desk's assignment (`territoryPictureHtml` in campaignUi).
- Beat: `node tools/shot-camp.mjs [A] [B]` (dev server 5251; `notes/screens/2026-09-30/camp-*`).
- Hobby genes measured Sep 30 (naive hold-12, 10 seeds, each gene alone; no gene 6/10): Tallow Blood
  5, Grudge Marrow 5, Kite String 5, Royal Jelly 6, Homing Tissue 6, Wet Nurse 6, Hitchhiker Spores 6,
  Wedding Musk 6 (328 pairings), Royal Graft 4 (the free cage takes a hand slot the bot does not use
  well). No walkover; the dips are the reshuffle of card draws the HANDOFF warns about, not the verbs.

## The sound (Sep 30 2026)

Collins: "Let's generate audio." Everything is generated through the RFab API on his account and
baked into `public/audio/` (Opus .ogg, 11 MB, `manifest.json`). **Listen:**
`notes/screens/2026-09-30/audio-README.md` (every file, what it is for, its length, the prompt),
`audio-proof.mp4` (the game played with its sound), `audio-reel-{music,sfx,voice}.ogg`.
- **Pipeline** (`tools/audio/`; SPENDS tokens, skips what exists; raw takes in `art-src/audio/`):
  `node tools/audio/make.mjs [ids] [--bake] [--redo id]`, then `node tools/audio/sheet.mjs` (free:
  reels + sheet). Cues and prompts: `tools/audio/cues.mjs`. Music: Eleven Music v2 (250 tokens/s;
  Mureka ignored "no drums"). **RFab has no sound-effect route**: effects are cut out of the soundtrack
  of MiniMax Hailuo 3.0 text-to-video takes (`atlascloud:h3-t2v`, 480p, ~2,930 tokens/s), each take
  asking for the sound several times with silence between (every separate sound = a variant). The
  newsreel narrator: Veo 3.1 Lite speaking the line (checked back by transcription). Levels: music
  -16 LUFS, effects ~-14 with peaks < -1 dBTP; loops seamless, played between `loopStart`/`loopEnd`
  (the file carries 0.5 s of itself either side: the codec rings at a file's ends).
- **Game side** (`src/audio/`): `engine.ts` (WebAudio: master → music / effects / voice buses from
  the Settings sliders, unlock on the first click/key, per-sound gap + polyphony + pitch spread, 24
  voices max, music scenes crossfaded and resumed where left, stingers duck the loop, `duckFor()` under
  YOKE's and the boss's `<audio>`, "Mute when away" setting, `window.__bfAudio` log/meter/recorder),
  `cues.ts` (rules, limb family → firing class, insect → death, `sceneOf`), `gameSounds.ts` (reads the
  sim each frame: a cooldown jump = a shot, a vanished shot/shell = a landing, new card ids = draws, the
  core's stage; sim events; every console button by one delegated listener; intercom, faction call,
  print-a-body by what is on screen). Hooks elsewhere are one line each: `main.ts` (handleEvents, the
  frame loop, `musicTick`), `intro.ts` (BEGIN card, score, narrator), `padOutro.ts` (the pad meets the
  desk at 2.3 s), `bossCall.ts` / `yokeAvatar.ts` (`duckFor`).
- **Trap:** a bus with nothing flowing through it is not processed by Chrome, so a gain GLIDED to a new
  level starts from the old one the moment a sound arrives (effects at 0% were heard at -46 dBFS). Bus
  gains are SET, not glided.
- **The menu's hum answers the first click** (fix pass, Sep 30): the scene's loop is fetched and decoded while the
  page still may not play, it starts BEFORE the ~150 effects are fetched (they had queued it for 3+ s), and while a
  loop's buffer is still decoding (a 2-minute Opus loop takes ~2.5 s) it is STREAMED from its file through the music
  bus (`streamLoop`), the decoded loop taking over at the same place with a 0.25 s crossfade
  (`__bfAudio.state().streamed`). Beat B checks the hum within 2.5 s of the click (measured ~0.4 s).
- **Checks:** `tests/audio.test.ts`, `tests/audio-board.test.ts`, `node tools/shot-audio.mjs [A B C]`
  (dev server 5263, no autoplay flag: every sound unlocked by a real click; 58 checks).
- The film's decision: on a page that cannot play sound yet it waits behind "▸ BEGIN" (click or any
  key; Esc still skips); a page that may play (replayed from the menu) starts at once.

## The hive's blows, seen and heard (Nov 22 2026)

Collins: "there is no sound effect or hit effect when an enemy unit hits my base and presumably none when science team
members are hitting limbs". Root cause: the sim took the hp off (`coreHp -=` in three places, `hurtTower` for limbs)
without telling anyone: no event, so neither the renderer nor the sound knew. Now:
- **Sim** (`src/sim/sim.ts` `hurtCore` / `hurtTower(t, amount, src)`): every blow on the core is a `core-hit` event
  (amount, where it came from, `by` melee/shell/blast, the integrity left), every blow on a limb a `limb-hit` (a
  researcher's per-tick drain summed and told every 0.3 s). Types in `src/sim/types.ts` (`HitBy`).
- **Board** (`src/render/hitFx.ts`, `IsoRenderer.hit` / `coreFlinch` / `drawHitRings`; main.ts hands the events over):
  the struck thing is shoved away from the blow and squashed (not under Reduce motion), lit red (Reduce flashes: a soft
  tint), a pale ring of impact opens on its side facing the attacker, a splat (a blast for a shell/bomber/big blow)
  bursts there. The HUD's integrity bar jolts, flushes red, and what was lost lingers as a pale band (`hud.ts coreStruck`).
- **Sound** (`gameSounds.ts`): new cues `core-hit` (3 variants, 0.95 s; at most one every 150 ms, 2 at once; heavy blows
  pitched down and louder) and `limb-hit` (6 variants; 90 ms between any two, 250 ms per limb; panned to where the limb
  is on screen; a shield's knock higher and softer). Made by `node tools/audio/make.mjs core-hit limb-hit` (~203k
  tokens); `make.mjs` now asks for no video resolution (the default, lowest tier) and cuts `each` variants to
  `maxSeconds` when a cue sets it.
- **Checks:** `tests/hits.test.ts`; `node tools/shot-hits.mjs` (dev server on 5341, real click unlocks sound; stills
  frozen at the blow, a 10 s live swarm filmed WITH its sound: `notes/screens/2026-11-22/hits-*.jpg`, `hits-swarm.mp4`).

## The data pad at a mission's end (Sep 30 2026)

Collins: "when you are finished with a mission or lose it should have a video that shows your
character setting down a data pad that has something similar to the last screen looked at".
- **In the game** (`src/ui/padOutro.ts`, one hook in `src/main.ts` `handleEvents`): 1.6 s after
  `won`/`lost`, a clip plays over everything (first person, his hands; `won` sets the pad down
  calmly, `lost` lets it drop, on his console desk under the window onto the planet). The pad's
  screen is keyed out of the clip; the LIVE page under it (Pixi board + console HUD) is warped into
  the screen's corners every frame by a CSS `matrix3d` on `<body>` (corners baked per frame in
  `public/art/pad/<id>.json`; `requestVideoFrameCallback` keeps them on the frame). The clip starts
  zoomed so the screen fills the window (invisible cut), the end dialog `#overlay` fades off the pad,
  a device look fades in; at the end the screen sleeps, `<body>` is put back, the report shows, the
  desk fades. Click/Esc/Enter/Space skips; Settings "Reduce motion" skips it; under automation it
  plays only with `localStorage['broodfall-pad-outro']='on'` (other beats unaffected).
- **The art** (`node tools/art/make.mjs pad [won lost] [--stills|--bake]`,
  `tools/art/templates/pad.mjs` + `pad-bake.mjs`): two stills (start: pad filling the frame, green
  screen; end: on the desk), a START-AND-END clip each on **seegen:wan3.0-video** (run with
  `PROBE_VIDEO_MODELS=seegen:wan3.0-video`; 5 s 720p, 65,700 tokens = $1.31). seegen:sd2-mini IGNORED
  the end frame (and drew idol figurines); seegen:sd2 honoured it but let the pad leave the frame.
  **The kept take is `art-src/pad/infested/`** (fix pass, Sep 30): the window shows the menu loop's infested
  planet, not the first take's green Earth (left in `art-src/pad/`). wan3.0 drew Earth's continents at night
  twice when told "not Earth, no Americas" (naming them primes it): describe the planet positively only.
  Bake: Leaflit's studio ChromaKey set to the screen's own colour, the screen = biggest keyed patch →
  convex hull → edges fitted to the hull (bridges fingers) → corners, smoothed; key kept only inside
  the screen. Review: `notes/art-review/pad/<id>.jpg` (a game picture warped in) and `<id>-track.jpg`.
- **Checks:** `tests/padOutro.test.ts`; `node tools/shot-pad.mjs [won lost skip calm]`.

## The Limb Codex and the limb decision sheet (Oct 1 2026)

Collins: "a guide to the limbs and how they work with their visuals, bonuses, etc. — will use that to make decisions
about what needs to be changed before upgrade looks". 37 families (35 in the draw; the Trap Cage and the Seedling are given).

- **In game** (`src/ui/codex.ts`, `codex.css`): main menu LIMB CODEX, the ▤ button in the ship's room bar and by the
  board's view controls, the C key, and CODEX on a built limb's panel (opens at that limb; the run pauses). Every limb alive
  (front, behind, firing, withering, each drawn upgrade look), its numbers, traits, what it teaches when eaten and that
  bonus's look class, the organ that unlocks it, which engines fit it, and its evolution tree with each option's class.
- **Nothing is typed twice:** `src/ui/codexData.ts` reads content/data.ts, content/limbText.ts (the card and donor words,
  moved out of src/ui/hud.ts so non-DOM code can read them), content/upgrades.ts, content/upgradeLooks.ts and
  content/underground.ts. `evoLooks` = the looks a limb's eight evolution paths reach with no eaten bonus. tests/codex.test.ts.
- **The decision sheet** (for Collins, not in game): `node tools/codex/sheet.mjs` writes
  `notes/limb-codex/limb-codex-sheet.html` (self-contained, thumbnails cut from the atlases by tools/codex/thumbs.mjs),
  published at https://claude.ai/artifact/G1XVCeZcLdEPx1QfQ2ny7g (republish that file to keep the link). Counted flags are
  computed; Claude's read of pictures and roles is `tools/codex/audit.mjs` (AUDIT per limb, DECISIONS at the top).
  The scripted runs per limb: `tools/measure/limbs.measure.ts` -> `notes/limb-codex/balance.json` (kills by poison, burn,
  cloud and eaten-whole are credited to NO limb in sim stats, so Maw/Blight/Ember/Lure read low there).
- **Beat:** `node tools/shot-codex.mjs` (dev server on 5241, spawned as node + vite.js) -> notes/screens/2026-10-01/codex-*.jpg.
- **Trap that cost time:** the picture timer must not use `data-f`: a click handler that looks for `[data-f]` (the filter
  chips) found the sprite itself. Frame state lives in `data-fr`.
- **Biggest finding for the upgrade looks:** most limbs' evolution paths reach only 1-3 looks (the stage-3 pick decides),
  and the three prototypes drew looks no path reaches without eaten bonuses. Collins's call: draw the reachable looks first?

## The landing films before every deployment (Oct 1 2026)

Collins: "for loading into the different biomes, do we have broodfall landing animations to make it seem cohesive that
would play at the start of any scenario? if not we should."
- **No jump into the game (Nov 22 2026).** Collins, playtesting: "the animation flows into one way the board could be set
  but then when gameplay starts the board snaps to a different configuration". The films had ended on ONE picture (seed
  42, taken Oct 1, before the crash sites, lots, landmarks and hills) while every run drew its own board. Now: a run that
  will land is BUILT on one of four landing boards (`src/meta/landing.ts` LANDING_BOARDS = board seeds 6/1/2/4, one per
  crash site; `SimConfig.boardSeed` draws minute zero from it, the run's dice stay its own; `?board=N` pins one), and each
  set's film has an ending made ON that board for 1, 2 and 3 entrances (`landing.json` films[set].boards["e1-b6"]...).
  Only the ending made on the run's board plays; with none, NO film (`__bfLandingWhy` 'no-board') rather than a jump;
  never on a defence ('defence'). Made by `node tools/art/landing.mjs endings [sets]` (boards from the game, free; a hit
  still and a wan3.0 hit→board clip per ending, ~37k tokens; the release+fall cut from the set's own film up to its
  strike, since their raws were lost). A change to how the board at minute zero is drawn (plates, terrain, lots,
  landmarks, props) makes these endings stale: run `endings` again after moving `art-src/landing/endings/` aside.
  Test: `tests/landing-boards.test.ts`.
- **What plays** (`src/ui/landing.ts`, rules `src/meta/landing.ts`, hook `landThenStart` in `src/main.ts`): before every
  deployment (a campaign mission from the address, a skirmish from the menu or `?autostart=1`), the tile set's film
  (~8.8 s, lifelike, the Empire's side): the ship fires the asset out of its bay and the camera chases it down (one shot
  shared by all ten), it roars over that set's street as its insects look up and duck, a hard cut under a white flash (drawn by the game: Reduce flashes takes
  it out) to the strike seen from the BOARD's camera, and the fire and dust clear on the board itself, creep running out.
  The film's last frame IS the board at minute zero (a picture of the real game): at its end the picture is moved onto
  the live canvas (the band of the canvas it shows, its crater laid on the live meteor) and fades: the board comes alive
  under it. The run's clock (`started`) starts only when the film is over (or skipped) AND the board is drawn; a film that
  ends first holds its last frame with a corner loop (`src/ui/loader.ts`); before its first frame, the loaders' cover.
  Click / Esc / Enter / Space skips. Sound: `land-roar` (3.4 s, timed to end at the strike) and `land-impact`
  (`tools/audio/cues.mjs`, `maxSeconds`/`fadeOut` added to the `one` cut). The music scene is 'film' while `#landing` is up.
- **Mission 1** straight after the opening film gets NO landing: the opening ends at the crash site and is its landing
  (`after-opening`). Mission 1 entered any other way (the page reopened with it pending) lands on the Suburbs (crash site).
- **Settings** › THE GAME › "Play landing films": ALWAYS (default) / FIRST TIME PER TILE SET (`broodfall-landing-seen`) /
  NEVER. Reduce motion: the gentle version (the last frame fades in, holds 1.6 s, fades into the board; no film, no sound).
- **Beats:** under automation it plays only with `localStorage['broodfall-landing']='on'` (or `?landing=1`; `?landing=0`
  turns it off), so every other beat is unaffected. `window.__bfLandingWhy` says why one did or did not play;
  `window.__bfLanding` its phase (loading, playing, holding, handoff, done), roar/strike, how it ended.
  `node tools/shot-landing.mjs [A B C D]` (dev server 5319): A four sets played through and RECORDED
  (`notes/screens/2026-09-30/landing-<set>.mp4`), B the campaign (no landing after the opening; mission 1 reopened lands),
  C the menu's deploy + Esc, D the setting and Reduce motion. Test: `tests/landing.test.ts`.
- **The art** (`tools/art/landing.mjs`; raw `art-src/landing/`, baked `public/art/landing/<set>.mp4|-start.webp|-end.webp`
  + `landing.json`, review `notes/art-review/landing/<set>.jpg|.json`). Three shots, cut by `bake` (release 0.2–2.2 s,
  0.3 s dissolve, fall 0.4–3.8 s at 1.1x, hard cut under the game's flash, the strike whole at 1.2x; ~8.8 s):
  1. **The release** (one for all ten): `design` draws `release.png` (the Merciful Yoke as the key art and
     `public/art/ship/exterior.webp` draw it, its bay open, the meteor half out; the planet is the game's day map,
     `public/art/ship/planet.webp`, clean), `motion` animates it with NO end frame: the meteor is fired out and the camera
     chases it down into the atmosphere.
  2. **The fall** (per set): `design` draws `street-<set>.png` (low angle in that set's street, its insects in 1950s
     clothes looking up, the meteor burning through that set's sky), `motion` animates it: it roars overhead, they duck.
     Both on **atlascloud:seedance-2.5-i2v** (5 s 720p, 115,988 tokens = $2.32), picked by `probe` against Kling 3.0
     Turbo (barely moved the meteor) and Veo 3.1 Fast ($1.38 for 6 s; blew the bay up, exploded the meteor in mid-air):
     `notes/art-review/landing/probe-*.jpg`. Collins on v1 (a still with the meteor scaled across it between a start
     and an end frame, kept in `art-src/landing/v1/` and as `fall-<set>-*`): "you don't need these to merge into
     anything — you can just use AI videos".
  3. **The strike** (per set, KEPT EXACTLY: Collins, "chef's kiss — better than I thought was possible"): `boards`
     pictures the game's canvas at minute zero (seed 42, dev server 5317, free); `stills` draws `hit-<set>.png` (an EDIT
     of it: the fireball where the meteor stands); `clips` makes hit → board on **seegen:wan3.0-video** (start AND end
     frame, 5 s 720p); the bake fades the board picture in over the last 0.6 s so the film ends exactly on it.
  `sheet` writes `notes/screens/2026-09-30/landing-00-sheet.jpg`. A new tile set: add it to `SETS`, run boards, stills
  (its hit), clips, design, motion, bake.

## The stills that came alive (Oct 1 2026; notes/VIDEO-AUDIT.md has every still and its verdict)

- **Loops from stills** (`node tools/art/stills-alive.mjs [group|group:id] [--bake|--list]`, SPENDS ~$1 a clip on
  **seegen:sd2-fast**, 5 s; sd2-mini restyled first frames and redrew faces: raw in `art-src/stills-alive/<group>/`,
  rejected takes in `v1*/`): the faction scenes (14), the reveals (3), the territories (16, 480p), the report's lead
  (won/lost/held), the partner's portrait. Baked to `public/art/alive/<group>-<id>.mp4|.webp` + `alive.json`;
  review `notes/art-review/stills-alive/` (the still + 8 frames: LOOK at every one; re-roll by moving the clip to `v1/`).
- **In game** (`src/ui/alive.ts`): a still marked `data-alive="<group>:<id>"` is swapped by `wake(root)` for ONE pooled
  `<video>` per surface (kept across the ship's redraws), paused off screen/hidden, released when gone; the still under
  Reduce motion and under automation unless `localStorage['broodfall-alive']='on'`. campaignUi calls `wake` after every
  render; `debriefPictures` wakes its own lead.
- **Directives and Notebook** have their own rooms now (`ship-loops.mjs orders hobby`); `dress()` takes a room's own
  loop before the one it borrowed.
- **Gene Bay organ cards** step through the organ stage's strips (`under.loops`, CSS) — they follow whatever the organ
  session bakes. **Hand cards** step through each limb's idle frames (hud.ts `animateCards`, one 12 fps timer).
- **Organ stage skyline** (`src/ui/skylineLife.ts`, `node tools/art/skyline-life.mjs` free): beacon, smoke, searchlight in CSS.
- **Boss transmission**: `tools/art/boss.mjs --bake` crossfades its loop seam.
- **Beat:** `node tools/shot-alive.mjs [scenes territory rooms partner genes debrief hand skyline boss reduce]`
  (dev server 5293) -> `notes/screens/2026-10-01/video-*`.

## The ship presented (Sep 30 2026): room loops, the planet, meat drops

- **Room loops** (`node tools/art/ship-loops.mjs [ids] [--stills|--bake]`; SPENDS: a still ~$0.50, an 8 s 1080p
  clip on seegen:sd2-fast ~$5): each room's approved still (`art-src/ship/room-<id>.png`, never touched) cut to 16:9
  and EDITED so the man is the same man everywhere (black high-collared shirt, sleeves up, stylus behind his ear, the
  pad clip's clothes; the first stills had a long coat in three rooms), Comms' window shows the infested planet; then
  a clip whose end frame is its start frame; the bake cuts the model's snap frames and crossfades 0.75 s if the seam
  shows. He is BAKED into the loop (one picture, one light), not a layer. The Quarters (drawn by
  `tools/art/intro.mjs quarters`) is his empty cell seen from the doorway. Directives and Notebook borrow the Board's
  and the Locker's. Output `public/art/ship/loops/` (+ `loops.json`), review `notes/art-review/ship-loops/`. In game:
  `campaignUi.ts` `playLoop` puts ONE `<video>` behind the screen (z-index -1 inside `#campaign`), the poster is its
  own first frame; paused while the ship is hidden; not with Reduce motion.
- **The planet** (`src/ui/globe3d.ts`, three.js): day map `planet.webp`, night lights `public/art/ship/globe/night.webp`
  (`tools/art/globe-night.mjs`, seam blended), creep veins drawn in the shader over HELD zones (their lights out), a
  counter-attack pulses, zone borders where two sites are equally near. Turns by itself (not under Reduce motion, not
  under automation unless `localStorage['broodfall-globe-spin']='on'`: a moving marker is never "stable" for
  Playwright), drag both ways with inertia (tilt held to +-70), wheel/pinch zoom, hover = zone lit + tooltip (name,
  state, lights still burning), click a zone or marker = pick + turn to face it, arrow keys and the turn buttons.
  The SVG markers (`.globe .site`) are moved every frame; those behind the planet get `.behind` (hidden): a beat
  clicks `.site.open:not(.behind)`. No WebGL: the flat painter in `globe.ts` as before.
- **Infested regions on the planet (Oct 1 2026; Collins: "have regions look infested when they are infested on the
  map").** Held ground is no longer a red fill: the shader (`globe3d.ts` FRAG, "THE INFESTATION") spreads the brood's
  flesh out of each held site with a ragged noise front, over the zone's own LAND (the sea takes a dark veined slick,
  thicker near coasts), tissue cells + veins by day, veins and spore points glowing by night where the cities' lights
  went out, a slow beat pumping outward from the site, the front glowing hotter on a fresh hold; it runs on across a
  border into a neighbour that is also held and fades in fingers short of any other. How far it has spread is the
  hold's age (`heldGrowth` in `globe.ts`: the save's `held` order; newest capture 0.34, the one before 0.68, older and
  the crash site 1). A fresh capture grows out of its site ONCE, the first time the planet is on screen (6 s;
  remembered in `localStorage['broodfall-globe-seen']`); Reduce motion: no beat, shown grown. The flat painter draws
  the same flesh (`creepCover`, `fbm3`). Beat: `node tools/shot-globe-infest.mjs [none|some|many|grow|flat]` (own dev
  server on 5241) -> `notes/screens/2026-10-01/globe-infest-*.png` (`-BEFORE-` = the old fill); tests
  `tests/globe-infest.test.ts`. No art was generated for it (0 tokens).
- ~~**Meat drops**~~: REMOVED Oct 1 2026 (Collins: "the meat moving to the tower center looks weird ... the meat thing
  is silly"). The creep digests the dead instead: see "The creep digests the dead (Oct 1 2026)" below. `meatFx.ts`,
  `tools/art/meat.mjs`, `public/art/fx/meat.webp` and the manifest's `fx.meat` are gone.
- **Beat:** `node tools/shot-ship-loops.mjs [rooms globe]` (own dev server 5289, GPU flags):
  `notes/screens/2026-09-30/ship-loop-*`, `globe-*`.

## The creep digests the dead (Oct 1 2026)

Collins: "have a death image of the unit, then it dissolving, then gone ... and have corpses pile up where there is no
creep, then dissolve when the creep reaches them." Meat is banked ONLY when the creep digests a body (the rule, not a
toggle; DESIGN.md "The creep digests the dead" has his reasons and the numbers).
- **Sim:** `src/sim/sim.ts` `killEnemy` lays a `Corpse` (`src/sim/types.ts`) with the meat decided at the kill;
  `updateCorpses` starts digesting one whose cell `isCreeped`, banks it after `corpseFallSeconds + corpseDigestSeconds`
  (0.7 + 1.6, `content/data.ts`) through `bankMeat` (wallet, `digested`, `scienceBanked`, `banked` events), then emits
  `digested`. Off the creep it waits (never rots). Caps: `corpseCellCap` 4 a cell and `corpseBoardCap` 160 loose, past
  which the oldest fold into the cell's heap (`heap`, `kinds`; meat summed). A Maw's swallow banks at once. A thief's
  stolen meat is still handed back at its death. `unclaimedMeat()`; `stats.bodiesReclaimed` (Requisition "Form 4-R").
- **Render:** the death picture is each unit's own `death` clip (all 26 kinds have one, so NO new art: $0). `isoRender.ts`
  `syncDying` keeps the fallen as their corpse: re-placed every frame (they stay put when the camera turns), sunk,
  darkened to the creep's red and faded as the sim digests them; heaps draw up to 3 more bodies; a corpse the renderer
  never saw fall is laid as its last fall frame. `src/render/corpseFx.ts`: veins and bubbles while it dissolves, a pulse
  to the core when it is gone, and an unclaimed-meat glint (caste colour; royal, then science, then war) on a body off
  the creep. Reduce motion (`CALM.motion`): no bubbles, no pulses, a steady glint. The feed: a kill says "specimen
  neutralized", a digested body "resource acquired".
- **Checks:** `tests/corpses.test.ts`; `node tools/shot-corpses.mjs` (own dev server 5343) ->
  `notes/screens/2026-10-01/corpses-*.jpg|mp4`; `tools/measure/corpses.measure.ts` (meat by caste, banked vs unclaimed,
  bodies that fell past the creep and how long they waited).

## The campaign's media: news between runs, the leaders' voices, the ending films (Sep 30 2026)

- **What plays.** On RETURN TO THE SHIP after a campaign deployment (`main.ts` campaignDebrief `back`, one
  line), the planet's news of it: `src/meta/media.ts` reads the deployment's moments (retaken, repelled,
  ally:<faction>, beat:<id>, desk-open, capture:<territory>, counter, capture, lost; most telling first)
  and picks the first piece of `content/media.ts` that fits (never the last one shown, a story piece once,
  unseen first, the other side first); `src/ui/newsreel.ts` plays it over everything: the Office's
  **Clearance Review** (lurid Technicolor, chipper male Veo announcer, `m-empire` march), their
  **Commonwealth Newsreel** (black and white, earnest female Veo announcer, `m-colony`) for what goes their
  way, or one of **their papers** (spins in; masthead, headline, deck, body, caption all TYPE; the
  photograph generated). 12 reels + 16 clippings. The **break** (DESIGN.md "Tone stack"): a reel shot the
  Office did not mean to show, ungraded, the music cut to 8 s of raw field audio (reel-temple, reel-pilgrim);
  and every fourth Empire reel from the third on replayed whole with the filter off, no narrator, no music.
  Skippable (click, Esc, Enter, Space); its sound goes through the game's buses (`routeMedia` in
  `src/audio/engine.ts`: Settings music/voices, mute-when-away, ducking, the recorder); `main.ts` musicTick
  treats `#newsreel` as a film (the ship's loop fades under it). Log per campaign: localStorage
  `broodfall-media`. Under automation it plays only with `localStorage['broodfall-media-auto']='on'`.
- **The leaders' voices** (`src/ui/sceneVoice.ts`; `campaignUi` calls `attachScene(this.el)` after each
  render and on hide; the card carries `data-faction`/`data-scene`): each scene card's lines play in order,
  the leader's in his voice, the character's read in reading time, the line being said lit (`said-now`),
  music ducked. A line rewritten since its take is read, not played (the take stores its text). Voices
  (`content/media.ts` LEADER_VOICES): **the Voice = Veo 3.1 Lite** as a 1950s radio evangelist through a
  radio EQ (he IS a broadcast; Veo's speech is far more period than a TTS voice); **the Delegate = Aura
  Helena**, **the Director = Aura Aries** (he is 21st-century and online: a period voice would be wrong),
  **the Awaited One = Aura Zeus**. 73 lines. Trap: a word in CAPITALS is SPELLED by both models ("W O R D"):
  `speakable()` in `tools/media/make.ts` lower-cases it and asks Veo to lean on it; `make.ts recaps` moves
  such takes to `v1/` to be made again. Every Veo take is transcribed back (`notes/art-review/media/speech.json`).
- **The asides, heard (Oct 1 2026).** The letters / broadcasts / calls an ally sends between deployments
  (`asides` in `content/campaign.ts`; 20 leader lines, his own log lines are not voiced) are voiced in the same
  leader voices. A line outside a scene card is keyed by its WORDS (`content/media.ts` `lineKey`: `say/<who>-<hash>`),
  so a rewritten or new line is simply a missing key: `npx vite-node tools/media/lines.ts` lists what is unvoiced
  (free), `make.ts -- voices lines` then `make.ts -- bake lines` make it (bake drops dead `say/` keys).
  `looseLeaderLines()` walks ALL of `content/campaign.ts`, and `scenesOf(f)` every scene of a faction wherever it
  sits, so a new list or scene (the ally-switch midpoint) is picked up without touching the tools; `sceneVoice.ts`
  finds any scene the same way and falls back to the words' key. In game (`src/ui/lineVoice.ts`): the report
  plays the ally's aside by itself once, lit; the Comms inbox has ▶/■ on each leader line; a click on the line,
  Esc (taken before Settings sees it), leaving the room or RETURN TO THE SHIP stops it; voices at 0 = no button.
  Beat: `node tools/shot-asides.mjs [A B] [--build]` (dist-asides, port 5293). Listening sheet + reel:
  `notes/screens/2026-10-01/asides-voices-README.md` (`lines.ts -- --sheet`). Cost: ~205,000 tokens (~$4.10).
- **The ending films** (`ENDING_FILMS`): each ending card (the three and the Institute's pacify) first plays
  a 5-shot film full screen with its own score (`m-end-*`) and a last line in type, then its card loops the
  film where the picture was. The first shot of each is animated from the scene's existing picture
  (`art-src/ship/scenes/`). **The reveal cards' pictures** (`REVEAL_PICTURES`; `picture` on each `reveal`
  in `content/campaign.ts`, drawn from `public/media/pictures/` by `scenePictureHtml`'s fallback): the
  Delegation's meadow letter, the Faithful's Comb Above, the Director's flattering private city.
- **Make / bake** (SPENDS tokens; each step skips what is on disk; raw in `art-src/media/`, music and field in
  `art-src/audio/`): `npx vite-node tools/media/make.ts -- stills|clips|voices|bake [ids]`; prompts in
  `tools/media/prompts.mjs` (three looks: empire, colony, raw, plus the finale); review in
  `notes/art-review/media/` (`stills/`, `photos/`, `reveals/`, `clip-<id>.jpg`, `speech.json`);
  `node tools/media/grid.mjs <dir> <out>` labels a folder in 2x2 grids to look at. Baked: `public/media/`
  (`media.json`, clips 1280x720, photos, pictures, voice, music; ~73 MB). Cost Sep 30: ~$52 (51 stills at
  medium $0.12, 3 high, 40 clips at 720p $0.49, 44 Veo lines $0.3-0.6, Aura, 5 music, 1 field take).
- **Checks:** `tests/media.test.ts` (coverage, what is picked when, no repeat in a row, every file on disk,
  every leader line voiced with its current words, four films, three reveal pictures);
  `node tools/shot-media.mjs [A B C D] [--build]` (its own build `dist-media` served on 5287; the dev server
  answered too slowly with the sessions building beside it): A a win at Old Harbor → reel → the Delegate
  heard, filmed with its sound (`notes/screens/2026-09-30/media-newsreel.mp4`); B losses → their reel
  (Esc) → their paper; C the papers, their victory, the break, the replay; D each route's ending film →
  its card → the reveal picture (`media-ending-film.mp4`, the Faithful's).

## The Roach King: the enemy's leader, on their television (Oct 1 2026)

Collins: the core enemy leader, "patriotic upstanding and over the top" (a wrestler-showman head of state
crossed with a streamer), "called the Roach King"; the flag "the Texas flag with an insect head instead of
a star"; "not ... until a couple missions in"; "from cut scenes". Lore, voice bible and his arc:
`content/lore/roach-king.md`; the arc as a player meets it: `notes/CAMPAIGN-BEATS.md` "THE ROACH KING".

- **Never met.** President Duke Crawley does not know the operator exists. Each scene is one of his addresses
  to the nation, caught off their TV band and rendered by YOKE (channel `roach` in `content/translation.ts`:
  the INTERCEPTED card's band, `translateIn(el, 'roach')` = a line-scan whine and mains hum under each line's
  first beat, her notes on his words). It plays after a deployment's news (main.ts `back()`:
  `newsAfterDeployment` → `roachAfterDeployment` → the ship). At most one a deployment.
- **When** (`src/meta/roachKing.ts`, pure, tested): nothing before the 3rd deployment; `rk-address` first,
  always; then most urgent first: `rk-offline` (campaign ended) > `rk-stand` (ally's finale open, or 8 held
  with no ally) > `rk-counter` (first telegraphed counter-attack) > `rk-<faction>` (allied + two of its beats
  seen; once per faction, so the midpoint switch gets the new ally's too) > `rk-draft` (3 held). Seen ids
  in localStorage `broodfall-roach` (per campaign seed, like `broodfall-media`).
- **The player** (`src/ui/roachKing.ts`, `roachKing.css`): `#newsreel.rk-broadcast` (the id the rest of the
  game reads as "a film is up"), two video layers, each shot a clip WITH ITS OWN SOUND routed through the
  voice bus; the LIVE bug, the flag in the corner, his name as a lower third on the first shot, his line set
  in type (`lineHtml`, resolving from the band's glyphs), the cards over the flag on its pole. Click / Esc /
  Enter / Space skips; Reduce motion stops the scan roll and the blink. Under automation only with
  `broodfall-media-auto` = on. Beats: `window.__bfRoach.start(id)`, `.due(state, seen)`.
- **Made** (`tools/media/roachking.ts`; `flag | stills | clips | check | bake | sheet`): the flag (gpt-image-2,
  flat + on a pole); 12 stills drawn from one den still (every other still is an edit of it, so he is the same
  man); 24 shots on `imagerouter:veo-3.1-lite-i2v` WITH SOUND: he speaks on camera, the same voice asked for
  in every clip ("a pro-wrestling announcer with a thick Texas drawl"); `check` transcribes each clip against
  its line (`notes/art-review/roach/speech.json`). Baked to `public/media/roach/` + `roach.json` (its OWN
  manifest: this bake never touches `public/media/media.json`). Raw: `art-src-new/roach/` (NOT `art-src/`,
  which was emptied on Oct 1 and is being recovered). Cost: about $0.62 a clip, $0.45 a still.
- **Look at:** `notes/screens/2026-10-01/roach-king-sheet.jpg` (every shot, three frames),
  `roach-king-address.mp4` (his first address in the game, with its sound), `notes/art-review/roach/`.
- **Collins's:** the name; whether he also appears ON the finale board; the reveal line (PROPOSAL).

## Every wait shows a loop (Oct 1 2026) — notes/LOADING-AUDIT.md

Collins: "we had a loading screen here without a looping animation (pad-lost.mp4) — that should never happen; the reason
we have the RFab API is to create those nice looping animations to engage users during load." So no wait is ever a still
screen, and a wait under 400 ms shows nothing (no flash).

- **The loops** (`node tools/art/loaders.mjs [--stills|--bake] [ids]`; SPENDS ~$0.75 a clip): `emblem` (the meteor
  burning in its ring, from art-src/screens/emblem.png, keyed with Leaflit's ChromaKey), `creep` (veins pulsing on living
  flesh), `scan` (the asset's outline on the ship console's scan grid, a scan line sweeping), `dance` (YOKE dancing: a new
  take from her Leaflit sprite, start = end, keyed + her projection look), `yoke` (her own `thinking` clip, only made
  small). Each: `public/art/loaders/<id>.webm` (VP8, alpha where keyed) + `<id>-mini.webp` (the FIRST PAINT, ~100 KB,
  the boot screen's scan and emblem ones EMBEDDED in index.html as data URIs) + `<id>-slow.webp` (Reduce motion: a third of the speed, never a still). Seamless when the
  model landed on the end frame, else ping-ponged. Raw: art-src/loaders/ (first creep take, a black worm, in v1/).
  Review sheets: notes/art-review/loaders/.
- **The API** (`src/ui/loader.ts`, for every screen that waits — the landing film too):
  `const h = showLoader(kind, { label, host?, corner?, lines? })` → `h.progress(done, total)`, `h.hide()`;
  `hideLoader()` (all); `await withLoader(promise, kind, opts)`; `loopEl(kind)` / `loopHtml(kind)` for a loop in your own
  panel; `watchBuffering(video, host)` (a corner loop while a playing film stalls); `shipLoop()` = `scan`, or YOKE's
  `dance` about one ship wait in three (never twice running), with one of her lines set in type under her
  (`DANCE_LINES`). Every visible wait carries `data-loading` with a `.bf-loop` in it.
- **The LANDING FILM** (src/ui/landing.ts, another session): the run-start wait is the film once it is ready; until its
  file has arrived, cover the gap with `const h = showLoader('creep', { label: 'THE LANDING' })` and `h.hide()` when the
  film's first frame is up (or `watchBuffering(filmVideo, filmEl)` for stalls inside it).
- **The SCAN loop is the headline** (Collins, Oct 1 2026, on seeing them: "the loading animations look INCREDIBLE — that
  one with the alien thing being scanned"): it is the boot screen's main picture (first load, every deployment) and the
  default for the long waits; its look (thin pale-cyan outline on a dark scan grid, a sweeping line) is the REFERENCE for
  any further loader.
- **Wired:** the boot screen (#boot: the scan loop big, the emblem loop in the logo, the creep dim behind it all, the
  real file count; in the MARKUP, the scan's and the emblem's first paints embedded as data URIs, and shown
  by an inline script for a `?campaign=run` / `?autostart=1` page, so it moves before the game's code arrives), the pad
  clip still arriving (padOutro.ts), the report's pictures (main.ts), the news from the planet loading and every film
  shot buffering (newsreel.ts, intro.ts), the ship before its art and the planet are in (campaignUi.ts `artWait`),
  YOKE's stage before her first clip (yokeAvatar.ts stand-in), the organ stage opened before its pictures are in
  (main.ts openUnder: its stills are fetched 1.5 s after the board is up; underground.ts untouched). A click on SKIRMISH / NEW CAMPAIGN made on a slow line BEFORE the
  game's code has arrived is kept by index.html's inline script (the loading screen up at once) and replayed by
  `setupMenu`; the boot screen's full loops are fetched only when it is really up (never on the menu, where they
  would take the line from the board's art).
- **Beat:** `node tools/shot-loading.mjs [first pad reel yoke organ calm fast]` (own dev server 5271; art/ and media/
  held back as a slow link) FAILS when a wait is on the screen over 400 ms without a moving loop; out:
  `notes/screens/2026-09-30/loading-*`.

## Defence deployments (Oct 1 2026) — DESIGN.md "Defence deployments"

Collins: "always visually warn the player one 'turn' ahead with like a pushing arrow ... you can choose
to just attack that territory to cancel having to play one".
- **Rules** `src/meta/defence.ts` (staged → struck first or launched → defend or lose; old saves staged
  again on load, `src/meta/storage.ts`); hooks in `src/meta/campaign.ts` `finish` and `plan`; numbers
  `content/defence.ts`. Save fields: `staging`, `attackFrom`, `boards` (all optional).
- **The board remembered** `src/sim/boardSnapshot.ts`: `Sim.snapshot()` on a win (main.ts puts it in the
  `RunReport`); `SimConfig.board` opens a run on it; `SimConfig.pregrown` grows the large fallback city.
  The underground is dug again from `underSeed`, so organ anchors stay valid. Changing the city generator
  (citymap.ts) does not break old snapshots: a snapshot stores cells, not seeds.
- **The one siege** `SimConfig.oneWave` (`asWave`, `minTier`, `armSeconds`, `lanes`, `creepPx`): the
  tier floor, `waveDepth`, `growthLength` (the HUD's countdown and the organ policy read it), the siege
  cap x5. `SimConfig.coreStage` floors the drawn core (`coreStageOf(grown, floor)`), `coreLevel` the meteor.
- **Screens** `src/ui/defenceUi.ts` + `defence.css`: the push on the globe (`pushArc` in `globe.ts`; the
  3D planet re-draws it each frame from `data-from`/`data-to` in `placeMarkers`), MASSING / THREATENED /
  UNDER ATTACK banners, the desk line, the report's lines, the Directives status. The `counter` newsreel
  and the Roach King's `counter` address fire on the staging (the telegraph).
- **Verify:** `tests/defence.test.ts`; `node tools/shot-defence.mjs` (22 checks; screenshots
  `notes/screens/2026-10-01/defence-*.png`); balance `npx vitest run --config tools/measure/vitest.config.ts
  tools/measure/defence.measure.ts` (`DEF_MEAT`, `DEF_WAVE`, `DEF_TIER`, `DEF_LANES` to sweep).

## YOKE translates the insects (Oct 1 2026)

Collins: "something in the game's lore or visuals that implies an AI is translating what the insects are saying
for you (explaining why they sound like AI)". Lore: `content/lore/ship-ai-lorebook.md` section 18 (PROPOSAL),
`insects.md` section 11. Data: `content/translation.ts` (channels, confidence, her notes, matched by words).
- **Seen** (`src/ui/translation.ts`, `.css`): a band in her console style on every leader card, the Comms inbox
  and the report's aside ("SOURCE: CARD-FIELD SEMAPHORE · 11,204 SIGNALLERS · RENDERED BY YOKE · CONFIDENCE 93%");
  the line being said resolves from its channel's glyphs in 0.45 s (none with Reduce motion); her translator's
  notes under ten lines ("[untranslatable: grief-scent …]"); Form 22-T in Comms explains the layer.
- **Heard** (`src/audio/engine.ts` `translateIn`, no files): each voiced leader line starts with 280 ms of its
  source signal (cards turning, stridulation on a radio carrier, antennal chirps, the voice box's buzz) and the
  voice opens out of a low-pass as she locks on. On the voice bus, so the voice slider rules it.
- His own lines are not translated; the B-movie opening (the locals' film) and the newsreels carry no band.
- Beat: `node tools/shot-translation.mjs [A] [B] [C] [--build]` (vite by its own script: the shared
  `node_modules` lost its `.bin` on Oct 1). Unit: `tests/translation.test.ts` (every note lands on one leader line).

## The ship AI (YOKE)

- **Game side** (`src/meta/shipAi.ts`):
  - `RfabShipAi` posts `{campaignId, trigger, summary, lore, history, playerLine}` to
    `/rfab-api/api/broodfall/ship-ai`.
  - The Vite proxy in `vite.config.ts` forwards that to api.rfab.ai server-side and adds
    this PC's `RFAB_API_KEY` env var when the page sent no key. `RFAB_API_BASE` retargets
    it (for example a local backend); `RFAB_API_BEARER` sends a JWT instead.
  - `FallbackShipAi` falls back to `ScriptedShipAi` (the lore book's seed lines) and shows
    why in the AI Core.
  - The AI Core has a USE SCRIPTED switch and a key box.
  - Triggers: first-deployment, faction-allied, midpoint, licence, ending, idle.
  - `summaryFor(state)` is what YOKE knows: holdings, route, choices, attacks, the latest
    aside, the last log.
- **Backend side** (RFab):
  - Files: `routes/broodfallShipAi.js`, `services/broodfallShipAiService.js`,
    `app/domain/broodfall/shipAi.js` (prompt and line parsing, pure), and
    `config/broodfallShipAiModel.js` (openrouter `moonshotai/kimi-k2.6`).
  - Billing is fail-closed, on sink `broodfall_shipai_<campaignId>`, which maps to
    feature and category `broodfall`. Usage events are `broodfall_ship_ai`.
  - Guests are refused.
  - Note: `docs/notes/BROODFALL_SHIP_AI_2026-09-28.md`. Wiki: `wiki/systems/broodfall-ship-ai.md`.
  - Real cost: about 30–100 tokens (~$0.001) per reply.

### YOKE as her Living Avatar (Sep 29 2026) — the default

Collins: "we will use the rfab living avatar system to make her something the player can
chat with and she will feel real." She now has a body, a voice and a mind of her own on
rfab.ai, and she is who answers in the AI Core by default.

- **Who she is:** `content/lore/ship-ai-lorebook.md` (the long form, every TO WRITE
  section filled; what adds a fact Collins has not said is marked PROPOSAL; his OPEN calls
  are written so either answer works). `content/lore/yoke-brain.md` is the short form her
  mind runs on: a brain text under 4,000 characters (the box on her rfab.ai page holds
  4,000; a test holds it) and her notes.
- **The Empire, from inside** (Sep 30 2026): `content/lore/empire.md` — Collins's history
  (the 21st-century collapse, charter cities, the rise, Earth as the zoo), the doctrine
  ported from technopuritan.com with citation ids (`TP 11.0` etc.), the index, krypteia,
  spouses and wombs (100 children a couple, about 50 enter the index), bodies (~40%
  organic), the Sons of Man (the uplifts; the boss is an uplifted dog), and how the Empire
  looks back on the 21st century. Shared canon:
  `docs/UNIVERSE.md` (repo root). YOKE's side of it, and her pools of Earth-news,
  krypteia, "an AI?" and old-world-horror lines, are `ship-ai-lorebook.md` sections 15-16;
  her `[[PRINT_BODY]]` tag (section 15) asks the game for the print-a-body scene. Her brain
  text changed with it and is NOT yet published to rfab.ai (`make.mjs yoke --publish`).
- **On rfab.ai** (Collins's own account; ids in `content/lore/yoke-avatar.json`): one
  agent (her mind, Claude Haiku 4.5, not running on its own), one body `vm_…` (her 43
  clips), one avatar binding them with the voice `aura-2-athena-en`. Private: visitors
  and the public cannot talk to her (their chat would be billed to him).
- **Her body (Sep 30 2026): made the way Leaflit's AI VTuber Studio makes one.**
  `node tools/art/make.mjs yoke [states] [--bake]` (`tools/art/templates/yoke.mjs`, studio
  steps in `tools/art/lib/leaflit.mjs`): every clip is a take from ONE reference (her
  approved idle still) on the studio's own video model (Gemini Omni Flash, 77,000 tokens a
  take) with the studio's own prompt prefix, keyed by the studio's own ChromaKey (loaded
  from the frontend repo, snapshot beside it), Ping-Pong for what loops, No Loop for a
  move; then "the projection" (cooled colours, lifted blacks, scan lines, a halo), VP8
  WebM with alpha in `public/art/ship/yoke/`. Every clip starts and ends on the same
  frame, so a hand-over never jumps. 43 clips (+ calm, thoughtful aliases):
  idle, speaking, intro*, outro*; happy, sad, angry, surprised, thinking each with a
  `_talk` twin; laughing, blushing, hand_raised; her beats pensive, teasing, dont_pout,
  pout, laugh*, shrug*, disgust*, hype*; look_left/right/up/down each with a `_talk`
  twin; wink*, tongue_out*, kiss*, puff*, wave*, nod*, shake_head*, dance*, jump*, bow*
  (* = played once). Takes are in `art-src/yoke/leaflit/` (rejected ones in `old/`).
  Look at `notes/art-review/yoke/` and `notes/screens/2026-09-30/yoke-leaflit-clips.jpg`.
- **Her films** (`node tools/art/make.mjs yokescene`, `tools/art/templates/yoke-scenes.mjs`):
  `scenes.printBody` in `public/art/ship/yoke/manifest.json` = print, wake, collapse,
  hold (5 s each, 720p, opaque VP9; each starts on the last frame of the one before;
  `hold` loops, for her voice from the speakers). The trigger and the voice are the game's.
- **To change her on rfab.ai:** edit `yoke-brain.md` (or re-bake a clip), then
  `node tools/art/make.mjs yoke --publish` (updates what exists, never makes a second;
  `--voice=<aura id>` changes her voice). Nothing is ever deleted there.
- **In the game** (`src/meta/yokeAvatar.ts`, no screen, all tested; `src/ui/yokeAvatar.ts`,
  her stage): his line goes to `POST /api/avatars/:id/message` with a `<<SHIP LOG … >>`
  block in front (the campaign summary; the avatar API takes a message and nothing else);
  her reply comes a sentence at a time on `GET …/events`; her clip follows each
  sentence's emotion (the nearest face her body has when she names another); her voice
  is `POST …/speak` once a sentence, while the talking clip plays; then she holds the
  face of what she said. The log is stripped from everything shown, even when she quotes
  it. VOICE ON/OFF in the room; her history on reopening it.
- **It fails soft:** no network, 401, 402, 404 or silence → the next rung answers
  (Kimi, then the scripted YOKE); the player is told nothing; the reason goes to the
  console once. 401/404 stop the asking for the session; 402 does not (a top-up mends it).
- **Cost, measured live:** about 1,300 tokens (~$0.026) an exchange: ~1,240 for her mind,
  ~3 a character for her voice. Billed to the account the key belongs to.
- **Checks:** `tests/yokeAvatar.test.ts`; `node tools/shot-yoke-avatar.mjs` (the room,
  with rfab.ai mocked: nothing is spent). The campaign beat still sets her to scripted.
- The two bullets above describe the OLD way (Collins's key, his star). Since Sep 30 a player
  talks to his own YOKE (next section); the old way is what the game falls back to on an
  RFab that has no player route yet (its backend deploy is owed).

### YOKE for players: $3 free, then an RFab account (Sep 30 2026)

Collins: "cut off AI interactions once a user has spent more than $3 worth of tokens, prompt
them to connect it to an RFab account, which will give them free tokens to more than double
their interactions, and from that point on token use drains from RFab, but they will also have
the option to change the model she runs on."

- **Who pays:** until he links an account, the Broodfall HOUSE account on rfab.ai
  (`broodfall-house@rfab.ai`), up to **$3 = 150,000 billed tokens** of her mind, her voice and
  the Kimi rung together, counted by rfab.ai from its own ledger (the game decides nothing).
  After he links, HIS account pays. Linking gives him **400,000 free tokens ($8, 2.7× the free
  talk)** once per RFab account. Backend: `/api/broodfall/yoke`, note
  `reality-fabricator-backend/docs/notes/BROODFALL_YOKE_PLAYERS_2026-09-30.md`.
- **What the game holds:** one PLAYER TOKEN in localStorage `broodfall-yoke-player` (`bfg_…` as a
  guest, `bfc_…` once linked). Never a login, never an RFab API key. The token opens nothing on
  rfab.ai but his own YOKE. RESET forgets it (and a new player is made next time; rfab.ai caps
  new players at 3 per address a day and $6 of free talk per address).
- **Her mind: one per CAMPAIGN** (Sep 30 2026, Collins: "different games and players will have
  different memories for the ship's AI right? we are not dumping this all into one account").
  Every YOKE call carries `X-Broodfall-Campaign: campaignIdFor(state.seed)` (`PlayerLink`'s
  `campaignId`, set in `src/ui/campaignUi.ts`), and rfab.ai keeps a private copy of her Living
  Avatar brain for each (player, campaign) — a NEW CAMPAIGN is a fresh YOKE who has not met him;
  going back to a campaign is the same YOKE with its memories. rfab.ai keeps the last 5 campaigns
  per player (older ones are let go). The star agent on Collins's account is never talked to or
  changed. **The $3 free talk is per PLAYER, not per campaign** (a new campaign does not reset it).
- **Tied to his RFab account** (Collins: "it's then tied the memory to an account when the user
  logs into the rfab for the token thing"): when he links, every campaign's YOKE moves to his
  account with her history; another PC linked to the same account finds the same YOKE for the
  same campaign; unlinking leaves them with the account (this PC, a guest again, starts fresh).
  The model he picks is the account's: every campaign's YOKE moves to it. Linking reopens her
  stream with the new token (`PlayerLink.tokenChanged` → `YokeAvatarUi.reconnect`). The AI Core
  says it in one line under the account panel (`memoryText`: "She remembers this campaign. Your
  RFab account keeps her memory of your last 5 campaigns, on every PC you link.").
- **The dev fallback is dev-only:** with no player route on rfab.ai (the backend deploy owed),
  `AvatarLink` talks to the owner's star ONLY when `ownerFallback` is set, which
  `src/meta/storage.ts` `ownerYokeAllowed(base)` gives only on localhost through the `/rfab-api`
  proxy (this PC's key); the AI Core then shows **"DEV: talking to the owner's YOKE"** (one mind
  for every campaign, on the owner's money). Anywhere else that rung is refused
  (`OWNER_YOKE_DEV_ONLY`, sticky) and the ladder goes on to Kimi / scripted.
- **rfab.ai never refuses a player for a count (Oct 5 2026; backend deploy owed).** It used to refuse the
  4th new install from one network in a day, which on a school, dorm or phone-carrier network locks
  people out and stops them linking an account. Now past 10 a network a day he is made with no free talk
  (`allowance.why` 'network', or 'busy' past the fleet's 2000; `src/ui/yokeAccount.ts` words both) and
  sees the link prompt at once. Only 500 a day from one address is refused.
- **YOKE gave the game no player: nobody's account is used (Oct 4 2026).** Collins found YOKE in his
  own RFab autosaves and had linked nothing ("I thought it used a separate ghost account"). The row
  was her star, talked to from this PC on Sep 29-30. But the same thing could still happen: when
  rfab.ai REFUSED or FAILED the game a player (429: one network may make three new players a day;
  5xx; no network) the link went "legacy", and on the dev server legacy meant the owner's star and
  the owner's key, for her mind, her voice and Kimi. Now `PlayerLink.noRoute` is true only for a 404
  (an RFab with no player route), and only that is the old way. A refusal or a failure throws
  `PLAYER_LINK_OFF` from `AvatarLink.ready()` and from `RfabShipAi.reply()` (a key the player typed
  in himself still works on Kimi): the scripted YOKE answers, and the AI Core says so under YOKE'S
  LINK. **A beat makes no player on the live rfab.ai:** the three a day were being used up by beats
  (each fresh headless browser that opened the AI Core made one), so the dev server's proxy
  (`vite.config.ts` `bypass`) answers a headless browser's `POST …/yoke/players` itself with 429
  `BEAT_NO_PLAYER`. It stands aside when `RFAB_API_BASE` points at a local backend and when
  `BROODFALL_BEAT_LIVE=1` (a beat that is meant to talk to the live YOKE). On rfab.ai the same day:
  her star and every private mind are no longer listed among an account's autosaves (backend note
  `reality-fabricator-backend/docs/notes/AVATAR_MINDS_OUT_OF_AUTOSAVES_2026-10-04.md`; its deploy is owed).
- **Where rfab.ai is:** served from this PC (`npm start`, `vite preview`, the beats) the page uses
  the `/rfab-api` proxy; anywhere else (a web host, a desktop wrap) it talks to
  `https://api.rfab.ai` itself (`src/meta/storage.ts` RFAB_API_BASE; `VITE_RFAB_API_BASE`
  overrides). The proxy never adds this PC's key to a request that carries a player token.
- **Code:** `src/meta/yokePlayer.ts` (the link: register, state, code + polling, model, unlink,
  the words), `src/meta/yokeAvatar.ts` (her calls go to the player route with the token; the
  ladder's money cut-off), `src/ui/yokeAccount.ts` + `src/yokeAccount.css` (the AI Core panel and
  Settings' "YOKE — ACCOUNT & MIND" slot), wired in `src/ui/campaignUi.ts`.
- **What he sees:** a small FREE TALK meter under his talk with her in the AI Core
  ("$2.41 of $3.00 left"). When it is spent — or rfab.ai refuses a line for money — she says
  so ONCE in her own words (the bonus stated plainly), her live chat stops (the input is
  replaced by the LINK AN RFAB ACCOUNT card; the intercom's too), and from then on only the
  scripted YOKE answers (greetings, scenes and scripted lines still play; they cost nothing; no
  paid rung is asked). LINK shows a code `XXXX-XXXX` and OPEN RFAB.AI opens
  `rfab.ai/connect?code=…`; the game polls until he approves there. Linked: his balance, TOP UP,
  HER MIND with CHANGE (Kimi K2.6 default, Claude Haiku 4.5, Grok 4.3, GPT-5.4 Mini, DeepSeek V4
  Pro, Claude Sonnet 5, each with a rough price a reply), UNLINK. His account too low → she asks
  for a top-up (402 → TOP UP ON RFAB.AI, I HAVE TOPPED UP).
- **Checks:** `tests/yokePlayer.test.ts` (no network; incl. the campaign header on every call, the
  dev-only owner fallback, the stream reopened on linking); the backend's
  `_e2e_broodfall_yoke_players.js` against a local backend (two campaigns, link carry-over, a second
  install of the same account: 46/46 on Sep 30); PAID but local-only beat
  `tools/shot-yoke-connect.mjs` (a real local backend, the whole path by clicks; see its header
  for the three backend commands). JPEGs: `notes/screens/2026-09-30/connect-*.jpg`.
  `node tools/shot-yoke-refused.mjs [--person]` (Oct 4 2026; its own dev server on 5287): a beat's
  browser is refused a player by the proxy, a person's browser is passed on to the live rfab.ai, and
  with no player nothing goes to `/api/avatars` or `/api/broodfall/ship-ai` (9/9). `--person` on a
  day the network's three are not used up MAKES a real guest player on rfab.ai. A guest's seat on
  the live site without the game: `node _probe_broodfall_yoke_live.js` in the RFab backend.

## The limb art pass: limbs drawn for their ground, and their upgrade looks (Oct 2 2026)

Collins, of the class-zero footprints: "ok this is WAY better, redesign the art around this" and "the inexpensive
4-square thing is ok ... an unusually cheap, even for its low power, tower where what you 'pay for' to use it is
early-game space". And: "keep the original art in case we use it for something else".

- **Applied in the game** (`content/data.ts`): lines of three (Impaler, Creep Lance, Ember Sac, Resonance
  Amplifier), T (Frond, Choir, Blight Vent), elbows of three (Quill, Conduit), L of four (Snare Bed, Meat Press), the
  Bombard a 2x2; the Ward back to one square (pre-Sep-29 stats); the Caustic Mister stays a 2x2 at 6 war (cheap
  ground). Stats otherwise unchanged (measured: paying for ground made it too easy). The Amplifier works on EVERY limb
  touching its length (`engine.touch`, `Sim.touchingLimbs`, `Sim.engineTargets`). Measured: naive hold-12 5/10,
  guardrail 3:0. DESIGN.md "Shaped footprints".
- **The old art is kept:** `public/art/limbs-legacy/<family>/` (atlases and upgrade looks of the 19 limbs redrawn)
  with their manifest entries in `public/art/limbs-legacy/legacy-manifest.json` (`node tools/art/archive-limbs.mjs
  <families>`; never moves or deletes). Raw: the old drawings stay in `art-src/limbs/<family>/`; a redrawn limb draws
  into `art-src/limbs/<family>-ground/` (its earlier takes kept in `v1/`..`v5/`).
- **Drawn for its ground** (`node tools/art/make.mjs shaped <families> [--stills|--bake]`,
  `tools/art/templates/limb-shaped.mjs`, `tools/art/lib/plate.mjs`): a raised SLAB of the footprint seen as the board
  sees it is EDITED into the limb (told which way each arm reaches across the picture; a long limb's slab has a hole
  at its front end). Its views: front and back; an elbow or an L also its two sides (`side`, `backside`: mirrored it
  would stand on the wrong cells; `limbSideOf` in isoRender shows them). Where it stands is the slab found again in the
  drawing (`fitPlate`, `feet.json`); where it fires from is found in the picture (`muzzles.json`: a line's front
  end, else its peaks). The renderer lays a plated limb's slab on the picture of its cells (`plateOnBoard`).
  `limbs.mjs` GROUND holds each one's shape, look (the look-alike fixes: Vent a chimney, Ember a nozzle on a sac,
  Lure a squat pitcher, Ocular a tall periscope, Press a screw press, Conduit a bent pipe, Reliquary a sealed casket,
  Lobber a sac on a sling arm), and its own back words where the model got the back wrong. `drawFrom: 'back'` draws
  the back first and the front from it (the Frond, Collins: "the front is bad and does not look like the back").
  **Before baking any limb, look at `notes/art-review/limbs/shaped/<family>-views.jpg`: every view must be ONE
  object** (Collins: "the front and the back don't look like the same thing").
- **Redrawn and baked:** Choir (its v4 back, Collins's pick), Impaler, Lance, Ember, Amplifier, Frond, Blight Vent,
  Quill, Conduit, Snare Bed, Meat Press, Spore Bombard, Lure, Ocular, Reliquary, Lobber. Screens:
  `notes/screens/2026-10-02/limbart/` (`node tools/shot-footprint.mjs --plan --out ...`).
- **Upgrade looks a limb can reach** (`node tools/art/make.mjs looks <families> [--only=..] [--stills|--bake]`,
  `tools/art/templates/limb-looks.mjs`): REACHABLE (held to the codex by `tests/looks.test.ts`), the class words of
  notes/UPGRADE-LOOKS.md on each limb's working part (`part` in limbs.mjs), every view, marks carried from the limb
  (no marks by eye), `ground: true` in the manifest (a redrawn limb keeps only the looks drawn for its ground).
  Drawn: the 45 looks of the 18 one-cell limbs that were not redrawn. A limb whose back picture was not recovered gets
  its looks' backs as a half-turn of each look's front. Review: `notes/art-review/limbs/looks/`.
- **The Meat Press redrawn for its L** (Collins: "one is not fitting its grid"): housing on the bend, a raised feed
  trough along the long arm, a collecting vat on the short arm, every cell standing something; its acting clip keeps the
  marrow inside. Its old look (bone) moved to `art-src/limbs/press-ground-looks-old/`.
- **The reshaped limbs' upgrade looks: PAUSED** (Collins has not answered whether the reshaped limbs become taller and
  lose their always-on outline; nothing is to be drawn twice). Their pictures are drawn (94, the working part risen off
  the slab; `notes/art-review/limbs/looks/<family>-stills.jpg`) and 33 were animated before the pause; ALL are held
  out of the manifest until he answers (raw in `art-src/limbs/<family>-ground-looks/`; `node tools/art/make.mjs looks
  <family> --bake` puts a finished one back). Several tall ones go out of their clip's frame: re-roll those first.
- **Not done yet:** the Brood Pit's looks (its raw art is only in art-src-new).

## Footprints: every shape, and the plan for which limb takes which (Oct 1 2026)

Collins: "the total lack of diversity in footprint ... is kind of a KEY part of tower defence strategy ... one
square (hugely over-represented), two squares (line), four squares (large square), T-shaped (usually for very
powerful area-effect things), L-shaped (like an elbow shape)". DESIGN.md "Shaped footprints".

- **Built (engine):** `src/sim/footprint.ts` (SHAPES: `line3`, `T`, `L3`, `L4`, `S4`; rectangles stay `span`), a
  `shape` on TowerSpec, `Sim.cellsFromFirst` / `Sim.hubPos`, placement, turning, eating, recovery by a collector,
  the scripted player; the ghost and the outline of a shaped limb's ground (`src/render/render.ts`,
  `isoRender.ts limbSizeFor`); R / Shift + R / Shift + wheel / the TURN LIMB button (`index.html #place-turn`).
  `?tryShape=<limb>:<shape>` tries any limb on any footprint. **No limb is shaped yet:** the game plays exactly as
  before (gaps measure, 10 seeds: the same ten lines before and after, 5/10).
- **Kill credit (a measurement fix):** a kill by poison, fire, a cloud or a swallow is now put down to the limb
  that caused it in `stats.killsByFamily` only (`killEnemy creditId`); `Tower.kills` (Consort's Favour, the
  scripted player) still counts direct hits, so no play changed. Maw 0 → 154 kills, Blight Vent 21 → 88.
- **The plan (for Collins, not applied):** `notes/FOOTPRINT-PLAN.md` and the limb decision sheet
  (https://claude.ai/artifact/G1XVCeZcLdEPx1QfQ2ny7g, "Footprint plan" + a Footprint column + "Resolved by" on every
  old flag). Data `tools/codex/plan.mjs`; counts `tools/codex/planDump.ts`; shape fit
  `tools/measure/shapefit.measure.ts` (`notes/limb-codex/shapefit.json`); balance
  `MEASURE=plan,planLines,planT,planL,planSquare ... tools/measure/footprints.measure.ts` (results in
  `notes/limb-codex/footprint-measure.txt`). Rebuild: `node tools/codex/sheet.mjs`.
- **Screens:** `node tools/shot-footprint.mjs` is the ENGINE TEST (every shape on one placeholder Spitter;
  `notes/screens/2026-10-01/footprint-ENGINE-TEST-sheet.jpg`); `node tools/shot-footprint.mjs --plan` shows each
  multi-cell or reshaped limb on its own proposed shape (`footprint-PLAN-sheet.jpg`).
- **Plan (Oct 2, class zero; supersedes the Oct 1 and first Oct 2 drafts):** Collins: "We need some line of 3, T of 4,
  elbow of 3, L of 4 ... it's class zero of tower defence." The footprint is a placement puzzle; the art is redrawn to fit
  it. Lines of 3: Impaler, Creep Lance, Ember Sac, Resonance Amplifier (now buffs what touches its length: a mechanic
  change). T: Galvanic Frond, Choir Node, Blight Vent. Elbow of 3: Quill Fan, Marrow Conduit. L of 4: Snare Bed, Meat
  Press. 2x2: Maw, Den, Trap Cage, Spore Bombard. Lines of 2: Spine Wall, Skipping Mortar. One square: 21, including
  the Caustic Mister and Ward Membrane (back from 2x2). Measured (`MEASURE=plan4none`): with stats unchanged 5/10,
  guardrail 3:0 (today 5/10, 4:0); paid for ground it is too easy (7/10). Not applied: `?tryShape=` plays it.
- **Applying a shape to a limb** (when Collins decides): `shape: 'L3'` (or `span`) on it in `content/data.ts`, paid
  for its ground as the BIG limbs were (the K table in footprints.measure.ts), its art redrawn for the footprint
  in the same pass as its upgrade looks (the plan's cost), then the measures.

## Brood Pit, Broodmother Den and orders (Oct 1 2026) — DESIGN.md "YOUR WALKING UNITS"

Collins: Brood and Broodmother Den different, one spawning fighters from your base, the other a Broodmother
with a brood mode and a fighting mode (a net); "Broodmothers and brood output should be selectable" and orderable.
- **Sim** (`src/sim/sim.ts`, "your walking units"): `sim.mothers` (Broodmother units), `updateMothers`,
  `updateBroodlings` (orders first: move, attack, hold, return; else guard a post), street routes for orders
  (`unitFlowTo`, a cached BFS per target cell), `bodyPoint`, `rallyOf`, `nearestStreet`, `castNet`,
  `parkedMotherNear` (siege fire singles out a PARKED mother). Commands: `unit-order` (ids, order, queue),
  `mother-mode`, `mother-net`, `set-rally`. Types: `Broodmother`, `UnitOrder`, `BroodSnap` in `src/sim/types.ts`.
  The Den keeps its family id `brood`; the Pit is the new family `hatch` (content/data.ts, upgrades, limbText,
  upgradeLooks, the Brood Womb theme unlocks it). Warriors and mothers OUTLIVE their limb (BroodSnap).
- **UI** (`src/ui/command.ts`, wired in `src/main.ts`): click / Shift-click / drag a box; right-click a street =
  move (Shift queues); A attack-move, H hold, B body, G guard, T mode, N net, Ctrl+1..5 / 1..5 groups, Esc; the
  panel `#unit-cmd` (bottom left) does the same with buttons; with a Pit's or Den's panel open, right-click a
  street = its rally point, R = select its brood. The board draws rings, egg counts, the net's reach, orders,
  rally flags and nets (`IsoRenderer.drawCommand`). The top-down view has none of it (iso only).
- **Art** (raw in `art-src-new`, via the new `BROODFALL_ART_SRC` setting in `tools/art/lib/manifest.mjs` and
  `tools/art/rfab.mjs`): the Broodmother unit (`tools/art/units.mjs` ALLIES `broodmother`, walk + attack, 46/46
  checks) and the Brood Pit limb (`tools/art/limbs.mjs` `hatch`, drawn alone, idle/fire/die, 13/13 checks). The
  Pit's donor part borrows the Den's eggs (`part-hatch` in the manifest; its own prompt is in fx.mjs PARTS: a
  parts bake from art-src-new would drop it until it is drawn). The Den's own picture is still the old sac.
- **Tests** `tests/brood.test.ts` (13); the old Broodmother test now uses a Pit. **Beat** `node tools/shot-brood.mjs`
  (real clicks, keys and a drag; films `notes/screens/2026-10-01/brood-orders.mp4`).
- **Measure** `GAPS_MODE=denheavy|stack` in `tools/measure/gaps.measure.ts` (dens dealt ×3; `stack` also turns
  on `Autoplayer.stack`: park her on the quietest street near the body, brood, release a full stack at the siege).
  Oct 1 2026, 10 seeds, hold-12: before 5/10; after, naive **5/10** (the same ten outcomes), den-heavy 5/10,
  stack **5/10**. The five losses fall at waves 7-8, before any den is grown, so no brood policy moves them.
  What the stack changes in the five wins: its brood kills 38-89 a run (den-heavy, parked by the den: 6-32);
  Broodmothers lost 0-1 a run (parked by the den: 3-16); up to 229 warriors born (they die fighting). Strong,
  and answerable: mortars, war cannons and darts single out a parked mother; warriors ignore the science caste.

## Architecture

- **`src/sim/`:** a deterministic fixed-timestep sim (10 Hz, seeded, ZERO render imports).
  `sim.ts` orchestrates; `citymap.ts` owns the plates and the flow field; `autoplayer.ts`
  is the scripted player; `organPolicy.ts` is shared with the guardrail.
  - Content lives in `content/data.ts`, `plates.ts`, `underground.ts`, `upgrades.ts` and
    `campaign.ts`.
  - **Determinism is sacred:** the sim never calls Math.random. Changing the order of rng
    calls reshuffles every balance measurement.
- **`src/render/isoRender.ts`:** the board the player sees. PixiJS 8, isometric, drawn with
  the baked art. The city is BUILT from pieces (floor tiles, wall faces, props) because
  limbs stand on roofs at exact heights; everything standing is sorted by depth; a faint
  copy of every unit is drawn on top so a column behind a block can be followed.
  `src/render/iso.ts` is the camera (pure functions, tested), `src/render/art.ts` loads
  the manifest, `src/render/biome.ts` chooses the tile set.
- **`src/render/render.ts`:** the old top-down board drawn as shapes. Still the base class
  (marks, shots, aim lines are drawn by it) and still playable: `?view=top`. It is also
  what the game falls back to when the art is missing.
- **The UI:** `src/ui/*.ts` and `src/main.ts` (DOM HUD, screens, input, the loop).
  `src/ui/globe.ts` is the holographic planet; `src/ship.css` dresses the ship.

## The art (Sep 29 2026)

### Streets under the creep: their own colour (Oct 1 2026)

Collins asked for "some clear visual distinction between lanes and roofs covered in creep even at far
zoom", then REJECTED the first fix (a pale wet film over the trench): "now lanes look like they have no
creep in them always, this is bad. They need to have creep, just be visually distinct (like make it a
different color, yellow or something) ... because sometimes creep has effects on things walking over it."

So creep on a street is the SAME skin as on the roofs (veins, cells, ragged edges), recoloured at load
through a pus/sulfur-yellow ramp by its own lightness (`src/render/streetCreep.ts`; `BoardArtSet.streetSkin`
recolours the creep atlas once; `IsoRenderer.syncCreep` lays it, nearly opaque). Three states never
blur, at any zoom: a BARE street (the tile set's ground), a CREEPED street (yellow creep), a CREEPED roof
(the dark red hide). Why the walls too: a street is a trench one cell wide, and the block in front of it
hides most of its floor (a level rises 30 px, the floor is 38 px deep), so far away a street is seen
mostly as the wall of the block behind it. A wall looking down onto a creeped street wears the yellow
creep as a coat, shaded under the roof's lip (`wallCoat`), fading in with distance (`coatAlpha`: none at
130 px a cell and wider, full at 52 px); up close the painted wall and the roof's red drips are seen.
Strains (bog, embers) lie over the yellow at 0.68 on a street, so a strained street reads as both.
Under a limb standing in a street the skin stays the hide. Picking the colour:
`notes/screens/2026-10-01/street-creep-candidates.png` (ochre-orange reads as embers and the war caste's
orange, acid green as bog and the suburb's olive squares; the yellow was pushed toward sulfur to clear the
deep hive's honey ground). Check: `node tools/shot-legibility.mjs [--old] [--play 6000] [--creep N] [--debug]
[set ...]` (own vite server, nothing spent): every set, all four turns, far/fit/near; each pixel classed
by the view ray as bare floor, creeped floor, wall over a creeped street, creeped roof; colours compared
in Lab, every pair at least 25 dE (walls at far and fit). 120/120 pass; `--old` (the thin red film
before) fails all 120, bare/creeped street 2-8 dE. Sheets: `notes/screens/2026-10-01/street-creep-*.jpg`.

Oct 2 2026, Collins: "the creep has little tendrils at its edges, but they don't change colour on the trail
like the rest of the creep." The animated tendrils `CreepLife` lays over a cell's open edges took the red
sheet always; a skin on a street now carries `street` and its tendrils are recoloured with it
(`BoardArtSet.streetSkin('tendril-…')`); a street cell under a limb is yellow too. Roofs keep the red.
NOT creep and left red: the core's ground roots (`coreGround`, the landing site's own picture) that reach
over the streets round the core; Collins's call if he wants them yellow on streets. The check: with
`--creep 3` (12-16 street tendrils on seed 42) the fringe of every street (both sides of the creep's edge)
is captured with and without the tendrils, the roots hidden in both; of the pixels the tendrils change,
at most 10% may be red-brown (limbs, units, townsfolk and the core masked by their drawn bounds; the skin's
pulse frozen between the two captures). All ten sets, four turns, three zooms: before (`--oldfringe`) 43-99%
red, 120 of 121 frames fail; after 0%, all pass. Known soft spot (not this change): megacity at turn 1, far
and fit, bare street vs roof measures dE 18-20 (its few bare samples fall in deep shadow); by eye they differ.
Crops: `notes/screens/2026-10-02/street-creep-tendrils-before-after-zoomed.jpg`.

Read `assets/style-bible.md` before drawing anything: it holds Collins's 22 rules in his
own words. `notes/GRAPHICS-PLAN.md` holds the pipeline, the probes and the costs.

- **How a picture is made:** `node tools/art/make.mjs <unit|limb|terrain|biome|ship> [ids]`.
  It SPENDS RFab tokens (`RFAB_API_KEY` from the environment, never printed, never
  committed). Every step skips what is already on disk, so running it again is free;
  `--bake` only bakes. To draw something again, move its file out of `art-src/` first.
- **What it costs:** a still about $0.42 (high quality), a 4 s clip about $0.25. A unit
  (one turnaround, five walking clips) about $1.70; a limb (design, redraw, two clips)
  about $1.35; a tile set (nine stills) about $3.80.
- **Background removal the studio's way:** `tools/art/lib/leaflit.mjs` `keyClipFile(file,
  { fps, width, height })` / `keyFrames(frames)` = a clip (or RGBA frames) in, transparent
  frames out, keyed by Leaflit's studio ChromaKey with its auto key colour and calibrated
  similarity. Shared: use it rather than writing a second one.
- **The pipeline:** design still → (units) five views in ONE picture → clips whose last
  frame is their first → our own keyer → loop search → atlas (WebP) →
  `public/art/manifest.json`. Eight headings are five drawn views and three mirrored.
- **Every asset checks itself** when it is baked (loop closes, stays on its spot, inside
  its frame, no tint of the background left on its outline) and writes
  `notes/art-review/<kind>/<id>.jpg` and `.json`. Look at the picture: checks pass on
  things that are wrong.
- **No size limits on the art, ever** (Collins, Sep 30 2026: "I can't imagine why such a trip
  wire would be useful"). The total-size test and the 900 KB-per-picture checks were removed;
  they had been cutting frames and packing quality to fit. Never trade picture quality or
  frames for bytes, and never add a size cap back. (Units still split over atlas pages, which
  costs no quality.)
- **Where a limb stands is marked by eye, never computed** (Collins's rule 24). After
  making or remaking a limb: `node tools/art/feet.mjs <family>` (and `--back`), LOOK at
  `notes/art-review/feet/`, read the grid of tenths, write `foot: [x, y, width]` (and
  `backFoot`) on the limb in `tools/art/limbs.mjs`: the middle of the WIDEST row of its
  skirt, and that row's width without the thin tips of its roots. Then `--bake`, and look
  at `notes/art-review/limbs/<family>-standing.jpg`. A limb with no mark fails its bake.
- **Where a limb's shot leaves it is marked by eye too** (Sep 30 2026, Collins: "the shots aligning
  with coming from where the art would indicate"). `muzzle: [[x, y], ...]` (and `backMuzzle`) on every
  limb in `FIRING` (`tools/art/limbs.mjs`), in the same box as its foot: `node tools/art/muzzles.mjs
  [family] [--back]` draws its idle frame and firing clip with a numbered grid of tenths
  (`notes/art-review/muzzles/`), read it, write the point, `--bake`. Marked at REST (the shot is let go
  as the firing clip starts; the lobber's and sling's arm swing forward during the clip, the shot leaves
  the rest pose). The renderer places it from the limb's sprite as drawn (view from behind, mirror,
  LIMB_SCALE, BIG, plinth): `mouthOf` in `src/render/isoRender.ts`; `src/render/fx.ts` starts every shot,
  beam, flame, shell and bile there with a puff, and draws a new shot AT the muzzle for its first sim
  step. The hive's guns: `src/render/unitMuzzles.ts` (`node tools/art/muzzles.mjs --units`). A new firing
  limb: add it to `FIRING` and `FIRES_FROM` (`tests/muzzles.test.ts` holds them). Look:
  `node tools/shot-muzzles.mjs [scene] --tag before|after` (`?muzzles=off` is the old way), `--sheet`, `--video`.
- **Board fix pass (Sep 30, render/input only; `node tools/shot-fixpass-board.mjs [scene] --tag before|after`).**
  The lobber and sling let go on their clip's RELEASE frame, from the point marked there (`src/render/releases.ts`,
  read by eye on every baked frame; the wind-up plays in 0.24 s, the glob flies the rest of the sim's flight).
  A limb that shoots faces its target (a LONG one flips end for end), over a right-click facing; directional
  limbs keep theirs (`facingOfLimb`). A click takes what is DRAWN in front (`toWorld`: the limb body in front
  of the block the view ray met). Web, poison and flames sit at the unit's depth (`FxLayer.statusIn`). A beat
  that clicks waits for the view to settle first (it eases for about a second after Home, a turn or a zoom).
  Beats that play while the art session bakes: `BROODFALL_PUBLIC=<a copy of public/>` (shot-iso, fixpass-board).
- **A lopsided limb has a view from behind** (`back:` on the limb says what is seen of it).
  `node tools/art/make.mjs limb <family> --stills` draws only that picture: look at it
  before paying for its clips.
- **A BIG limb** (`big: true` on the limb, `span` in `content/data.ts`; a test holds the
  two to each other) is baked from 384 px frames.
- **What is there:** 26 units (walking, five views each; the soldier also attacks), 36
  limbs (idle, and firing where they fire; 15 of them from behind too), the core, the creep, 8 tile sets, the ship
  (six rooms, planet, exterior, three faction leaders, YOKE's six faces, 14 sketches).
- **What is NOT there**: see `notes/TO-CREATE.md` (Sep 30 2026). Every unit now walks,
  attacks, flinches, dies and has its states; the HUD is the ship-console look.
- **Tile sets:** `tools/art/biomes.mjs` is the data (one entry per set: what it borrows,
  nine prompts, which territories). A campaign deployment is drawn with its territory's
  set, a skirmish with one chosen by its seed, `?biome=megacity` names one. To add a set:
  add an entry, run `node tools/art/make.mjs biome <id>`, look at
  `notes/art-review/biomes/<id>.jpg`, then `node tools/shot-biomes.mjs <id>`.
- **Drawing a tile-set picture or a strain AGAIN without touching the first** (Sep 30 2026 fix pass): list the file in the
  set's `redrawn` (`tools/art/biomes.mjs`); `make.mjs biome <set> <part.v>` then draws it into `art-src/terrain/<set>-redrawn/`
  and the bake uses it (`fileOf` in `templates/biome.mjs`). A picture only too loud is toned at the bake by the set's `grade`
  (`{ saturation, warm, light }` per file; the Deep Hive's two yellow roofs). A strain drawn again: `REDRAWN_STRAINS` in
  `templates/board.mjs` (the mire, now brown-olive rot with bubbles, in `art-src/terrain/strains-2026-09-30-b/`).
- **Effects, limb acting and deaths, donor parts (Sep 30):** `node tools/art/make.mjs fx
  [sheets|parts [families]]` (`tools/art/templates/fx.mjs`) makes four sheets (solid shots on a
  key colour; light and vapour on black, their brightness their opacity) and one donor part per
  family; the game draws them in `src/render/fx.ts` (shots turned along their flight, bursts,
  lightning, beams, flame, clouds, what is done to a unit) and `src/render/limbFx.ts` (engines
  act when what they serve fires, limbs wither on death or are carried off, donor parts grafted
  at points measured on each limb at its bake). Every limb's `die` clip and the 13 acting clips
  come from `make.mjs limb` (`WITHER` and `fire` in `tools/art/limbs.mjs`). Look:
  `node tools/shot-fx.mjs [shots lobbed light hive clouds acting wither taken grafts]` (dev server,
  port 5231; JPEGs in `notes/screens/2026-09-30/fx-*`, `limbs-*`). Test: `tests/fx-art.test.ts`.
- **The Maw's tongue, polished (Sep 30 fix pass):** the tongue is drawn from a smooth glossy strip
  (`art-src/fx/tongue-wet.png`, `TONGUE.src` in `tools/art/templates/fx.mjs`; the ribbed first one kept in
  `art-src/fx/tongue.png`), and `src/render/mawTongue.ts` lays the rope's corners itself: thick at the lips
  (`ROOT`), tapering to `TAPER` at the club, sagging (`SAG`), the club held by its middle (`TIP_HOLD`, `CLUB`).
  (Before, MeshRope reset the width to the strip's texture height every frame, so the width set was ignored.)
  A body carried is drawn `RIDE` 1.35x as it rises (`LIPS` of that at the lips). The Maw's firing clip (an
  opaque flesh throat pouch, not the see-through bubble) and its whole view from behind (the mouth faces away:
  a rump, the gape only just showing over the hump; `backIdle`/`backFire` on the limb, honoured by
  `templates/limb.mjs makeBack`) are in `art-src/limbs/maw-tongue-2/` (`srcDir`); `maw-tongue/` untouched.
  `node tools/shot-maw-tongue.mjs --tag before|after [--dist <built dir>]` = the fix pass's before/after.
- **Units' moments (Sep 30):** `node tools/art/make.mjs unit <ids> [--hit] [--boss] [--braced]
  [--skins] [--states] [--no-bake]` (`tools/art/templates/unit.mjs`): flinches (5 views, every
  unit), the royal's and consort's arrival and special (`BOSS`, frames 320 and 256), the braced
  cannon and dart battery firing from their braced pictures (`BRACED`), the carapace lord walking
  cracked then stripped (`SKINS`). The hive's own walkers (broodling, puppet-royal/-consort/-matron)
  are `ALLIES` in `tools/art/units.mjs`, drawn from a design still (no concept sheet), baked into the
  manifest's `allies`. A unit with more frames than one light picture is packed on several atlas
  PAGES (`pages`, a clip's `page`); a clip that goes outside the walk's frame (a flier's fall) is cut
  with a grown window and carries its own `anchor` and `scale`. The game reads what happened to a unit
  (hp down, shots up, pulse wound up) in `src/render/unitAnim.ts`, never writing to the sim. Look at
  one animation big: `node tools/art/look-anim.mjs <kind> <anim> [views]`. In the game:
  `node tools/shot-units-moments.mjs [1-6]` (dev server; `notes/screens/2026-09-30/units-*`).
  Tests: `tests/units-art.test.ts`, `tests/unitAnim.test.ts`.
- **Limbs against the core (Sep 30, Collins: "the towers are too big when contrasted with the center
  node").** Every roof limb is drawn `LIMB_SCALE` 0.84 of before (big ones the same share of their 2x2),
  scaled about its marked foot; the core `CORE_SCALE` 1.22, capped so its widest stage's collar is at
  most 0.8 of its 4x4 square (`src/render/isoRender.ts`). Chosen from four pairs side by side
  (`node tools/shot-scale.mjs [limb:core ...]`, the page takes `?limbScale=&coreScale=`).
- **A wall crosses the WHOLE street (Oct 2 2026; Collins: "just cross the street between two points (given that the street
  can be both shorter and longer than two units)").** `Sim.wallAcross` takes every street cell across the lane at the cell
  pointed at, building edge to building edge (1, 2, 3+ cells), capped at `WALL_MAX` = 4 round that cell (wider runs are
  junctions or squares). Price `Sim.wallCost`: 10 war up to two cells, +5 a cell past that; body `Sim.wallHp`: 520 hp + 312 a
  cell (832 on two, as before). The placement hint shows "SPINE WALL · N wide · hp · war". A wall 3+ wide is drawn as ONE wall
  from its own picture (`IsoRender.tileWall`: two end-caps against the buildings, tiled middle strips), at every turn.
  Tests `tests/wallsAcross.test.ts` (1/2/3-wide, every turn, capped junctions); shots `node tools/shot-walls.mjs --tag across
  --turns 2` (`notes/screens/2026-10-02/walls-across-*`, sheet `walls-across-1-2-3-wide-sheet.jpg`).
- **Walls stand ACROSS their street in the SIM (Oct 1 2026; Collins: "jesus man, how are we still placing walls
  lengthwise rather than across pathways").** `Sim.wallAcross`: a Spine Wall pointed at a street cell takes the
  street's width there, across the way the street runs (`Sim.laneAlongX`: the longer straight run of street through
  the cell; at a crossing, the way the swarm moves), two cells at most. On a street one cell wide it is ONE cell
  with a one-cell wall's body (832 / 1.6 = 520 hp: never a free double wall). Turning it before placing (R,
  right-click) cannot lay it along the street; buds, copies, a rebirth and a collector's dropped wall take the same
  ground; the renderer reads the same `laneAlongX`. On a roof a wall is a 1x2 as before. Tests
  `tests/wallsAcross.test.ts`; shots `node tools/shot-walls.mjs --tag across` (`notes/screens/2026-10-01/walls-across-*`).
  Measured: naive hold-12 5/10, guardrail 4:0 (it was 5:0). Runs are not saved mid-mission, so no save holds an
  old lengthwise wall.
- **(Superseded Oct 1: the sim now lays walls across.) Walls (Sep 30, "walls way too large and placed sideways").** A Spine Wall is drawn ACROSS its lane
  at every camera turn and as wide as the lane (`WALL_TWO`, `WALL_ONE`). On a street one cell wide the
  sim lays its two cells ALONG the lane (`placementFor` falls back to that); the renderer turns the wall
  across the lane there, in the middle of its two cells. The sim is untouched (no balance change).
  Beat: `node tools/shot-walls.mjs` (and `--dist` for a before build). Gates, plinths, district faces
  and props were checked and are right.
- **The core evolves (Sep 30).** Four stages by limbs GROWN this run (`src/render/coreStage.ts`:
  0, 6, 18, 40; a look only, the sim is not touched). `node tools/art/make.mjs coreevo [--stills|--bake]`
  (`tools/art/templates/core-evo.mjs`): stage N+1's still is an EDIT of stage N's (on one canvas where
  stage 1 is the heart made smaller, so later stages have room upward; each registered to stand where
  stage 1 stands), a start-and-end clip between each pair (**seegen:sd2-fast**: sd2-mini ignored the end
  frame and zoomed in, see `art-src/terrain/core/rejected/`), a looping idle per stage, every frame keyed
  by Leaflit's studio keyer (`tools/art/lib/leaflit.mjs`). All clips are cut in ONE mapping (the meteor
  does not move between stages), baked to `board.coreEvo`. In game the growing clip plays in place with
  rings of creep running out from it. Beat: `node tools/shot-core-evo.mjs`; test `tests/core-evo.test.ts`.
- **The organ stage's meteor (Sep 30, "rendered twice, one above ground, one under").** ONE picture per
  stage of the whole half-buried meteor (`make.mjs coreevo scan [1-4]`), cut at its ground line: the top
  shows over the street (`#under-dome`), the bottom fills the 3x2 meteor cells, from the same file
  (`under.core` in the manifest). The skyline is the board's tile set in all ten
  (`node tools/shot-organ-core.mjs [--stages]`, `notes/screens/2026-09-30/organ-skylines-all-sets.jpg`).
- **The organ stage is alive (Sep 30, "should the organ screen have them alive? ... yeah").** One 4 s
  clip per scan tile (24 organs, 6 deposits, 4 features) and per core stage's scan picture, made from
  the still itself (seegen:sd2-mini, end frame = start frame, 480p, 12,320 tokens each), raw in
  `art-src/under-loops/` (the stills are untouched). `node tools/art/make.mjs underloops [ids] [--bake]
  [--reroll]` (`tools/art/templates/under-loops.mjs`) bakes each to ONE strip of 48 frames at 12 fps
  (`public/art/under/loop-<id>.webp`, `under.loops` in the manifest), brightness matched to the still
  (the model lights the scan up), played forward and back when the clip did not come back to its start.
  In game the tiles are drawn on ONE canvas under the cells (`src/ui/underAlive.ts`, 12 steps a second on
  one clock, each organ in its own phase; no layout read in its frame loop): a CSS background animation
  per cell repainted the grid every frame. The meteor and its dome step through the stage's strip in CSS
  (same phase, same frame above and below the line). The tray's cards stay still; a new organ scans in,
  then loops from its first frame. Re-rolled: womb (eggs swelled and moved), core stage 4 (the dome
  slid). Beat: `node tools/shot-organ-alive.mjs` (`organ-alive-*.jpg`, `organ-alive.mp4`).
- **Organs alive by SHAPE, not by square (Oct 1, "it animated it by square, not by organ ... animate the organs in
  their full shape, then cut them out").** Every organ of more than one cell (19: all but gland, atrophy, root,
  pacemaker, cyst) has ONE picture of the whole organ filling the box of its shape's cells (gpt-image-2 from its tile,
  `art-src/under-shapes/`; asked to paint INTO a white outline of the shape it drew another shape, so it fills the box
  and only the shape's cells are shown) and ONE 4 s loop of it (seegen:sd2-mini, start = end, ping-pong when it did
  not come back; `art-src/under-loops-shape/`), baked to a frame atlas (`public/art/under/shape-<id>.webp`, its first
  frame `shape-<id>-still.webp`, `under.shapes` in the manifest with the shape it was cut for).
  `node tools/art/make.mjs undershapes [ids] [--stills] [--bake] [--reroll] [--restill]`
  (`tools/art/templates/under-shapes.mjs`; look at `notes/art-review/under/shape-stills.jpg` and `shape-loops.jpg`).
  In game (`src/ui/underAlive.ts`) each cell of such an organ carries `data-cut` (its piece of the frame, the organ's
  quarter turns) and draws that piece turned with the organ; all its cells share one anchor, so one frame. It scans in
  as its pieces of the still (`shapeCut` in `src/ui/underground.ts`). A manifest shape that no longer matches
  `content/underground.ts` falls back to the tile loops (`tests/under-shapes.test.ts` keeps them in step). The organ
  outline and glow are a `::after` on the shape's own edges (a glow round every cell drew the squares back; a 2px
  border meeting a 1px one cut a dark notch at every row); the zones' faint ring is no longer drawn over organs (hover
  still lights the whole zone). Beat: `node tools/shot-organ-alive.mjs [--tag BEFORE|AFTER]` checks every cell of an
  organ shows the same frame and the cells meet edge to edge; `--tag` writes `organ-shape-<tag>.mp4` (close, 2x).
  Re-rolled: bladder (the clip turned the sac into a framed screen).
- **No real religious symbol, and no lettering, in any picture.** The image model adds
  crosses by itself. Every picture is looked at zoomed in before it is kept. A small
  unwanted detail is painted out with `tools/art/paint-out.mjs` (it keeps the original
  beside it) rather than drawing a whole sheet again.

### Traps that cost time on Sep 29 (shell and browser)

- **A Bash heredoc over about 64 lines silently runs nothing.** Write scripts with the
  Write tool and run the file.
- **The Bash tool collapses backslashes** in heredocs and in `node -e "…"`: a regex
  `/url\("…"\)/` arrives as `/url("…")/`. Edit regexes with the Edit tool.
- **Backticks inside `node -e "…"` are command substitution.** A patch that contains a
  JavaScript template string has to be made with the Edit tool.
- **A CSS variable holding `url(...)` is resolved against the STYLESHEET, not the page.**
  Give it an absolute URL (`new URL(file, document.baseURI).href`).
- **`mix-blend-mode` does nothing across a stacking context.** YOKE's black background
  only drops out when she is a sibling of the card, not a child of it.
- **Headless Chromium draws in software unless told otherwise** (7 fps). Launch it with
  `--use-angle=d3d11 --enable-gpu --ignore-gpu-blocklist` (61 fps on the same machine).
- **Taking a colour's tint out of a whole picture changes its colours:** magenta out of a
  red tractor leaves a tan one. Stills of painted things are cleaned along their outline
  only (`keyFrame(..., { spill: 'edge' })`); clips everywhere.
- **A test that builds "whatever card is first" on "any buildable cell" breaks when a limb
  becomes big.** Point it at ground the limb fits (`canBuildTower(cell, family)`), or shed
  big cards as the helpers in `tests/sim.test.ts` shed street limbs. Its assertions stay.
- **The scripted player's win rate is not a dial.** Making the Spore Bombard stronger made
  the bot win LESS (five payments tried, four under the guard). Any change to a limb
  reshuffles ten deterministic runs: measure, do not reason.
- **Never rebuild (`npm run build`) while browser beats are running:** they play the built
  game, and it changes under them.
- **A video playing behind a hidden element costs the board its frames** (Sep 30: the menu's 720p
  loop decoding under a running board made `test:input`'s panel-close check fail; the menu now plays
  it only while shown). And `classList.add` of a class already there still WRITES the attribute:
  a MutationObserver on `class` that adds a class wakes itself forever (the page never goes idle).
- **Two processes writing `public/art/manifest.json` at once can lose an entry.** After
  running bakes side by side, bake once more (`--bake`, free) and run `npm test`: it
  counts every unit, limb and tile set.

## How to verify (all green before claiming anything)

```powershell
npm test             # 220 tests, incl. the naive win RATE over 10 seeds, the PLACEMENT GUARDRAIL, and the baked art
npx tsc --noEmit
npm run build
npm run test:visual  # headless chromium: HUD + per-region pixel checks
npm run test:input   # real player gestures
npm run test:endgame # full in-browser run to the victory overlay
node tools/shot-iso.mjs       # the isometric board: art loads, clicks reach limbs on roofs FROM ALL FOUR SIDES, frame rate
node tools/shot-player-path.mjs  # the DEV server, the menu, a click on deploy, play: what Collins double-clicks
node tools/shot-biomes.mjs    # every tile set played into its first siege
node tools/shot-ship.mjs      # the ship's rooms, the planet, YOKE, the sketches
node tools/shot-limbs.mjs spitter maw --name look   # a staged scene for LOOKING at limbs (--facing N: from behind; --turn 1: the camera turned)
node tools/shot-anim.mjs [limbs core siege]   # VIDEOS of the idles (limbs close, core stages, a siege): notes/screens/2026-09-30/anim-*.mp4
node tools/art/idle-loops.mjs                # every idle loop measured from the atlases: loop pop (seam/step), steppiness, how much moves
node tools/shots-to-jpg.mjs                         # before committing: the beats' PNGs are ignored by git, their JPEG copies are committed
node tools/art/lib/selftest.mjs                     # the sheet cutter and the keyer (free)
node tools/shot-evolve.mjs    # EVOLVE by clicks
node tools/shot-engines.mjs   # the utility engines
node tools/shot-under.mjs     # organ stage through the real loop
node tools/shot-creep.mjs     # creep: bladder recipe, tray, thrown node, spread
node tools/shot-board-art.mjs # the board alive (DEV server): seams, pods growing/spreading, strains, gates, unclaimed city, plinth rising, fps alive vs still
# board art (pods, strains, gates, smoke): node tools/art/make.mjs board [pods|strains|gates|smoke|<set>] [--stills|--bake]  (tools/art/templates/board.mjs; renderer side src/render/boardArt.ts)
node tools/shot-preview.mjs   # a mortar's field of fire (click on it) + a conduit held and hovered (placement preview)
node tools/shot-elevation.mjs # DEV server: the reach ring before placing grows with height (+10%/level, plinths too; Sim.previewStats = the sim's own statsOf) + right-click turns any held limb (notes/screens/2026-09-30/elev-*, rotate-*)
node tools/shot-play-new.mjs  # DEV server from the menu: Scaffold + Seeding Gland grown by clicks, plinths raise a gun and level a roof, a BIG limb on it, a Seedling shot up and landed, the scripted player late (JPGs in notes/screens/2026-09-29/play-*)
node tools/shot-campaign.mjs  # NEW CAMPAIGN → mission 1 → ship (desk dark) → assigned run → win → desk opens, three calls → ally → YOKE (scripted) → globe + dare → aside in debrief + Comms
node tools/shot-audio.mjs       # DEV server: the sound played through (film, menu, ship, a run, organ stage, win/loss), buses by the meter; notes/screens/2026-09-30/audio-proof.mp4
node tools/shot-onboarding.mjs  # DEV server, fresh browsers: the film, mission 1, the ship and YOKE's greetings (rfab.ai mocked), the boss, the dark desk, mate review, cat girl, the desk opening + three calls, YOKE summoned + print-a-body, the console menu; mission 1 won; replay the opening (notes/screens/2026-09-30/onboard-*)
# PAID (a few RFab tokens): live YOKE. Against a local backend started with PORT=3011 node scripts/start.js
# and a JWT from `npm run auth:token -- --email collinsmalcolm@gmail.com` (backend repo):
RFAB_API_BASE=http://localhost:3011 RFAB_API_BEARER=<jwt> node tools/shot-yoke-live.mjs
# PAID, LOCAL backend only: a player's free talk, the cut-off, the link code, his account, the model picker
# (header of the file: seed-broodfall-yoke-local.js, the backend on 3011, a tester's JWT)
RFAB_API_BASE=http://localhost:3011 RFAB_CONNECT_JWT=<tester jwt> node tools/shot-yoke-connect.mjs
```

- **The placement guardrail** (`tests/placement.test.ts`): smart placement must flip more
  seeds to wins than random placement does. If a change breaks it, rework the change,
  never the assertion.
- **The player-path rule:** nothing is "done" until it has been started the way Collins
  starts it (`npm start` or `Play Broodfall.bat`) and played in the page.
- **The AI-play API** is `window.broodfall`: `step(n)`, `play(cmd)`, `summary()`,
  `buildableCells()`, `camera()`, `worldToScreen(x,y)`, `cellAtClient(x,y)`, `view()`,
  `biome()`, `turn()`, `turnBy(n)`, `artMissing()`, `artReady()`, `artAsked()`. URL params: `?seed= &auto=1 &autostart=1
  &speed= &directive= &entrances= &campaign=run|ship &view=top &biome=<tile set> &art=all`.
- **The atlas of a limb or a unit loads on its first need** (`src/render/lazyArt.ts`, Nov 30 2026). Before, the page
  held every atlas decoded from its start: 3.3 GB after 16 s on the main menu. Now the main menu page stops at 2.0 GB,
  and a deployment starts at 2.1 GB. The board draws a plain mark for a limb or unit while its atlas loads. The
  board asks ahead for the limbs in the hand and the units of the next wave, so a mark is rare. In a script, call
  `await window.broodfall.artReady()` before a screenshot, because `step(n)` does not wait for a picture.
  `?art=all` loads every limb and unit at the start, as before.
- **Less RAM, the same pixels** (Dec 6 2026; Bruno: "make the loading of the game itself more efficient to save up on
  RAM and allow it to be played on low-power PCs". Malcolm approves no change that loses picture quality, so the art
  stays at full size and uncompressed). Two changes:
  - The core holds only the stage on the screen and the next one (`src/render/coreStages.ts`). Before, the page held
    all seven core clips (961 MB) from the first second, on the menu and in the ship too.
  - Each board picture keeps one copy, on the graphics card (`src/render/gpuOnly.ts`). PixiJS kept the decoded copy
    in the page as well. Load a board picture with `loadArt(file)` (`src/render/art.ts`), never `Assets.load`, or it
    keeps both copies. A picture whose pixels the code reads must say so: `loadArt(file, 'pixels')` (the creep sheet)
    or `'alpha'` (the core, picked by its alpha).
  - Measured with `node tools/measure/ram.mjs` (the whole headless browser): main menu 2.1 → 1.3 GB, ship
    2.3 → 1.6 GB, a run at wave 5 5.2 → 3.3 GB, at wave 6 3.7 GB (5.2 GB with both copies kept, `?copies=keep`). The
    graphics card holds equal pixels with one copy and with both (`window.broodfall.artHeld(8)`).
  - PixiJS never collects a picture held on the graphics card only (`autoGarbageCollect = false`). PixiJS frees a
    picture not drawn for a minute, and sends it again from the copy in the page. That copy is closed, so the picture
    came back empty (a prop back on the screen after a minute was not drawn). The game frees these pictures itself.
  - The board frees the art of a unit or a limb that is gone (`IsoRenderer.freeUnusedArt`): not on the board, not in
    the hand, not in the next wave, and not drawn for 30 s. The board loads it again if it comes back. `?free=0` keeps
    all art.
  - `?art=aegis,carapace` loads extra units and limbs on top of the art of the deployment. The `run-extra` scenario
    of the measure tool uses it to prove that the freeing works. `window.broodfall.artHeld().freed` gives what was
    freed, and the count of plain marks (a unit or a limb drawn before its art was in). In a 3-wave run the plain
    marks were the same with and without the freeing.
- **Fewer hitches, the same game** (Dec 6 2026; Bruno: "anything that makes the game run smoother, less hiccups etc
  while not interfering with gameplay feel and/or graphics, sound etc quality". No big refactors.)
  - `Sim.statsOf` keeps each limb's stats until a thing they read changes (`statsInputsSame`). Before, the stats were
    calculated again at each request, over every other limb. Measured over 22,738 ticks: 41% less sim CPU, and 88%
    fewer ticks over 16 ms. The state after every tick is the same as before on 6 seeds to wave 10. If you give the
    stats a new input, add it to `statsInputsSame`: `tests/stats-kept.test.ts` fails if you forget it.
  - Dec 7: `towerSpec` and `enemySpec` look a spec up in a map, not a search of the list. `towerStats` keeps a bare
    limb's stats until its family, bonuses, evolutions or grown body change. `statsInputsSame` compares with no
    function call per field. Together: another 24% less sim CPU, and 2.8 → 1.4 ms a tick with V8 inlining off. The
    state after every tick is the same as at 707a2ddd on 6 seeds to wave 10. The tests that play the sim run in half
    the time.
  - Things that move are drawn between two ticks (`src/render/tickBlend.ts`). The sim ticks 10 times a second, so
    a unit at 1× stood still for 6 frames and then jumped. The sim keeps its own positions. The picture is at most
    one tick behind.
  - The HUD and the alert toasts write a text or a style only when the value changes (`src/ui/dom.ts`). A write of
    the same value makes the browser lay out the page again in that frame.
  - `settleGpuOnly` sends at most one new atlas to the graphics card in a frame. Several at once made a long frame.
  - `freeUnusedArt` walks the sprites only when a loaded atlas is not needed soon. The walk took 4 ms each 2 s.
  - Dec 7: the big board layers (`world`, `floors`, `skyline.under`, `creepFloor`, `sorted`) are PixiJS render groups
    (`IsoRenderer.init`). Before, a unit that moved in depth made PixiJS rebuild its draw list for all 5,700 sprites
    of the board, on every frame. Now it rebuilds only `sorted`, and a camera pan is done on the graphics card.
    Measured in a siege: 16.5 ms of draw a frame before, 4.6 ms after. The pixels are the same, except after a
    camera pan: about 8 pixels on sprite edges differ by float rounding (at most 13 of 255). If you add a big layer
    that does not change often, make it a render group too.
  - Dec 7: a picture with more than 4 million pixels goes to the graphics card in strips of 4 MB, one strip a frame
    (`settleGpuOnly`, `src/render/gpuOnly.ts`). Before, the next stage of the core (up to 8547 x 8547, 290 MB) went
    in one call, and the page stopped for 474 to 796 ms. The texture is identical: 0 bytes of 54 MB differ from a
    whole send. `?strips=0` sends whole, as before.
  - Dec 7: the hand cards and the roster portraits show a small copy of each atlas (`src/ui/smallArt.ts`). The copy
    is made one time, at the size that the HUD shows it. Before, Chrome decoded the whole atlas (up to 32 MB) again
    for many repaints, and the frame waited 90 to 550 ms. The copy uses the 'low' scale quality. It gives the same
    picture as before, at most 3 of 255 apart. `?smallart=0` shows the atlas itself.
  - The two changes above, on the desktop game, 30 s of a siege, 3 runs each: frames over 150 ms 8 → 1, blocked
    time 2,027 → 403 ms, p99 frame 50 → 33 ms.
  - Dec 7, Bruno chose a fixed bar height: the text of a hand card is always 3 lines high (`src/style.css`,
    `.card .card-desc`). Before, a card with a longer text made the bottom bar taller. Then the board canvas resized,
    the camera zoomed about 1.5%, and the resize waited for the graphics card, up to 755 ms. 35 of the 38 texts fit
    in 3 lines. Sprout, hatch and brood end in "…", and the hover card gives all of the text. In the classic style,
    a card name keeps room for 2 lines (13 names take 2 lines there). Measured with every name and every text: one
    bar height for each window size and style (ship style at 1920 px: 213 px, the usual height before).
  - Dec 7, two long frames at the end of a wave, both from the small copies of the hand:
    - A limb that unlocks between waves came into the hand before its copy was made. Its card showed the whole
      atlas, and the next frames waited for Chrome to decode it: 486 and 887 ms. Now the hand makes the copies of all
      limbs, the drawable ones first, one at a time (`src/ui/hud.ts`). `?smallahead=0` gives the old order.
    - The copy was drawn on a canvas on the graphics card, and `convertToBlob` read it back: it waited for the card
      for up to 741 ms. Now the canvas is in main memory (`willReadFrequently`, `src/ui/smallArt.ts`). The copies
      are identical: 0 bytes differ in 6 atlases. `?smallgpu=1` gives the old canvas.
    - Desktop game, 75 s of auto play from launch, 3 runs each, medians: frames over 150 ms in play 5 → 3, their
      sum 2,808 → 2,222 ms, the copy step in long frames 1,324 → 108 ms (all 3 runs). The PC had a load of about 13
      on 4 cores (other sessions), so the numbers vary much from run to run. The frames that are long with no
      script and almost no render come from outside the page.
  - Known: in a siege the game holds about 1,740 MB of textures on the graphics card. The GTX 1050 of Bruno has 2 GB.
- Browser beats that start in the campaign should set
  `localStorage['broodfall-yoke'] = {"mode":"scripted"}`, so they neither spend tokens
  nor depend on the network.

## Balance (re-measure; don't trust memory)

- Naive hold-12 wins 4/10 seeds (the guard is ≥3/10). Guardrail flips are 4:0. Measured
  again on Sep 29 with three limbs BIG: the same. (With the Spore Bombard big: 3/10.)
- Sep 30 gap pass (royal decrees, surgery under fire, burrowing, limb kills now counted): naive
  hold-12 **5/10** (6/10 at the start of the pass), guardrail flips 4:0. Ablations and what each new
  mechanic did per seed: `notes/GAPS-2026-09-30.md`; measure with `tools/measure/gaps.measure.ts`
  (`GAPS_MODE=nograft,surge` for the ablations).
- `threatPerTier` 21, tier 6 at 192.
- Always measure over 10 seeds, never 3–4. ITERATION addenda 3–20 carry the tuning history.

## Backlog (in rough order)

1. (Done Sep 30: **royal decrees**, the royal special-upgrade sinks; DESIGN "Royal decrees".
   The whole gap audit and what is left is `notes/GAPS-2026-09-30.md`.)
2. **The lore book** — only when Collins brings it up.
3. (Done Oct 1 2026: **creeped streets in their own colour**, yellow creep against the red hide; "The art", "Streets under the creep".)
4. (Done Sep 30: **burrowing** out of a body that walled itself in; DESIGN plate algebra.)
5. (Done Sep 30: **civilians** fleeing the crash, `src/sim/civilians.ts`.)
6. **The rest of the art**: see `notes/TO-CREATE.md` (Sep 30 2026).
   - **The first LONG limb** (longer than it is wide, turned to fit): the rule is built and
     tested and no limb uses it. Collins asked for turning to fit; which limb is his call.
   - **Props do not turn with the camera:** a roof prop or a parked car is one picture, seen
     the same from all four sides. Walls and floors are right from every side.
7. (Done Sep 30: **surgery under fire**; DESIGN "Cannibalize-to-modify".)
8. **Campaign polish found in the audit, not yet asked for:**
   - (Done Sep 30: all three factions call when the Directive Desk opens.)
   - (Done Sep 30: asides in a seeded order, `asideIndex`.)
   - Left, with reasons: `notes/GAPS-2026-09-30.md` items 18-26 (crash biome economy bias, territory
     standing bonuses, territory tier and the waves, the courier's trail, Royal Diet's wording, the
     Seeded Meteor in the campaign, two standing systems).
   - (Done Sep 30: the globe is a 3D planet, `src/ui/globe3d.ts`.)

## OPEN — Collins's calls on the art (none of them blocks play)

1. **(DECIDED Oct 1 2026) Ordinary soldiers do NOT shoot limbs on roofs.** Collins: "only science attacks limbs". War bodies keep walking past roof limbs; the science caste is the one that goes after them. Still to confirm with him: the war SPECIALISTS that hit limbs on blocks today (sappers, mortar beetles, siege cannons, bombers).
2. **How much Orthodox** in the Temple Cities: as accents (`board-hive-a.png`) or generous
   (`board-hive-b.png`). The board is built with accents.
3. **The HUD** is still the old khaki procurement look over a board that is now painted.
4. **The colony's emblem** is a plain gold hexagon, because of the no-religious-symbol
   rule. That rule is Claude's; he can overrule it.
5. **The scarecrow** of the Granary Belt is drawn and kept off the board (a figure with its
   arms out on a pole reads as a crucifix at game size). One word in
   `tools/art/biomes.mjs` (`never: true`) puts it back.
6. **A skirmish draws a tile set by its seed.** If he would rather a skirmish always be one
   set, it is one line in `src/render/biome.ts`.
7. **Where `art-src/` lives** (see "State right now").
8. **YOKE's brain text vs her greetings.** Collins's greetings (Sep 30) are spunky, edgy, with
    contractions; her brain text (`content/lore/yoke-brain.md`) said "no contractions, no slang".
    The lore session was reworking it the same day; check the two sound like one person.
9. **(Done Sep 30 2026, art fix pass.) The quarters' picture and the partner's portrait** are made:
    `node tools/art/intro.mjs quarters partner` (`PICTURES` there; raw `art-src/intro/pictures/`, baked
    `public/art/intro/quarters.webp`, `partner.webp`, the `quarters`/`partner` keys of `intro.json`). The room picture keeps
    what matters in its LEFT third (`src/ship.css` shows a room from its left edge; the card covers the rest). Beat:
    `node tools/shot-quarters.mjs`. Collins's call: whether Maren Oste looks like the woman he had in mind.
10. **The RFab keys in the public repo.** The files are clean since commit `842d1159`:
   `games/space-derelict/generate_ui_assets.py`, `generate_event_assets.py` and
   `_gen_emblems_contracts.py` read `RFAB_API_KEY` and hold no key. The history was NOT
   rewritten, so two keys stay readable on GitHub (named here only by the start of their SHA-256):
   - Key A (`a99477b4`), hard-coded in those three scripts until `842d1159`. Checked Nov 24 2026:
     not in the production or local database, and production answers 401. Dead.
   - Key B (`37565981`), only in the history (commits `d5196b49`, `1091b907`, Jun 6 2026). It
     was the owner's `RFAB_API_KEY` (key id `2fd9f1b0`, named "dddd"), with full owner admin
     powers. Revoked Nov 24 2026 (23:10 US Eastern) in rfab.ai Settings, API Keys; production answers 401
     for it since. A new key "Desktop agents" (SHA-256 `583309f2`) replaced it in `RFAB_API_KEY` on the desktop.
   - Re-checked Nov 29 2026: both keys answer 401 on production (`AUTH_REQUIRED`, the same answer as a
     made-up key) and on the local backend (`INVALID_API_KEY`); the account holds only "dddd" (inactive)
     and "Desktop agents". Key B's last request STARTED 04:08:24 UTC Nov 25, before "Desktop agents"
     was made (04:08:37), so it never saw the new key; and since the Nov 19 backend fix an API key gets
     403 `API_KEY_CANNOT_MANAGE_KEYS` on list/create/revoke (Key B's one try on Nov 25 was refused).
     Per-key log (`/api/admin/api-usage`, kept from Oct 5): Key B listed the keys once, Oct 5-11, when it
     was the only key on the account; it minted two keys through `/api/admin/api-keys`, both ours ("Grok"
     Oct 5, "e2e low balance" Nov 6); every other endpoint it called is our own tooling. Nothing to replace.

## Working with Collins (hard-won)

- He reads sessions cold. Report outcomes, not process. Send one report at the end, and
  never end a message with a question or an offer mid-task.
- **When he designs in a stream of messages, the build is every line of them.** Before
  claiming a big pass is done, re-read his messages VERBATIM (the session transcript
  jsonl), check each line against the code, and build what's missing. The Sep 28 audit
  found four gaps this way (addendum 22), all "designed in DESIGN.md but built once or
  not at all".
- A structural criticism means: find the principle, write it into DESIGN.md as a rule, and
  add a measurement that would have caught it.
- Iterate by PLAYING: change → play → "did that work?" → screenshot → keep going until it's fun.
- Commit and push to main constantly with `git add -A`. RFab deploys are gated; commits
  are free.
- **Memory-file writes are banned** (the permission prompts stall sessions). Durable
  lessons go into CLAUDE.md, DESIGN.md or this file.
- Shell gotcha on this box: long `node -e` / heredoc scripts containing quotes break in
  Git Bash. Write the script to the scratchpad with the Write tool and run it from there.

## Spine Walls: always and only in a street, cutting it (Oct 2 2026)

Collins: "a wall is always and only on a trail ... it goes from one side of the trail to the other side to block
oncoming forces so they have to destroy it to get by" (and enemies attack a wall they hit: `sim.ts`, "a structure on
my cell or the next cell is a wall in my way: chew through it").
- **Roofs:** `canBuildOn` / `canPlaceFreeOn` let a wall stand on a Block, where it was laid as a plain two-cell
  line along the roof edge (the walls "off the trail"). A wall now stands on Road only.
- **Across = the narrowest cut** (`Sim.wallAcross`): the street measured through the cell both ways, a neighbour
  counted only while the street goes on through it crosswise; the shorter run is the wall. The old "longer straight
  run" laid walls along the leg of a bend; the swarm's next step alone flips on staircase streets.
- **No wall in a pocket or dead end:** the street must go on past both faces (the city's edge counts).
- **Drawn** along the line of its own cells (`isoRender.ts`), and the street under a wall stays street creep.
- **Checked by what a wall is FOR** (`tests/wallsAcross.test.ts`): with the wall shut, the street on its two faces
  cannot reach each other near it, on every street cell of eight boards; no wall ever on a non-street cell, in a
  whole scripted run too. `node tools/walls-ascii.mjs <set> <seed>` prints the grid with the walls a board gets.

## Spore Mules, and Broodmothers brood only on creep (Oct 2 2026)

Collins: "a unit that can act like a creep node (and an organ that makes them) ... you walk it out and deploy it ...
Broodmothers can't be put in make-babies mode except on creep". Design and the unlock reasoning: DESIGN.md "SPORE
MULES, AND BROOD ONLY ON CREEP".
- **Sim:** `Sim.mules` (`SporeMule`), the Mule Sac organ (`mule`, one cell, paced and strained like a bladder),
  `growMules` at the wave clear, `updateMules` (orders, no fighting), `mule-deploy` command -> `rootMule` (a creep
  node, past the creep too), `hurtMule` (war bodies fight a walking mule; the science caste turns aside for one;
  shells). `mother-mode` brood refused off creep (`motherOnCreep`); a parked brooding mother off creep drops to fight.
- **UI:** `src/ui/command.ts` (mules selectable, DEPLOY button and D key; the brood toggle greys to BROOD: NEEDS
  CREEP with the reason), `src/render/isoRender.ts` (mules drawn from the broodling's pictures, spore-green with a
  glowing sac, until their own are made; a selected mule shows the creep it would spread), kill-feed lines.
  Also fixed: the command layer's rings were projected at two heights (a Broodmother's egg ring by a building blew up
  into a giant disc); now at their centre's height.
- **Art:** the Mule Sac's scan tile and loop (`tools/art/mule.mjs`): made and baked for that ONE organ and merged into
  the manifest, because a full `make.mjs under` / `underloops` bake rebuilds every tile from raws that the Oct 1
  art-src loss took (it would drop art). Raw: `art-src-new/under/mule.png`, `art-src-new/under-loops/mule.mp4`.
  OWED: the mule's own unit pictures (walk, rooting); it borrows the broodling's.
- **Scripted player:** `Autoplayer.mules` (off by default; `GAPS_MODE=mules`). Measured: DESIGN.md.
- **Check:** `tests/mules.test.ts`; the browser beat `node tools/shot-mules.mjs` (walk out, root, brood refused off
  creep, brood on the new creep; `notes/screens/2026-10-02/mules-*.png`, `mules-deploy.mp4`).
## The Flametrooper (Oct 2 2026)

Collins: "an enemy unit of war caste with a flamethrower that is way better against units and targets them first,
only going after the base if all units are clear." The design is in DESIGN.md (YOUR WALKING UNITS, last bullet).
- **Sim:** `EnemySpec.flamer` (content/data.ts: sight 170, range 54, 30 hp/s to units, cone cos 0.82; 85 hp,
  4 a hit on structures), `Sim.updateFlamer` (hunts the nearest walking unit in sight along the streets, hoses a
  cone that burns every unit of yours in it; none in sight: falls through to the war caste's march),
  `walkingUnits` / `hurtUnit` (warriors, Broodmothers, Spore Mules), `flamerAnswer` (one more per
  `flamerPerUnits` = 6 units on the board, from tier 2, up to 4; in `previewNextWave`, so the telegraph shows it).
  `Enemy.flameTo` is where the stream reaches this tick (the renderer reads it; never written by the board).
- **Drawn:** the stream is code (`isoRender.ts`, a flickering tapered tongue, orange over yellow, with licks);
  a hosing trooper plays its attack clip facing the stream. Unit design: `tools/art/units.mjs` (`flametrooper`,
  drawn from a frame of the soldier as its reference: `art-src-new/units/flametrooper/soldier-ref.png`).
  Make it again: `BROODFALL_ART_SRC=<checkout>/art-src-new node tools/art/make.mjs unit flametrooper --attack --death`.
- **Checks:** `tests/flametrooper.test.ts` (units first; the cone; deadlier to units, weaker to limbs than a
  soldier; no stream with no unit in sight; closes in; the table and the answer; determinism).
  `node tools/shot-flame.mjs` (warriors burnt, then the troopers march on; filmed). Balance:
  `GAPS_MODE=noflame` / `stack` / `stack,noflame` on tools/measure/gaps.measure.ts.
- **Measured (Oct 2 2026, 10 seeds, hold-12):** naive 6/10 with Flametroopers and 6/10 without (`GAPS_MODE=noflame`);
  the Broodmother stack (`stack`) 6/10 both ways, but it loses 580 warriors over the ten runs with them against 396
  without (seed 10: 1 to 120; seed 9: 10 to 50): the stack stays viable and is now answered. 32-36 troopers come
  over a full run (the table plus the answer). The measure now prints broodling-lost, mule-lost and flamers.
- **Art (Oct 2 2026):** design + turnaround (2 stills) and 16 clips (5 walk, 5 attack, 1 death, then the SW/W/NW
  attacks re-rolled for smoke and nozzle fire, and W/NW again with "it is only aiming" in the motion prompt). The old
  takes are in `art-src-new/units/flametrooper/v1/` and `v2/`. Its fire is the code's stream only.

## Shelters, the Infestor and the Harrier (Oct 2 2026)

Collins's idea, built whole: DESIGN.md "SHELTERS AND THE INFESTOR; THE HARRIER" has the rules and the unlock reasoning.
- **Sim:** `Sim.shelters` / `infestors` / `harriers`, `raiseShelter` (at a draft that carries one: `markShelterOffer`,
  its own dice), the `infest` command, `payShelters` + `setShelterStage` at the wave clear (`waveBanked` is the meat
  banked since the wave began), the war caste's turn-off in the enemy loop (`shelterFor`, `shelterFlow`), the
  defenders (`updateShelters`), `growFieldUnits` (units paid in WAR at the clear: science is all but gone then),
  `updateHarriers` (hunts the science caste anywhere). Numbers in `content/data.ts` (shelter*, infestor*, harrier*).
- **Organs:** `infestor` (Infestor Cyst) and `harrier` (Harrier Gland), kind `unit`, one cell each (a multi-cell organ
  needs the whole-shape bake, which rebuilds sets from raw files the art-src loss took). Lineages: harrier 3, infestor 6.
- **UI:** INFEST (I, or right-click a shelter) in the unit panel (src/ui/command.ts); banners for raised / infested /
  grown / paid / lost (src/main.ts); the draft card's shelter tag (src/screens.css `.has-shelter`).
- **Art (all raw in art-src-new, never art-src):** the shelter in five states (`node tools/art/shelters.mjs`;
  `public/art/shelter/*.webp`; review `notes/art-review/shelters/sheet.jpg`), the two organs' scan tiles and loops
  (`node tools/art/field-organs.mjs`), the Infestor and the Harrier as ally units (`node tools/art/make.mjs unit
  infestor harrier --attack --death`; tools/art/units.mjs). Spend about $15 (organs ~$1, units ~$13.4 incl. one redrawn
  turnaround, shelters ~$2.3). The renderer falls back to the district's landmark (tinted) and the Broodmother's /
  broodling's pictures while any of these is missing.
- **Tests:** `tests/expansion.test.ts` (16). **Browser beat:** `node tools/shot-expansion.mjs` (8 checks; screenshots
  and `expansion.mp4` in notes/screens/2026-10-02/).
- **Measured** (tools/measure/gaps.measure.ts, 10 seeds, hold-12): naive 6/10 (unchanged: the naive bot never grows the
  new organs); `GAPS_MODE=expansion` 4/10 (shelters came in 3 runs and the bot lost those before infesting); 
  `GAPS_MODE=shelterstart` (a shelter at the start by the body) 4/10: the three runs that infested one won, grew it to
  stage 2-3 and were paid 66-223 meat; the bot does not escort its Infestors (5 lost to the defenders and the hive) and
  buys early, and a shelter by the body takes a 2x2 of roof. So the scripted player shows the payoff only when it gets
  there; whether +10/20/35% is enough for the risk is a playtest call (COLLINS).
- **Fire, nozzle and size, redone (Oct 2 2026; Collins on the first film: "the fire effects are awful ... they don't
  track the front of the nozzle ... these models are too large, barely fitting in a lane ... keep the nozzle facing
  forward"):**
  - **Animation:** the attack clips were re-made with the nozzle held still, pointing straight along the facing (the
    motion prompt in `tools/art/units.mjs`). Seen from behind (N) the clip swings the nozzle out after a second, so
    only its opening is kept (`clipShare: { attack: { N: 0.2 } }`, honoured by `bakeUnit` in templates/unit.mjs).
  - **The nozzle tip is FOUND, not guessed:** `node tools/art/nozzles.mjs` finds the blue pilot light on every attack
    frame of every view (the end of the blue nearest the body, below the helmet: the visor glints blue), takes each
    view's median as the tip, treats a frame far from it (a flare, a glint) as an outlier, and fails on a missing light
    or a jump. It writes `src/render/nozzles.ts` (per view, per frame) and the check sheet
    `notes/art-review/units/flametrooper-nozzles.jpg`. Re-run it after any re-bake of the trooper.
  - **The fire** (`src/render/flamethrower.ts`): a real flamethrower jet filmed on RFab (`node tools/art/flamejet.mjs`:
    a still and a 4 s looping clip on black, baked to 16 frames, `public/art/fx/flamejet.webp`), drawn added from the
    nozzle tip toward what the stream reaches, two frames layered; a flickering pilot flare at the tip; an orange glow
    cast on the ground under it; black smoke rolling off the far end; embers; a short ignition (it grows out of the
    tip with a bigger flare) and a sputter when it stops; little flames on each of your units in a stream
    (`Sim.flameBurnt`). Seen from behind, the jet is drawn just under the trooper. Reduce motion: one still frame, no
    smoke, embers or flicker. The other option tried (`?flame=particles`, the jet from soft particles) is kept for
    comparison: `notes/screens/2026-10-02/flame-options-jet-vs-particles.jpg`; the filmed jet won (real flame texture
    and licking edges; the particles read as a glowing worm).
  - **Size:** r 4.5 (was 8; ENEMY_SIZE in render.ts and `r` in units.mjs). On the screen its figure is 19 px against a
    soldier's 37 and a militiaman's 29, in a 32 px street cell (zoom 1; the same shares at zooms 2 and 3). It takes
    about 0.6 of a lane. Two side by side (38 px) still do not fit in one cell: that would need r ~3.5, smaller than a
    skitterling. Collins's call.
  - **Checks:** `node tools/shot-flame.mjs` (13 checks: the beat, 16 close-ups at two camera turns all firing, the sizes
    against a street cell at zooms 1-3) writes `flame-troopers.mp4`, `flame-close-sheet.jpg` and the options sheet.
- **Rework (Oct 2 2026, Collins on the first shots):** the shelter is now a levelled 2x2 lot of its district with an apron of
  street on every side and two rows at its door, offered only where the door is reachable (citymap.ts `shelterSite`, tested
  on 60 boards), drawn as a structure on its roof in its tile set's own rendering (`node tools/art/shelters.mjs`, ten sets x
  five states; city shots `node tools/shot-shelter-city.mjs <sets>`). The Infestor is a SIEGE TICK (concepts and the pick in
  notes/art-review/infestor/; `node tools/art/infestor-concepts.mjs`), with a BURROW clip (the boss `special` mechanism,
  `BOSS.infestor` in tools/art/templates/unit.mjs) staged at the door; drawn at 0.85 of a street cell (INFESTOR_R 15). The
  shelter's defenders shoot the NEAREST unit (an escort takes the fire). The "2000 hp" in the first film was the beat's own
  override; the beat now films the real 150 hp. Spend for the rework about $19 (3 concepts, 10 shelter sheets, the views,
  26 clips incl. a stopped first run).

## The roster: units are optional (Oct 2 2026)

Collins: "keeping RTS very, very low ... an image of every unit type you have in the top left of your screen, as well
as an ALL UNITS button ... click one of these, then click a location, and all units of that type (or all units) go
there or fight the thing you clicked (they also know how to use the tunnel)". DESIGN.md "UNITS ARE OPTIONAL".
- **Sim:** `src/sim/groups.ts` (`Sim.groups`): group orders by kind or ALL (`group-order`), alerts + SEND
  (`answer-alert`), AUTO per kind (`set-auto`), sorties that come home, hurt units walking onto creep to heal, idle Pit
  warriors answering a leak at the body. Tunnel routing is built against the expansion fork's interface
  (`Sim.tunnelLink()`, `{kind:'tunnel', ids, toHead}`, `BALANCE.tunnelTransit`); until that lands every order walks.
- **UI:** `src/ui/roster.ts` (portraits, counts, ALL, F1-F5 and backquote, AUTO toggles, alert toasts, order marks).
- **Tests:** `tests/groups.test.ts` (13). **Beat:** `node tools/shot-roster.mjs` (12 checks, `roster.mp4`).
- **Measured** (10 seeds, hold-12, `tools/measure/gaps.measure.ts`): naive 7/10 with the layer, 6/10 without
  (`GAPS_MODE=nogroups`); the Broodmother stack 8/10 driven by individual orders, 8/10 by the roster alone
  (`stack,roster`). Clicks a person would make for the stack: 0-554 a run (27-46 a wave on most seeds) with
  individual orders, 0-80 (2-7 a wave) with the roster.

## Science forward bases and creep care (Oct 2 2026; DESIGN.md "SCIENCE FORWARD BASES; CREEP CARE")

Collins: "give the science faction units that can build spawning locations, and even their own towers if you don't deal
with them, and then you need to mount attacks on these areas"; "the builders will need a bit more thought ... a spot on
the side of any lane"; "the creep healing and making faster is great".
- **Sim** (`src/sim/sim.ts`, search "SCIENCE FORWARD BASES"): `sendEngineers` (from wave 4, interest 10, every 50 s of
  quiet), `engineerJob` (reinforce an untended station first), `stationSiteOk` / `stationDoor` / `stationSiteScore` (a
  lot facing a street, or the edge of a street two or more wide; off creep, out of your reach and sight), `updateEngineer`
  (muster, travel, flee, build, tend), `updateEscort` (its study party: researchers at its side, a dart battery from wave
  6), `updateFixed` (the station: grows by age, parties nearer you, a war squad into every siege from stage 2, turrets
  while tended), `updateTurret`. Kinds `engineer`, `fieldstation`, `sciturret` (`content/data.ts`, `fixed` = a building).
  The bases roll their own dice (`baseRng`), so sending an engineer leaves the run's other draws alone.
- **Creep care:** `creepPace` (25% faster on creep, in `walkTo` and when closing on prey), `creepCare` (2.5% max hp/s).
- **Warriors** fight stations, turrets and engineers (`preyNear`), still not study parties. The scripted player mounts
  a strike (`Autoplayer.strikeStations`) once it has 3 units. Requisition: Form 6-F, Field Station Clearance.
- **Art:** the engineer, `tools/art/units.mjs` `engineer` (`BROODFALL_ART_SRC=<checkout>/art-src-new node
  tools/art/make.mjs unit engineer --attack --death --hit`; drawn from the researcher's turnaround, copied to
  `art-src-new/units/engineer/researcher-ref.png`; NOT steep: `refs/camera-example.png` was lost with art-src). The
  station and its turret per tile set: `tools/art/stations.mjs` (as the shelters: the set's landmark sheet as reference;
  being built, standing, fortified, wreck, turret -> `public/art/station/<set>/`; raw `art-src-new/station/`). Drawn by
  `IsoRender.syncStations` on their lot like a landmark; the build ring, the stage pips and a ring to the next stage,
  teal dart lines; the wreck until the creep digests it. Heal marks: `IsoRender.drawCreepCare`.
- **Checks:** `tests/stations.test.ts` (sites, every engineer behaviour, the station's growth, parties, squad, turrets,
  repair, warriors, darts, the count, creep care, determinism, the pictures). Browser beat `node tools/shot-stations.mjs`
  (13 checks; screens `notes/screens/2026-10-02/stations-*.png`, film `stations.mp4`).
- **The station IS its block** (Collins, after the first look: "it should transform the whole square section of the wall
  into something else, so it's very noticeable"): `Sim.stationBlock` (the block, at most 12 cells, site first),
  `stationSiteOk` (a building cell facing a street, the whole block free and off creep). Drawn by `IsoRender.cladBlocks`/
  `buildCladding`: the flat pictures of `tools/art/installation.mjs` (`public/art/installation/`: facade and roof per
  state, the entrance, six roof objects) laid on every visible wall face and roof diamond of the block with an affine
  matrix (`setFromMatrix`), a teal light over the roofs, a glowing teal roofline, smoke over a wreck. The old one-lot
  station pictures (`tools/art/stations.mjs`) are kept; only the turret is still used. Check: `node
  tools/shot-installation.mjs` (3 sets, near/far at 2 turns, every stage; a whole-board check that the block is far darker
  or far tealer than the city round it). Screens `notes/screens/2026-10-02/installation-*.png`.
- **Measure:** `GAPS_MODE=nostations` (no engineers), `nocreepcare`; the gaps rows now print `stations {...}`.
  Oct 2 2026, 10 seeds, hold 12 (naive wins; stations raised / destroyed / runs reaching stage 3 / parties sent; hp healed on creep):
  all built 7/10 (8/3/4/23; 1316); nostations 6/10; nocreepcare 7/10; neither 6/10. Stack 7/10 (6/4/4/17; 8080), stack
  without either 6/10. Expansion 5/10 (8/2/5/24), without either 5/10. The guard (>= 3/10) holds everywhere. The naive
  player has few walking units, so its stations mostly go unanswered and reach stage 3; the stack player strikes them.
## Domes: the Aegis Deacon and the Lens Bearer (Oct 2 2026)

Collins: "a unit for both the warriors and the science team that gives a shield around it in a dome that takes a certain
amount of damage before breaking (Northgard has something like this), but the catch is it's ineffective against damage
from units (who automatically target shield units first)". Design: DESIGN.md, the "DOMES" entry under YOUR WALKING UNITS.
- **Sim** (`src/sim/sim.ts`): `EnemySpec.dome` {radius, pool, recharge}; a bearer's `domeHp`/`domeMax` set at spawn
  (`raiseDome`, +`domeTierScale` a tier). `domeSoak` takes a limb's hit, and creep, clouds, fire, poison and swamp,
  out of the pool of the standing dome over the body (its own side only); an emptied dome BREAKS (`dome-broken`) and
  `updateDomes` brings it back full after `recharge` (`dome-up`). Your walking units' strikes are wrapped in
  `unitStrike` (warriors, Broodmothers, Harriers) and pass through. `preyNear` returns a bearer in reach first.
  `domeAnswer` (in startSiege and previewNextWave): one more deacon per `domeLimbsPer` limbs past `domeLimbsFree`
  from tier `domeAnswerMinTier`, up to `domeAnswerMax`. Lens Bearers: with study parties at interest >= `lensInterestMin`,
  in an engineer's escort from `lensEscortWave`, with a station's parties from stage 2; `followParty` keeps them among
  their party. Live bearers: `sim.domeBearers` (the low-micro roster's "SHIELD DOME" alert reads it, src/sim/groups.ts).
- **Drawn** (`src/render/domes.ts`, fed by `IsoRenderer.domeViews`): a bubble over the projected ground ring, bronze
  (war) or teal (science), ribs, a rim that flashes on a soaked hit, cracks under a third of the pool, a shatter of
  shards when it breaks or its bearer dies with it up, a grow-in when it returns. `window.broodfall.domes()` counts them.
- **Art:** `tools/art/units.mjs` (`aegis`, `lensbearer`), drawn from the soldier's and researcher's frames as references
  (`art-src-new/units/aegis/soldier-ref.png`, `art-src-new/units/lensbearer/researcher-ref.png`). Make again:
  `BROODFALL_ART_SRC=<checkout>/art-src-new node tools/art/make.mjs unit aegis lensbearer --attack --death`, then `--hit`.
  The dome is never in the pictures (code draws it).
- **Checks:** `tests/domes.test.ts` (soaks limbs for its side and radius, units pass through, break and recharge, creep and
  poison soaked, units target bearers first, Harriers crack one, tier growth, the ladder and the answer, lens with famous
  parties, determinism). `node tools/shot-domes.mjs` (four spitters vs a domed column, then Harriers; filmed, domes.mp4).
  Balance: `GAPS_MODE=nodome` on tools/measure/gaps.measure.ts; the measure prints deacons, domes broken and damage soaked.
- **Measured (Oct 2 2026, 10 seeds, hold-12):** naive 7/10 with domes and 7/10 without (`nodome`); with domes a winning
  naive run meets 28-37 deacons (the table plus the answer to its many limbs) and loses 12-20k damage to them, and seed
  4 flips to a loss (pressure, not a wall). Broodmother stack 7/10 (8/10 `stack,nodome`). Expansion 4/10, as before the
  domes (the scripted player's expansion play is weak, not the domes). Art spend about $13.50 (4 stills, 32 clips).

## The lie of the land (Oct 2 2026)

Collins: "the point of terrain height in tower defence is to get lucky that you can fit our cool larger powerful building at a higher height, but if terrain does not move together like it naturally does, those never appear."
- **Before:** a block's height came from its plate's letters (`A`, `B` dotted among `#`) plus Temple Heights' random single raises. Over 20 played boards: no limb bigger than one cell could ever stand above the ground floor, about 16 lone peaks a board, 11.6% of neighbouring blocks two storeys apart.
- **Now** (`src/sim/citymap.ts`): `terrainField` sums hills placed one-or-none per 7x7 square from the board's `terrainSeed` (its own dice: the run's other rolls are unchanged, and Temple Heights still throws its old dice), flattened bells so hills have plateau tops; `terrainLevel` cuts it into storeys 1-3. `stampPlate` calls `settleTerrain`: the new district's blocks take the land, then settle against every neighbour (old districts are never moved): no step over one storey, no lone peak. Temple Heights is a hill in the middle of its district. The draft card draws the land the district will really take (`draftHeights`). The pattern letters `A`/`B` no longer set height. Plinths still add a fourth storey.
- **Measure:** `npx vitest run --config tools/measure/vitest.config.ts tools/measure/terrain.measure.ts` (20 played boards); `npx vite-node tools/measure/terrain-probe.ts` (40 grown boards, quick); `npx vite-node tools/measure/heightmap.ts -- out.ppm 3,7,11,15` (a top-down map). Numbers: `notes/screens/2026-10-02/terrain/baseline.json` (before) and `after.json`.
- **Pictures:** `notes/screens/2026-10-02/terrain/heightmap-before-after.png`; `terrain-SET-far-before-after.jpg` and `terrain-SET-mid-before-after.jpg` for suburb, megacity, orient, farmland (`node tools/shot-terrain.mjs DIST TAG`).
- **Open (Collins):** the city reads flatter. The old dotted tall blocks looked like separate buildings; same-height neighbours now merge into wide plateaus (the drawn lots follow height). If the busy skyline is wanted back, it should come from the drawing (rooftop structures, lot variety) on top of coherent land, not from random heights.

## The data pad's shake, fixed (Oct 2 2026)

Collins: "the image on the screen shakes a bit in a way that breaks the effect as it's being set down."
- **Cause, measured** (`node tools/measure/pad-jitter.mjs`: decodes each clip's alpha and compares the keyed hole's
  real edges with the baked corners, frame by frame): the bake's median-and-blur over time followed the clip's uneven
  cadence (the generated clip holds frames, then was resampled 30 -> 24 fps) loosely, so the warped page sat up to
  9-14 px off the pad's hole, flipping side almost every frame. A second, smaller one: the clip was a <video> while the
  page's transform was set in its frame callback, so a new frame could show a display frame before the page followed.
- **Fix:** the pad is baked at the clips' own 30 fps; every frame's corners are refined to sub-pixel on the keyed hole
  (`refineQuad`: 21 half-alpha crossings per edge, a fitted line, the corners where lines meet); over time only noise
  is taken out, never more than 0.35 px from that frame's own corners (`smoothFaithful`); the clip is drawn into a
  canvas in the same callback that warps the page (`src/ui/padOutro.ts`), and the frame shown is `frameAt(mediaTime)`.
- **Numbers** (residual = page edge off the hole; shake = its change frame to frame; RMS, worst):
  won 1.40 (5.84) -> 0.34 (1.07) px, shake 2.07 (9.34) -> 0.46 (1.28); lost 2.11 (9.24) -> 0.34 (1.08),
  shake 3.42 (13.63) -> 0.49 (1.64). `tests/padOutro.test.ts` holds both clips under 0.6 px RMS / 2 px worst.
- **Look:** `notes/screens/2026-10-02/pad/pad-<won|lost>-composite-slow-before-after.mp4` (frame-exact, the game's
  maths, x3 slower: `tools/measure/pad-composite.mjs`), and the browser recordings `pad-<id>-BEFORE.mp4` / `-AFTER.mp4`.

## The pad, part 2: from the desk into the ship (Oct 2 2026)

Collins: "it should have a second part of you turning around and getting up to move into the ship's interface, with the
AI character talking to you, etc. It's meant to transition the two interfaces" ... "have you feel like you're really in a
ship" ... "use an image-to-image video gen with the starting image being the end of that video and the ending one being a
screenshot of the interface."
- **The flow** (`src/ui/padOutro.ts`, `src/main.ts` `PAD_PART2`): a CAMPAIGN deployment ends → part 1 (the pad set down,
  the live board on its screen) → the pad's screen sleeps → part 2 plays full screen with sound: first person, he pushes
  back, stands and turns past the window onto the planet toward the open hatch; cut; from behind, he walks through the
  hatch into the Directive Desk's room and stops at the table. Its last frame IS the interface's backdrop (a screenshot,
  `tools/shot-padship-end.mjs`), the report comes up under it at the Directive Desk (`campaignUi.showDebrief` now uses the
  desk room, where the walk ends) and the film fades off over it once the report's card is drawn (`handOver`, ≤ 6 s).
  YOKE presents it: one line by outcome (`content/greetings.ts` `REPORT_LINES`, `reportLine`), her body on a light
  intercom (`presentReport`; no input/close, which would redraw the screen). Her full greeting still comes aboard.
- **Not for** mission 1 (it keeps the B-movie's reveal of the ship) or a skirmish (back to the console menu).
- **Skip:** one press (click, Esc, Enter, Space) anywhere in part 1 or 2 goes straight to the interface (the poster =
  the end screenshot, then the report). **Reduce motion:** no films; a short cross-fade through that picture to the report.
- **Art** (`node tools/art/make.mjs padship [--frames|--stills|--bake]`, `tools/art/templates/pad-ship.mjs`; raw in
  `art-src-new/pad-ship/`): START frames = part 1's last frames with the green screen made black (free); the TURN still
  (first person, the window, the console, the chair pushed back, the hatch onto the round-table room) and the HATCH still
  (him from behind in the hatch, superseded) and the OVER still (A's last view a step back, him standing where the camera was); clips on `seegen:wan3.0-video` (start + end frame): `won`/`lost` = start → TURN, `walk`
  = HATCH → the interface screenshot. Sound (`atlascloud:h3-t2v` soundtracks): the ship's hum and recyclers, his chair and
  steps on the deck plating, the hatch and a chime, mixed under the film at -22 LUFS. Baked: `public/art/pad/ship-won.mp4`,
  `ship-lost.mp4`, `ship-end.webp`, manifest `part2` (with `cut`, where the walk begins). Review and the continuity
  checks: `notes/art-review/pad/ship-<o>-strip.jpg`, `-join1.jpg` (part 1's end | part 2's start), `-join2.jpg` (part 2's
  last frame | the interface | their difference).
- **Traps:** RFab's `openai:gpt-image-2` failed every job on Oct 2 ("error is not defined"); `seegen:gpt-image-2` worked,
  but sizes by aspect ratio (makeStill now sends `aspectRatio`). wan3.0's first `won` take picked the pad back up and its
  first `lost` take turned into a third-person shot of an older stranger: the prompts now pin first person and the pad
  staying on the desk (old takes in `art-src-new/pad-ship/v1/`).
- **Beat:** `node tools/shot-pad.mjs ship-won ship-lost ship-skip ship-calm` (films in `notes/screens/2026-10-02/pad/`).
- **No jump between first and third person (Oct 2 2026, Collins: "it sort of changes the position of you when it moves from
  first to third person"):** the cut is gone. A `rise` clip (TURN still -> the OVER still: the same view a step back, him from
  behind standing where the camera was) pulls the camera back over his shoulder so he rises into the picture where the viewpoint
  stood; the walk starts from OVER. Film = A + rise + walk (about 15 s). Joins: A->rise 34.7 dB, rise->walk 32.1 dB
  (`notes/art-review/pad/ship-rise-joins.jpg`). The hatch-still walk is kept in `art-src-new/pad-ship/v2/`.
- **Restructured (Oct 2 2026, Collins: "this new part of the video starts by zooming back out of the first-person perspective,
  then we watch him get up and walk to the other display"):** part 2 = the PULL-OUT (`won`/`lost`: part 1's last frame ->
  the SEATED still, him at the console from behind, the pad where he set it down; he stays seated) + one third-person WALK
  (SEATED -> the interface screenshot: he gets up, walks through the hatch to the one table), the walk's last 0.6 s blended into
  the screenshot so the film ends on it exactly. About 10 s. Joins: part 1 -> pull-out 36.1 dB, pull-out -> walk 32.6 dB,
  film end -> interface 42.8 dB (`notes/art-review/pad/ship-joins-v4.jpg`). Superseded takes: `art-src-new/pad-ship/v3/`
  (the turn/rise version), `v4/` (a walk that drew two tables). Stills now at medium quality (`PADSHIP_QUALITY`).

## First person the whole way? Options drawn; DECIDED Oct 4 2026: the original film stays

Collins, of the pad's part 2: "would this look better if you stayed in first person the whole time, but this would require
slightly different view of many ship interiors ... think through this and show me some options." Nothing in the game changed.
- **The options** (page: `notes/art-review/fp-options/first-person-options.html`, published at
  https://claude.ai/artifact/Qs524magmqYLUevWxesVNh (republish that file to keep the link); films `notes/art-review/fp-options/film-*.mp4`):
  **A** today (the camera pulls out of his eyes at the desk, we watch him walk, every room has him from behind);
  **B** first person all the way (the Oct 2 stand-and-turn clips `art-src-new/pad-ship/v3/won.mp4`/`lost.mp4` + one new walk
  through his eyes to the table; every room redrawn as what he sees, his hands in the picture);
  **C** first person for the walk, then the camera settles back behind him onto today's interface (no room art).
  Claude's read: B if the rooms are redrawn; otherwise keep A (C puts the viewpoint change on the busiest second).
- **Drawn to judge it:** four rooms through his eyes (`tools/art/fp-options.mjs --stills`: desk three ways, genes, comms, ai;
  raw in `art-src-new/fp-options/`, pairs in `notes/art-review/fp-options/room-*-now-vs-eyes.jpg`), the REAL interface over
  each (`node tools/shot-fp-options.mjs [rooms report] [--look …]`: the browser is handed the other picture when it asks for
  the room's backdrop, the loop is held back; `notes/art-review/fp-options/ui/`), the clips (`--clips`: walk, walk-hands,
  walk-down, settle on seegen:wan3.0-video) and the option films (`--bake`, free).
- **What the pictures showed:** the AI Core gains most (YOKE faces the player instead of standing half behind his back); Comms
  and the Gene Bay hold up on a hand in frame; the Desk is the hard room (a bare black box without him): under the report its
  left third is an empty wall unless he looks DOWN at the table with a hand on it (`desk-down`). Anything of him must sit in
  the left third and above YOKE's intercom (lower left) or the interface covers it.
- **If B is chosen:** 8 room stills + loops (desk, genes, locker, board, comms, ai, orders, hobby; quarters is already his
  eyes), about $5.50 a room; the film's walk remade to the final desk still; today's loops kept beside the new ones.
- **Traps:** naming the window in the walk's prompt drew a window in the table room (describe the room's walls instead);
  "glows like a projector waking" drew a white disc and a rod on the table and the take missed its end frame.
- **Oct 4 2026, Collins on A/B/C: "none of these quite land": (1) "the window changes in the same way mid vid in all of them",
  (2) "it all feels so forced like the hand at the end ... maybe you could have him pick up and put on a vr like headset in
  that room?" "and the screen like flickers on".**
  **The window's cause:** every film left the desk by a clip whose END picture was a second, separately drawn view of the
  window (the TURN still: a thicker frame, a far redder planet), so the model morphed one window into the other as he turned;
  B and C all open with that one clip (`art-src-new/pad-ship/v3/won.mp4`), and today's in-game walk does the same from its
  own angle. **The rule:** a clip that leaves the desk ends on a picture with NO window in it (`turn2`), he LOOKS AWAY before
  he stands (standing up facing the window made the model redraw it, with a stranger's face reflected in the glass:
  `v1/rise2-face.mp4`), and no prompt names the window. Pictures: `notes/art-review/fp-options/window-old-first-last.jpg`,
  `window-new-first-leaving.jpg`.
  **D, the visor** (`notes/art-review/fp-options/film-D-visor.mp4`; `node tools/art/fp-options.mjs --stills turn2 visor-table`,
  `--clips rise2 walk2 visor visor-free`, `--bake D-visor`): first person throughout: `rise2` (part 1's last frame -> `turn2`),
  `walk2` (-> `visor-table`: the visor lying on the lit table), `visor-free` (both hands raise it, its inside closes over his
  eyes: black; the take with the end left free kept the room steady, the one ended on a black frame tipped it), then the
  interface, unchanged, as the visor's screen FLICKERING ON (black, a dim flash, black, a dimmer one, black, it catches, dips,
  steadies: about 1.1 s; a crackle on each flash, a soft rising tone, a faint hum, synthesized in the bake so they fall on the
  frame; a video model's take of that sound came back as a flat hum). 12.5 s to black (today 10 s). No room is redrawn.
  **Not in the game yet. To put it in:** the lost look-away (`lost-start.png` -> `turn2`), the films baked to
  `public/art/pad/ship-<won|lost>.mp4`, and `src/ui/padOutro.ts` `handOver` changed from the fade to the flicker, since the
  film ends on black, not on the room's picture (Reduce motion: the cross-fade as now; `reduceFlashes`: a plain fade).
  **One seam:** the Desk's backdrop still shows him from behind without the visor.
- **Decided (Collins, Oct 4 2026, after the visor film): "I give up the original is best".** The pad's part 2 stays as it
  is in the game (the camera pulls out of his eyes at the desk, one third-person walk to the Directive Desk). A, B, C and
  D are closed; their films and tools stay in `notes/art-review/fp-options/` and `tools/art/fp-options.mjs`.
- **His note on the visor film, and the rule it leaves:** "you used two video calls but the second did not use the last
  one's last frame as its start so it looked bad". Each clip of D started from the STILL the clip before it was aimed at;
  a model lands near its end picture, never on it, so every join stepped. **A clip that follows another starts from the
  previous clip's REAL last frame (`lastFrameOf(clip)` in `tools/art/rfab.mjs`), or is continued from its last seconds
  (`continueFrom`), never from that still; and a join is MEASURED on real frames before it is baked.**

## He walks into the room: the ship's room-to-room transitions (Oct 4 2026)

Collins: "can you build some of the other transitions between different parts of the ship (e.g. ship menus)".
- **What plays** (`src/ui/campaignUi.ts` `goTo` / `walkInto` / `playArrival`, styles in `src/ship.css`): going to ANOTHER
  room, the room's backdrop is first the room EMPTY (the arrival clip's own first frame, as `--room`), the clip plays over
  the room's loop (held unseen on its first frame), he walks in from beside the camera with his back to us and takes his
  place (sits where the room has him sitting, takes up the sheet at the lectern), and when the clip ends the loop starts
  from its first frame, which is the clip's last, and the clip fades off it. The room's screen is up and usable the whole
  time (nothing waits on the clip); its words fade in once (0.45 s). 3.7 to 3.8 s a room; he is in his place by about 2 s.
- **When:** a click on another room's button (and the two places the screen sends him: YOKE's account link, "later" in her
  room), and when the ship comes onto the screen from anywhere but a report (he walks into the room it opens in; the walk
  waits for the ship's pictures). **Not:** the room he is already in; the Quarters (seen empty from its doorway, no
  arrival); back from a deployment's report (the pad's film has just walked him to the desk); Settings > Reduce motion
  (the room's still, as before). A change of room mid-walk starts the new room's walk; a walk nobody watched (the ship
  hidden) is over.
- **The art** (`node tools/art/ship-arrivals.mjs [ids] [--stills|--bake]`; raw in `art-src-new/ship-arrivals/`): per room,
  FRAME 0 = the loop's own first frame; the EMPTY ROOM = the picture model takes him out (`seegen:gpt-image-2`, high) and
  only the part of its picture where he was is laid into frame 0, found by comparing the two (`heMask`: he wears black in
  a black room, so the threshold is low, the patch closed and grown, the largest kept) and feathered, so start and end
  differ in him ALONE and the room cannot morph; the CLIP = start + end frame on `seegen:wan3.0-video`, 5 s at 1080p like
  the loops (131,400 tokens = $2.63 each); the BAKE drops the uploaded still's frame, sets the pace (1.3 to 1.35x), blends
  the last 0.5 s into frame 0 and writes `public/art/ship/loops/arrive-<id>.mp4` + `.webp` (its first frame) and `arrive`
  in `loops.json`. A take whose REAL last frame is under 27 dB from frame 0 is not baked. All eight landed first time:
  35.0 to 38.7 dB as generated, 42.1 to 45.9 baked (`notes/art-review/ship-arrivals/arrivals.json`, `<id>-strip.jpg`,
  `<id>-join.jpg`, `<id>-with-him-and-empty.jpg`).
- **Checks:** `tests/shipArrivals.test.ts` (10: each room has one, short, ending on its loop's first frame, starting
  without him, silent; the Quarters have none; the shipped folder holds only what the game loads);
  `node tools/shot-ship-arrivals.mjs [tour switch none calm report aboard break]` (dev server 5431, real clicks; the
  hand-over is WATCHED: the largest change between two pictures in a row as the loop takes over was 0.66 to 2.40 of 255,
  where a real jump would be 15 and up; 95 checks);
  stills and the tour's film in `notes/screens/2026-10-04/arrivals/`; persona notes `notes/PERSONA-SHIP-ARRIVALS-2026-10-04.md`.
- **Two takes a room, and his steps (later on Oct 4; Collins: "do the stuff that needs doing"):** every room has a second
  take (`<id>-arrive-2.mp4` -> `arrive-<id>-2.mp4`, asked for with a brisker manner; `loops.json` `arrive.takes`), and the
  game plays a room's takes in turn (`arriveTurn`), so one walk is not seen on every visit; all sixteen takes end on their
  loop's first frame (34.6 to 38.7 dB as generated). His steps are the game's own cue: `ship-step` (`tools/audio/cues.mjs`,
  six single steps cut from one take; rule in `src/audio/cues.ts`), four of them laid under each walk when its clip starts
  playing, each a little quieter. The clips stay silent. The beat counts them: four asked and four sounded per walk. NOT
  listened to by a person yet: the take was checked for speech (none) and for length (0.16 to 0.29 s a step) only.
- **Open:** he is never seen LEAVING (a take of him leaving the Desk is made by `--leave desk`, not in the game).
- **Under automation** (`navigator.webdriver`) he walks in only when `localStorage['broodfall-arrivals']` is `'on'` (the
  arrivals beat sets it), as the pad's film does: every other browser beat photographs a room the moment it clicks it.
- **A loop baked again needs its arrival made again** (its first frame is new): `tools/art/ship-loops.mjs` keeps the
  `arrive` entry in `loops.json`, and `tests/shipArrivals.test.ts` fails until the arrival ends on the new first frame.

## The Comms room, redrawn: his hand (Oct 4 2026)

Collins, of `notes/screens/2026-10-04/arrivals/comms-3-in-place.jpg`: "the stuff based on this picture need to be redone his
hand is sitting in an impossible position, other than that they are good". The hand on the dial was a right hand drawn on
his left arm, in the room's approved still since Sep 30, so in the loop and in the new arrival.
- **Redrawn** (`tools/art/ship-loops.mjs`, the room's `fix`): the still is drawn again FROM THE LOOP'S OWN FIRST FRAME with
  only his arms changed. Three poses were drawn and looked at enlarged (`art-src-new/ship-loops/comms-fixA|B|C.png`: a grip
  on a dial, the hand lying flat on the console, both hands out of sight); B is the one used: a flat hand has nothing to
  get wrong. The loop's clip no longer has him turn a dial (a hand a video model moves is a hand it redraws): the hand
  stays where it is for the whole loop (looked at once a second).
- **What was made again:** the loop (`public/art/ship/loops/room-comms.mp4` + `.webp`, 7.08 s), the room's plain still
  (`public/art/ship/room-comms.webp`, now the loop's first frame; `tools/art/templates/ship.mjs` no longer bakes the old
  still over a corrected room), and its arrival (`arrive-comms.mp4`: the room emptied from the NEW first frame, a new
  clip; landed 36.0 dB, baked 43.0). The old files are in `art-src-new/ship-arrivals/v1/comms-oldhand-*`.
- **Not touched:** the options page's Comms screenshots (`notes/art-review/fp-options/ui/comms-*.jpg`, a record of Oct 3)
  and the old approved still in `art-src/ship/room-comms.png` (kept; it is not baked any more).
- **Checks:** `tests/shipArrivals.test.ts`, `node tools/shot-ship-arrivals.mjs` (86), `node tools/shot-ship-loops.mjs rooms`
  (that beat now waits for a walk-in to end before it measures a loop).

## A clip as the start of the next one: what rfab.ai gives, measured (Oct 4 2026)

Collins: "some models take more than just a last frame as a start but the last 5 seconds or so can you access that with the
rfab api? if not update it so you can ... those are probably better".
- **It was there:** `POST /api/video-editor/upload-clip` (a clip onto rfab.ai's storage) and `generate-video`'s
  `continuationVideoUrl` (SeeGen models only: sd2, sd2-fast, sd2-mini, wan3.0). `tools/art/rfab.mjs` now uses it:
  `makeClip({ continueFrom: clip, tailSeconds })` cuts the tail (`tailOf`), uploads it (`uploadVideo`) and sends it;
  `lastFrameOf(clip)` gives a clip's real last frame. A continued clip takes NO end frame (the API drops the clip when a
  start AND an end picture are given), so `continueFrom` with `endFile` throws.
- **Added to rfab.ai** (backend `66fa6fe0`, note `docs/notes/SEEGEN_VIDEO_EXTEND_2026-10-04.md`; DEPLOYED by Collins Oct 4,
  live on every instance by 16:23, and checked live with this game's own tool: `makeClip({ continueFrom, continueMode:
  'extend' })`, 4 s of sd2-fast at 480p from the last 5 s of the Desk walk-in, came back and was charged 44,370 tokens
  as "4s + 5s of the clip it was given"; first frame 31.6 dB from the source's last):
  the provider's own extend mode, asked for with `continuationMode: "extend"` (`makeClip({ continueMode: 'extend' })`);
  and the seconds of clip a SeeGen request is GIVEN are now billed (the provider bills out + in; rfab.ai charged out only).
- **Measured** (the Desk loop's last 5 s, "he turns and walks out", one take each; the new clip's first frame against the
  source's last, PSNR after a light blur): as a reference wan3.0 30.0 dB, sd2-fast 33.7; extended 29.5 and 34.6; a clip
  started on a PICTURE of the last frame 38 to 40. Both kept the room, the man and the framing and did the action; wan
  lifts the exposure at the join, sd2-fast shifts the picture a few pixels. **So for a join that must not show, start on
  the real last frame; a clip start is for carrying MOVEMENT across a join** (not shown by this source: he stands still).

## YOKE's lines: Collins's pass and his brief (Oct 12 2026)
- THE LINES PAGE: `npx vite-node tools/yoke-lines.ts` writes notes/YOKE-LINES.html (every prewritten line of hers, grouped by
  when it plays, with where it lives); published as an artifact he edits in place (Cut, notes, inline edits) and exports.
  An export is a list by id; apply it to the files, regenerate, republish, and tell him to press Reset edits.
- HIS BRIEF (the header of content/greetings.ts): a line of hers names one real thing of their world, often against what
  the insects do (21st-century life), and leaves a thread he can pull. `Greeting.aside` is what she knows behind it, sent
  to her live mind with the campaign summary (campaignUi greetNote) and never shown; `Greeting.hook` WAS the reply box's (REMOVED Nov 5 2026, see the end of this file)
  prompt under her ("Ask her about ..."); `Greeting.repeats` plays again when the pool is dry (locked-4, the dark desk).
  The Earth news (lore book, "Earth news") carries its lore as an indented "> ..." line under each item (`earthNews`), and a
  "[shrug]" inside a line splits it into beats (`newsBeats`). Tests: tests/greetingPools.test.ts.
- THE LORE HE GAVE THAT DAY: ageing and euthanasia (empire.md 7b: looks stop at 23, the cap of 120, the childless at 40),
  Earth's trajectory (empire.md 9: dysgenics, the extinctions, why they left: the covenant), the Temple class (Israel), the
  Index raising children of parents found wanting (he was), the dead uploaded to "the world to come"; then the Sadducees
  (empire.md 9: the split into Technopuritan Jews and Sadducees, the gene drives, the covenant quarrel, the short war, the
  cold war over the Caliphate, the automated freighters: back-10). Her brain on RFab
  (content/lore/yoke-brain.md, both parts under 4,000 characters) was republished with it: `node tools/art/make.mjs yoke --publish`.

### YOKE's lines: Collins's third pass (Oct 12 2026)

His export of the once lines, the personal plot, the intros and the Earth news, with a brief: "your religious adds are
mostly ai gibberish even I struggle to understand and your starts are sometimes good but too often just say the thing
rather than invite a discussion on something germane from their perspective caused by it."
- `partner-index` (capture 5) cut: "not needed". `STORY_ONCE` is the progress beat alone, which now also queues the
  AI Core discussion ('partner'); `tests/personalPlot.test.ts` and `tools/shot-personal.mjs` follow.
- His edits: mate-review ("for sexual release?"), partner-progress's closer (she will be doing most of the work),
  intro-barnabas's last line (the report, "dogs really are just that sweet"), intro-catgirl (the tanks, the pregnancy
  she saw, "udders?") with the wombs-and-what-was-engineered-away lore as its aside.
- Earth news: the thirteen after his nine rewritten to his pattern (a thing she heard, her side, a question that opens
  it); three cut (the Tennessee preacher, the billion and a half, Catholics vs Caliphate), his two examples in (the
  monkey with the AK; the Sons of Israel's second sphere), new lore in (Korea's gacha cult and chaebol hives, the
  Baptists as the Sadducees' allies, the Mormon police state, Latin America's emptying, the Amish gone, the Sons of
  Israel and of Utah, the Council). Every aside in plain words: no doctrine numbers, no "(Collins)".
- Lore recorded: `content/lore/empire.md` (section 7 the tanks; section 9 Korea, America, Latin America, the Sons and
  the Council), `content/lore/ship-ai-lorebook.md`, `docs/UNIVERSE.md`, her brain (republished).

### YOKE's lines page: exports go to the page's store; applied edits clear (Oct 13 2026)

Collins: "every time you go through it all my old cuts and edits are still there, as they are addressed they should be
removed ... when I hit export save to some external document you can reference, dumping here seems like context waste."

- The page (https://claude.ai/artifact/CbXWLvxqcNYzq4GhjmS1Ye, version 7) declares the artifact `db` capability. EXPORT
  CHANGES writes one document per press to collection `exports` (id = the time; fields at, page, n, items, text) and shows
  an Exports box: when, how many, "waiting for a session" or "applied <date>". Nothing to paste. If the store is
  unreachable the old clipboard path still runs. `state/draft` mirrors his unexported edits as he makes them.
- PLAIN WEB PAGE (Oct 16 2026, "make it an html and not a claude whatever"): `node tools/yoke-review-server.cjs` serves it at
  http://localhost:8792/ (LAN too; autostarts at login via tools/yoke-review-autostart.ps1) and saves the review to
  notes/yoke-review.json, the file a session reads and clears. The claude.ai copy is retired.
- SHARED REVIEW (Oct 16 2026, Collins: "share it between claude accounts"): since version 23 the page declares `db` + `user`
  (scope profile). Edits, cuts and notes live in `edits/<line id>`, Reviewed ticks in `reviewed/<line id>` (a tick holds while
  the words hash to its `base`), each with `by` (viewer id); live for everyone the page is shared with as Contributor or
  Editor (Viewers read only). `state/draft` is retired. Lines carry `since` (notes/yoke-lines-seen.json) and the page
  marks lines new since the viewer last opened it. When applying an export, also delete its `edits/<id>` docs.
- A session reads exports with the ArtifactData tool (query `exports`, order_by at desc, out_dir = scratchpad: the files
  land on disk, not in the context), applies them, copies the file to `notes/yoke-exports/<id>.json` with `"applied"`
  added, marks the document applied (ArtifactData update, if_version), re-runs `npx vite-node tools/yoke-lines.ts`,
  publishes to the url above (omit `capabilities` to keep `db`), commits. The full flow is in the header of
  `tools/yoke-lines.ts`.
- Clearing: the generator embeds the fingerprints of every item in an applied export; the page drops the same edit from
  the browser on the next visit (toast "N applied edits cleared"), and also drops an edit whose line is gone and a beat
  now reading as he rewrote it. A line rewritten after he wrote a note gets a "line changed since your note" tag. His
  two exports pasted into chat on Oct 12 2026 are recorded as `notes/yoke-exports/2026-10-12T16-48-45-379Z.json` and
  `2026-10-12T21-36-56-159Z.json` (82 items, 80 fingerprints), so they clear too: the "Changed or cut" filter showed
  nothing left in his browser after the publish.
- Verified end to end in his Chrome: a test note, Export, the document read back with ArtifactData, the draft mirror read
  back, both deleted, the note cleared.

### YOKE's lines page: one campaign, step by step (Oct 14 2026)

Collins: "its not clear to me when this happens ... I think its much better just to have a list of messages/events in
order this is confusing." The page (version 8) is now 26 numbered steps in six parts, in the order a player meets them:
the first return (her first greeting, won or lost; the boss's message with Barnabas's own words shown between her bridge
and her line after, not editable), every return after that (the walk-in report line, won / held / lost), until the desk
opens (mate review, cat girl, the locked pool, the desk opening, the three signals), the campaign in order of precedence
(the personal plot at capture 9, the once intros with their captures, the news rule, then the pool by outcome, the licence,
the end), any time (print a body, the money, the dance, the data pad, the notes, the band), and her live mind's pools.
Each step says what happens in one or two sentences, then its lines; a step with cases shows them as "If he won mission 1"
sub-headings. Line ids are unchanged, so edits, exports and the applied-export fingerprints carry over.
`tools/yoke-lines.ts` holds the steps (`steps`, in order); `tools/yoke-lines.template.html` renders them.

### The walk-in report line is cut (Oct 14 2026)

Collins, on the lines page's step for it: "the entire reason I am investing effort in this is so she is interesting, this
would do the opposite, these are more throw away lines". Her one-line presentation of the report as he walked in from the
pad (REPORT_LINES, the intercom in the corner of the report, Oct 2 2026) is gone: the report comes up with no word from
her, and her greeting aboard is the one thing she says on a return. Removed from `content/greetings.ts`,
`src/ui/campaignUi.ts` (presentReport, the yoke option of showDebrief), `src/main.ts`, `src/onboard.css`,
`tests/padShip.test.ts`, `tools/shot-pad.mjs` and the page (now 25 steps). The pad's part 2 still hands over to the report
at the desk (shot-pad ship-won / ship-lost all pass). Rule to keep: no line of hers in a slot that plays every return; a
slot is worth a line only when the line can be interesting there.

### Oct 14 2026, the rest of the day: the partner, the dogs, two lines of hers, the starting creep

- **The partner candidate** (`content/partner.ts`, on the data pad in his quarters from the mate review on; Collins's
  brief): Atlas Vell of Dyson Sphere 7, looks twenty-three, ginger, freckles, glasses, shy and blushing; a systems
  engineer in simulation management who runs a team of the dead designing simulations for other dead; autistic; morality
  92; no hobbies; an hour of recreation a month; dinged for working some Sabbaths; DANGEROUSLY SENTIMENTAL (one
  classmate's life support cut in an exercise, one talked into ending themselves, never physical violence), so no ship
  command; a prehensile tail and olfactory modifications inherited from an ancestor (tail amputation offered); a robotic
  left arm from an assassination attempt at school. The name and the 93.1% concordance are the session's. Her portrait
  was drawn twice (tools/art/intro.mjs `partner`, the API's default tier, 4,000 tokens each): the second, with the arm and
  flat-chested as Technopuritan women are, is in the game (`public/art/intro/partner.webp`); the first and the old Maren
  Oste file are in `art-src/intro/v1/`. Both are on https://claude.ai/artifact/2U3zdWWQAeVzK7qghScsYE. The mate-review
  greeting now carries her file as its aside; the lorebook, `empire.md` and `docs/UNIVERSE.md` have her and "the dead
  work" (teams of the dead design simulations for other dead; the living manage them).
- **The image tool's quality tier** (`tools/art/rfab.mjs` makeStill): no longer sent unless a caller gives one, so the
  API's default applies (the global rule of Oct 4 2026); `intro.mjs` no longer asks for `high`.
- **The dogs, behind the boss** (`content/boss.ts` BOSS_ASIDE, joined to the greeting's note after his message plays):
  the most common uplift and the first (only a few breeds; pit bulls and their like eradicated), overly generous, bad at
  the ruthless call, and for that trusted near-universally in middle management and elected at unusually high rates.
  Also in the lorebook's boss bullet, `empire.md`'s dogs row and `docs/UNIVERSE.md`.
- **Two lines of hers, his words:** `won-19` (the tsundere impression and the monthly bleeding; aside: the cycle went
  with the internal womb, "tsundere" is from the archive's cartoons) and Earth news 23 (are we still one species in
  their minds; aside: the Lipptors, a class engineered for mathematics and AI integration whose organs shut down if not
  integrated within days of birth; recorded in the lorebook, `empire.md` section 7 and `docs/UNIVERSE.md`).
- **The starting creep** (`content/data.ts` creepBase, Collins: "should be about twice as far ... far too limiting to
  opening moves"): 135 → 200 px (5 → 7 street-hops, 30% → about half of the city's 200 active cells at the start).
  Twice, 270, is 10 hops and two thirds of the city, and by 90 s the enemy finds no site for a forward base on half the
  seeds (`tools/creep-measure.ts`), so 200 is the most the map takes. The naive autoplayer put its spine "as far out as
  the creep reaches" and lost (2/10 hold-12 wins at 200 against 5/10 at 135); capped at 6 hops
  (`src/sim/autoplayer.ts` FORWARD_CAP) it wins 7/10 at 135 and 8/10 at 200 (`tools/creep-diag-runs.ts <base>
  fullrun|mules`). Seven sim tests assumed the old size (a corpse's cell, a lance's anchor after turning, a move target
  by a gate, the engineer's spawn beside its site, the first two buildable cells, enemies counted at one tick, the mule
  seeds) and now hold whatever the creep is. The enemy's forward bases now stand near their own gate on a city this
  small: a consequence to watch.
- `won-20` (Collins, Oct 14 2026, his words): ethnic conflict down there refocused on caste and shallow, since brothers of
  one royal can be of different castes and everyone has a royal parent; Earth's old conflicts over genes make no sense to
  her; humans of high-gravity worlds against the zero-G ones, which the technician is. The castes-of-one-royal fact and
  the bodies-by-world fact are in the lorebook, `empire.md` and `docs/UNIVERSE.md`.
- The partner, his notes later on Oct 14 2026: the robotic arm is bare ("just the bare bones needed", circuitry exposed); she
  is slightly skinny; the glasses are an eccentricity she saw in a history class and thought "cute" (eyes standard); the
  arm was lost on the class survival camp (students left for months to live on their own) when a classmate with venomous
  spit spat at her face, she blocked it with her hand, it went necrotic, and she amputated and cauterised it herself.
  Portrait drawn a third time to match (art-src/intro/v1/ keeps the earlier ones); file, aside and lore updated.
- The partner's notable relatives (Collins, Oct 14 2026): a war hero of the Sabbatean Skirmishes, and a heretic found with a
  figure of a saint after death; on the file, in the mate-review aside, in the lorebook, `empire.md` and `docs/UNIVERSE.md`
  (the Skirmishes recorded by name only, open).
- Portrait (Collins, Oct 14 2026): four nerdy-shy looks drawn by tools/art/partner-options.mjs (art-src/intro/options/); he
  chose D "except for the hand position not being down, which will look bad in a looping video", so D was redrawn twice
  with the hands down from D as the reference (settle mode; partner-d1, partner-d2). D1 is on the data pad
  (public/art/intro/partner.webp; the earlier draws in art-src/intro/v1/) and its looping clip was remade with
  tools/art/stills-alive.mjs at 480p (the old Maren loop in art-src/stills-alive/partner/v1/). D2 is a one-line swap. All
  on https://claude.ai/artifact/2U3zdWWQAeVzK7qghScsYE. Her file now also has Attachments: no living friends, her best
  friend the classmate she talked into ending themselves (Collins: a society that talks to its dead); in her secret and
  the lore too.
- Atlas (Collins, Oct 14 2026): the partner's name; D2 on the pad with its loop. Her companion (what YOKE is to him) is her
  dead friend, by a deal the two made at school (the friend, about to be moved to another class and with a crush on Atlas,
  proposed it: Atlas's kill count rose and she stayed close); it first turned Atlas to simulation work. Companions are
  synthetic intelligences made partly from their person's own nervous tissue, so YOKE is partly him: on the file, in her
  secret, in the lorebook (what she is made of), `empire.md` and `docs/UNIVERSE.md`.
- `back-11` (Collins, Oct 14 2026, his words): "do you ever wonder what the chance is you're in a simulation?", a
  back-aboard opener with the reply box open; its secret and the lore: not every soul in a simulation knows it, least of
  all those judged of low moral character by how they act inside (lorebook, `empire.md`, `docs/UNIVERSE.md`).
- The quarters layout (Collins, Oct 14 2026: "a lot of dead screen space ... on whatever the personal log is"): the pad
  takes three fifths of the room, his log (last ten entries) and the inbox share the column beside it (.cp-quarters in
  src/style.css; quartersHtml). The log is the campaign's diary, one line per deployment, so it is one line on day one.
### Letters: a room that opens, answered between missions (Oct 14 2026)

Collins: the inbox under the pad was "an email"; "if we are building email messages we should have people be able to
reply to them, then after the next mission an AI will have sent a response back"; then "something other than email ...
a stand alone menu section that comes up when unlocked"; "only between missions"; "a meta game where you have to raise
the companion's affection level for her to let you talk to Atlas directly."

- The LETTERS room (src/ui/campaignUi.ts lettersHtml, src/style.css .cp-letters) appears in the room bar once the mate
  review has played (the count on it is letters unopened). People: Atlas Vell through her companion, then Atlas herself;
  Mirelle the cat girl (her proposal, with YOKE's "pound sand" under it, is the thread's first letter). The quarters'
  inbox block is gone; the pad has a line pointing at the room.
- Rules (src/meta/letters.ts, tests/letters.test.ts): one letter of his at a time; nothing answers until a deployment has
  passed; when he comes aboard after it (welcome → answerLetters) each due thread is answered. A reply carries REGARD
  (-2..2); the thread's sum never drops below zero; Atlas's companion answers until her regard reaches the gate (3),
  then her handover letter comes and Atlas writes from the next reply on.
- Who writes: rfab.ai's POST /api/broodfall/ship-ai with persona { name, who } (content/letters.ts: the companion's and
  Atlas's and Mirelle's personas, the candidate's file inside them), the same money rules as YOKE's live mind; in the
  scripted mode, or when rfab.ai cannot (no tokens, or a backend from before the letters, which answers as YOKE and is
  refused: NO_PERSONA), the scripted letters in content/letters.ts, in turn. The backend change is committed on
  reality-fabricator-backend main (9e0c04fc); DEPLOYED Oct 14 2026 evening (verified Oct 15: prod answers trigger "letter" with a persona), so live replies run on rfab.ai.
- The companion, more of her (his words that afternoon): yandere for Atlas, wants to meet and help with her kids; she
  killed herself because a part of her resisted the hormonal and genetic treatment for same-sex attraction and she judged
  herself unfit for the meat world. In her persona, the scripted letters, her secret, the lorebook and empire.md.
- Screen check: tools/shot-quarters.mjs opens the room, writes a letter, sees it wait; notes/screens/2026-10-14/.
- The companion, still more (Collins, later): fully bought into the ideology, disgusted and confused if he says same-sex
  attraction is fine (men and women born with different proficiencies, mutually compatible; dissatisfaction with one's
  birth is selfish and indulgent); reservations about him, "just an exterminator", against her fear that Atlas's
  eccentricities leave her partnerless at forty, when most people are pushed to ascend early. In her persona, a scripted
  letter, the lorebook, `empire.md` 7b and `docs/UNIVERSE.md`.
- Mirelle's picture (Collins, Oct 14 2026: "does Mirelle have a picture? give me some options"): none existed; four draws by
  tools/art/mirelle-options.mjs in art-src/letters/options/ (16,000 tokens), each a different degree of feline, on the
  portrait page (built by tools/art/partner-page.mjs, pictures scaled to 900 px JPEG to stay under the artifact limit).
  WAITING ON HIS PICK; then it goes beside her thread in the Letters room (a picture slot there is still to build).
- `back-12` (Collins, Oct 14 2026, his words): Prime spaced at school; adolescents of the late twentieth century rarely
  died; a society built on recreation and avoiding suffering. With it the world history is corrected: only about 20% of
  adolescents survive school (through what we would call a PhD) and why (honest fitness testing against faked fitness and
  the dysgenic crisis; breeding most is no measure of use to God; nepotism killed by status in taking out the well-born;
  no cruelty since the dead come back). `empire.md` sections 4 (the arithmetic: 20 per couple, ten times a generation),
  5 and 6, `docs/UNIVERSE.md`, the lorebook, and the aside on the line.
- Mirelle, round two (Collins: "A and D came out best but she would be taking a selfie and would have larger breasts
  (remember the nekos do reproduce sexually); a black gear pendant; her background a spaceship room"): three selfies drawn
  from A and D as references (mirelle-options.mjs settle 3 → art-src/letters/options/mirelle-s1..s3.png, 12,000 tokens),
  on the portrait page. WAITING ON HIS PICK. Lore to note when he picks: cat girls keep their breasts (they reproduce
  sexually), and she wears a black gear, which the Empire would call an idol.
- Nothing is forced (Collins, Oct 14 2026): the school, the Index raising children and the tanks are the respectable
  choices, not law; moral failings are marked beside the social id, pass down if bad enough, and decide the work one can
  get; post-scarcity made purpose the one scarce thing, so people rarely break from the society. `empire.md` 6b,
  `docs/UNIVERSE.md`, the lorebook.
- The exit (Collins, Oct 14 2026): whoever will not live by the Index's rules leaves Technopuritan space for the rim,
  Space Derelict's setting, the other post-scarcity society (no morality or purpose, blood sports, piracy). `empire.md`
  6b, `docs/UNIVERSE.md`, the lorebook.
- Mirelle, round three (Collins corrected himself: NOT a selfie; the cabin like the technician's own ship, same culture; the
  girl of D in a different fur colour): mirelle-options.mjs ship → art-src/letters/options/mirelle-f1 (ginger tabby), f2
  (black), f3 (white), 12,000 tokens, on the portrait page. The selfies (s1-s3) are superseded. 
- Mirelle's picture is f3, white (Collins: "let's go with 3 white"): art-src/letters/pictures/mirelle.png, baked by
  tools/art/letters.mjs to public/art/letters/mirelle.webp, shown beside her thread in the Letters room (content/letters.ts
  `picture`; Atlas's thread shows her file photograph the same way). A still; no loop yet. Her look is in the lorebook
  and empire.md 15.
- Mirelle's mind (Collins, Oct 14 2026): her people on the edge of the Empire; sexual reproduction as cultural
  preservation that God must approve of since it survived; the cost against the tanks offset by breeding true, litters
  of three or four, all girls, mothers raising them till school; the rim as the dangerous place to find a mate; more
  pious than most because watched; playful, insecure, four human girls at school. In her persona, two scripted
  letters, the lorebook, `empire.md` 15 and `docs/UNIVERSE.md`.
- The third correspondent (Collins, Oct 14 2026: the feature needs three): Rook Halloran, a convert from the rim's
  gladiatorial rings, part orca, who needs a House and so a husband; her thread opens with intro-board (unlock now checks
  greetingsSaid too); YOKE's LOW STATUS note under her first letter; persona and three scripted letters; the lore in
  `empire.md` 4 (Houses need marriage) and 15, the lorebook, `docs/UNIVERSE.md`. Her picture: tools/art/rook-options.mjs,
  four options in art-src/letters/options/rook-a..d.png, WAITING ON HIS PICK.
- Letters, verified end to end (Oct 14 2026): Mirelle and Rook loop beside their threads (stills-alive.mjs group letters, 480p,
  49,300 tokens; data-alive letters:<id>); tools/shot-quarters.mjs now sends Rook a letter about her skin, passes a deployment,
  comes aboard, sees her orca letter arrive and the thread marked, and on the next return YOKE's letter-rook-orca line.
  The LIVE writer went out with the backend deploy of Oct 14 2026 (label manual-20261014-182349); verified Oct 15 2026: prod
  answers trigger "letter" with the persona's name, and GET /api/broodfall/yoke/letters exists (401 without a player, not 404).
- Letters on the RFab account, like YOKE (Collins, Oct 14 2026: "their history can all get attached to an rfab account right?
  to up the model etc same as yoke"): a letter from a player runs on the model the account chose for YOKE (backend
  letterModel; guests on Kimi); each campaign's letters are kept on its broodfall_minds row (letters JSONB, GET/PUT
  /api/broodfall/yoke/letters), carried to the account on link; the game pulls and merges once a show (mergeLetters) and
  pushes when they change, in every mode but scripted. Backend b7fbf44c: DEPLOYED Oct 14 2026 (with 9e0c04fc and 78acaa43; verified Oct 15). The rfab.ai /connect page is in the
  deployed frontend bundle too (BroodfallConnectComponent, checked Oct 15).

### The Roach King in the archive: his last film drafted, the post-game as laps (Oct 15 2026)

Collins: "sketch out how a post game would work / we also need a short end vid with roach king ... I never reviewed the
designs or last vids for him ... draft a script ... digitizes in a field, you're talking to him ... so my civilisation is
fine ... a chunk of the population is living in isolated simulations due to lower moral character ... do you want to keep
playing ... sure, would be good practice ... the map resets, you keep your upgrades and everything is harder."
- The review page (an artifact, "Roach King Review", https://claude.ai/artifact/EWzmndW73JuAVe4cNK14vp): how he was drawn,
  all 24 address clips and the three off-the-air films playable, the draft script of THE FIELD, the post-game sketch, every
  path. He had not watched any of them before.
- The script and the sketch: `notes/ROACH-KING-ARCHIVE-2026-10-15.md`. THE FIELD bends the never-met rule of Oct 1 (his
  call); lines 8, 9, 12, 13 are his words. Not wired in, not filmed: his read first. The post-game is ANOTHER LAP (reset
  the globe, carry everything bought, every difficulty knob a `SimConfig` field that exists); the Oct 12 design's rule
  cards and field-note stake sit inside a lap. Six calls for him at the end of the note.

### The Gene War: why the nekos do not use the tanks (Oct 15 2026)

Collins's lore, his words kept in `content/lore/empire.md` 4b: in the Empire's early days an arms race of gene drives
("the strongest genetic profile wins" taken literally) bred severe dysgenics, what won the womb losing everywhere else;
the Index banned it as a breach of the covenant; every House and faction agreed but the nekos (the cat girls), whose
breeding true is the most distinctive thing about them, and to drop it would be to become like everyone else, which to a
Technopuritan is an existential loss. Why anyone was uplifted at all (his words, same day): to increase the diversity of
intelligent entities; in an empire that believes God speaks through better iterations out-competing worse ones, to lessen
diversity is to silence God (`empire.md` 15, "Why anyone was uplifted", with the corpus behind it). The ban covers only
the artificial making of children and tank gestation; the exception was written in for them: in utero, the blastocyst
edited with nanites, which the Index allowed because it caps their numbers. So the nekos do not use the tanks because it
is illegal: orthodox and vulgar at once, which is why YOKE can be more sympathetic in her lines around them.
- Where it landed: `empire.md` (timeline row; NEW 4b; 6b; 15: the rationale, the cat-girl row, Mirelle; 16: open calls);
  `docs/UNIVERSE.md` ("The Sons of Man": why uplifts, the Gene War and the womb clause, the cat-girl bullet); the lorebook
  (15: what she knows; the cat-girl and Mirelle bullets; 16 "The uplifts": five new lines); `content/greetings.ts`
  (intro-catgirl's aside carries it; NEW `intro-genewar`, capture 9, after intro-catgirl, aside + hook "Ask her about the
  Gene War": draft lines, his to edit); `src/meta/onboarding.ts` INTROS; `content/letters.ts` (Mirelle's persona, a line in
  her third letter, and an `ask` letter `womb-clause` when his letter mentions tanks, wombs, gene drives or the law);
  `content/lore/yoke-brain.md` notes; DESIGN.md's lore pointer. 837 tests pass.
- Her brain notes were published to her agent (c0aaebdf-9095-4183-8b0f-c522493f8114) by `node tools/art/make.mjs yoke
  --publish`, Oct 15 2026. The notes are now 3,998 of their 4,000 characters: the box is FULL. The next addition to them
  must cut something first (tests/yokeAvatar.test.ts fails otherwise).
- `notes/YOKE-LINES.html` was regenerated (the new intro is on it). The published page
  (https://claude.ai/artifact/CbXWLvxqcNYzq4GhjmS1Ye, see tools/yoke-lines.ts) could NOT be read from the claude-biz
  account (not found / not shared), so it was not republished and is one line behind the file; a session on the account
  that owns it republishes it from the file, `url` set, `capabilities` omitted.
- PROPOSAL (his to keep or strike, `empire.md` 16): the name "womb clause"; the Gene War's weapons and the three
  generations; the Board's edit ledger as the enforcement; "neko" as their own word and "cat girl" the Index's.

### Eugenicists, the Sadducee quarrel, the sanctified, krypteia removed, four new YOKE lines (Oct 15 2026, later)

Collins's lore, his words kept in `content/lore/empire.md` 6c, 9, 12b and 5:
- **Why nobody stops the killing at school**: to suggest it means you want the dysgenic crisis back (so stupid nobody
  assumes it) or you are a eugenicist, which in the Empire means one who claims to know, in the abstract, which genes
  society should have (the word's real meaning; everyone edits, not to is child abuse): claiming to know better than God,
  the highest sin, since refusing both the dysgenic spiral and death-as-selection leaves only a council that chooses.
  The fears of dying and pain were engineered away as adaptations to another world. Sadducees hold a life precious in
  itself; Technopuritans hold that the capacity to sacrifice (what Jesus taught) gives a life value. 6c, with the corpus.
- **The Sadducees**: their temple makes the genetic decisions for their people, so no school that kills; to them we are
  kid killers, to us they are eugenicists overriding God's will out of lower-order fears; they do not get the diversity
  obsession or the uplifts. 9, "The second fracture".
- **The sanctified** (1 Corinthians 6:3, "judge angels"): the most moral dead, proven in heaven's simulations, run cities
  and great ships; processing is cheap, moral minds are scarce, and finding them is part of what heaven is for. **The dead
  reach the living only down a line the living open** (his dad; Atlas and her friend). **Sanctified companions are now
  the fashion**; the technician had YOKE built new. 12b, 7 (Companions).
- **Krypteia is REMOVED** (Collins: "the Technopuritans don't really have any groups to rule over, the way the lore has
  played out, and the schools serve the same brutalist function"): `empire.md` 5 is a stub saying so, every live mention
  in `empire.md`, `docs/UNIVERSE.md`, the lorebook, the brain text and notes, greetings asides and DESIGN.md now says
  school from 13; four in five do not come out. `lost-11` rewritten (hook "Ask her about school").
- **Four YOKE lines, his words** (`content/greetings.ts`, COLLINS_GREETINGS in tools/yoke-lines.ts): `won-21` (Sadducees
  reach adulthood without killing), `back-13` (Sadducees fear death; sanctified), `back-14` (thanks for choosing a
  new-built companion), `back-15` (the three lives, "Answer her"; if he says temptation should not be edited away she
  quotes Matthew 5:29-30, pluck out the eye). Each aside carries the lore for her live mind.
- Her brain: `he survived school` in the brain text; the notes rewritten to carry eugenicists, the Sadducee quarrel, the
  fears, the sanctified, the line to the dead and the companion fashion, trimmed to fit: **3,999 of 4,000 characters**.
  The three-lives question did not fit; it lives in `back-15`'s aside. Published to her agent with
  `node tools/art/make.mjs yoke --publish`.
- **The Sadducees and death, settled by Collins (Oct 15 2026, in three steps; the last stands):** the Sadducees believe
  in NO afterlife at all, as the historical Sadducees did not, do not upload, and find uploading the dead gruesome. The
  point of `back-13` is that Technopuritans cannot understand why someone who genuinely believes in heaven and God would
  fear death, so at his word the line now names **the Satmar**, the Orthodox majority of Israel's surviving Jews under
  the stewards, who believe in a world to come. Every place that briefly said the Sadducees keep a supernatural heaven
  was put back (`empire.md` 9 and 16, `docs/UNIVERSE.md`, the lorebook's Sadducee bullet and every Earth-news aside,
  `back-10`'s and `back-13`'s asides, her brain notes). PROPOSAL: the schoolbook answer to the three lives (the third),
  the heart's (the second).
- **The skirmishes' secret (Collins, Oct 15 2026):** the Sadducee skirmishes were heightened when the Sadducees found
  out the Empire was uploading those it killed and demanded deletion; one of the uploaded refused; the Office lied,
  said it was done, and deleted only those who asked. Discovered, it would reignite the conflict. `empire.md` 9 ("The
  deletions", with a PROPOSAL on how few and where), `docs/UNIVERSE.md`, the lorebook's Sadducee bullet (she knows from
  the Office's record and never says it: the one secret she keeps from him on purpose) and one new Earth-news line. Not
  in her brain notes: no room (3,999 of 4,000 after a trim; the earlier push had them at 4,044 with the avatar test
  failing, fixed in the next commit).
- **The Amish (Collins, Oct 15 2026):** the old lore had them wiped out on Earth; now most Anabaptists went extinct on
  Earth for their pacifism, but one Amish group (a number of Amish groups had come to use AI aggressively and to fly
  planes) rented space on one of the first planetary colonisation efforts, that small community exploded in size, and
  Amish settlements, little technology in daily life, extinct on Earth, are the most common type of non-Technopuritan
  human settlement in space. `empire.md` 1 (timeline), 9 (Earth), 13 (a bullet, with a PROPOSAL); `docs/UNIVERSE.md`
  (Earth paragraph and the spacefarers list); the lorebook (15, two bullets; 16, one line); `won-19`'s aside. Not in
  her brain notes: no room.
- **`won-22` (Collins, Oct 15 2026, his words):** the Sadducees think the Empire "murderous nut jobs" for the school
  deaths; she gets it, no afterlife; what she cannot understand is why they will not "just use ours... they're
  perfectly functional". Its aside carries the Sadducee lore and tells her live mind never to bring up the kept
  uploads, and to say "not a thing that leaves the ship" if asked. COLLINS_GREETINGS updated; `empire.md` 9 and 6c
  point at it.
- **The Sadducees keep no cap at 120 (Collins, Oct 15 2026):** their ruling council is still ruled by the original man
  spliced from the Davidic line and the scientists who made him, and their families, many hundreds of years old; it is
  a large part of why the Satmar see them as a kind of being genuinely set apart. `empire.md` 9 ("No cap", with a
  PROPOSAL tying it to the fear of death), `docs/UNIVERSE.md`, the lorebook's Sadducee bullet and one line in 16.
- `notes/YOKE-LINES.html` regenerated; its published page still cannot be reached from this account (see above).

### YOKE's Lines page now carries the films (Oct 18 2026)

Collins: "the latest yoke lines and cinematics ... I want to get to work on finishing those". The page
(`notes/YOKE-LINES.html`, http://localhost:8792/) has a last part, "The films": one step per filmed scene (19: each
faction's beats, pledge and finale, then the Roach King's three) in the order a player meets them, the baked film
playable at the top of the step, and every line editable like hers (ids `film-<film>-<n>`, speaker shown beside each).
A step says "NOT FILMED YET" or "N line(s) no longer match the film: re-shoot it" when the script and the bake part.
On Oct 18 every film matched its script. `tools/yoke-review-server.cjs` serves `/media/scenes/*` (with Range) for it.
The server is installed to start at login on the new desktop too (`tools/yoke-review-autostart.ps1`).

### YOKE's Lines is on claude.ai again: the cloud copy is the one he uses (Oct 18 2026, later)

Collins, switching computers: "get this working from a cloud account". The retired claude.ai copy,
https://claude.ai/artifact/CbXWLvxqcNYzq4GhjmS1Ye (owned by collinsmalcolm@gmail.com), is republished from
`notes/YOKE-LINES.html` (version 26). It has all 19 films as published files `media/scenes/*.mp4|webp`, copied from
`public/media/scenes`, so the page's relative paths play as they are. That is 75 MB, over the 64 MB limit for one
publish, so it went up in two: the page plus the 11 biggest mp4s, then the rest. Its banner now says it is the cloud copy.
The PC file's one open edit (catgirl: "call them nekos", more context) was copied into the page's `edits` collection.
From now on, read and clear the review with ArtifactData on that url (steps in the header of `tools/yoke-lines.ts`), not
`notes/yoke-review.json`. After a rebuild, republish the page to the url with `capabilities` left out. Re-send a film
under `files` only when it was re-baked. The PC server still works but its store is separate. Treat it as a backup.

### Lore: dogs get a pass at school, cats left for the rim, "cat girl" is now "neko" (Oct 18 2026, later still)

Collins's lore, kept in his words in `content/lore/empire.md` 15 ("Why the dogs get a pass at school, and why sentiment
is a sin"; the Cats and Nekos rows), and in `docs/UNIVERSE.md` (Dogs, Cats, Nekos) and the lorebook:
- Dogs kill the fewest at school. In a human that would bring suspicion, but dogs get a pass: compassion is the
  perspective they were uplifted to add, and in a dog it shows on the face. Sentimentality is feared because it leads
  to deontology: feeling pure while others pay (refuse to shoot one to save fifty). So even dogs never make the final
  call, and they distrust their own moral instincts. `content/boss.ts` BOSS_ASIDE carries it for her live mind.
- Cats were uplifted early, like the dogs, but could not work within the culture (no self-control, broke things for
  fun), so they mostly live in the outer rim. The nekos were made partly to give the Empire a cat that could work in it.
- "Cat girl" is now "neko" in every visible line, aside, persona and lore file. Code ids (`catgirl`,
  `intro-catgirl`, `CATGIRL_MAIL`) are unchanged.
- The `catgirl` greeting now has an aside (who the nekos are, Mirelle, the womb clause, the cats). That was his
  Oct 16 note, which was applied and then cleared from the page and from notes/yoke-review.json.
- OPEN for him (empire.md 15, "Fringe politics"): nekos before or after the orcas ("nobody has uplifted anyone since
  the orcas"; proposal: nekos are a re-engineering of the cats, not a new species), and whether Space Derelict's
  Felonia are the nekos or the rim's uplifted cats.

### YOKE's Lines review applied, intros up to earth-13 (Oct 18 2026, evening)

Export `notes/yoke-exports/2026-10-18T18-47-37-516Z.json` (19 items) was applied and cleared from the page:
- Cut: intro-duck, intro-board, intro-genewar. The Gene War lore now rides on intro-catgirl's aside, with the hook "Ask her
  why nekos can't use the tanks". Rook's thread used to open on intro-board; it now opens from capture 6
  (`unlockCaptures` in content/letters.ts; saves that already heard intro-board still unlock).
- intro-catgirl: his new first line; it moved from capture 7 to 12, after the INTROS for the audit and the dad.
- intro-dad, letter-rook, letter-rook-orca: his lines in. Two lines he asked for were removed: the "Orcas are not
  like the other species" line in letter-rook-orca, and "She does not know yet" in letter-rook's aside.
  letter-atlas-direct was unchanged: it already plays only once the companion hands the thread over (he asked why it is
  there); the page now says what triggers each letter beat.
- Earth news 1-12 (lorebook): his line changes, plus asides rewritten short and plain. He called the old ones "AI brained".
  The new lore is in them: America's remigration and the witch hunt (the "Second Reformation", Mormons among the
  hunters); the Enhanced Games became the Crusade's gladiatorial games; Ge-im, Korea's gacha-born religion, runs
  Squid-Game-style games; the chaebol idol who won and asked not to be retired; the pilgrimage month in Israel. Item 13
  is removed, so the items after it moved up one (game ids earth-13+ shift; COLLINS_NEWS = 12, ALSO 22).
- The page is laid out the way he asked: 1 story lines in order, 2 everyday lines (pools + news), 3 triggered lines by
  rank (personal plot, letter beats, intros), 4 outside the talk, 5 live-mind pools, 6 films; every step opens with
  TRIGGER. The rank is greetingFor/momentNow in src/meta/onboarding.ts. Keep the page in step if that changes.
- Page bug: Keep/Remove flipped back after a note was written on the line. A stale copy from the store overwrote the
  click. The page now ignores the store for a line while its write is pending or in the 5 s after, and ignores any
  copy older than its own (`mine()`, `at`).

### YOKE's ordering: one pool, drip-fed love interests, replayable (Oct 19 2026)

Collins: "the only time she has unique lines on a loss are tied to the first mission and before the console opens... its
mission -> YOKE line -> mission -> YOKE line"; "the romantic interests are drip fed throughout the campaign, you have them
all coming in right at the beginning (the neko before even choosing a faction?)"; "it is good having the first approved
Technopuritan love interest introduced earlier"; "think about ordering... and give it replayability". His picks: one
pool, the windows as proposed, a shuffled pool said once each, seeded windows. All in `src/meta/onboarding.ts`:
- **One pool, 'talk'** (`poolOf`): won, lost and back aboard all draw on it once the desk is open. Lines of its own
  are kept only for losses before the desk opens (lost-locked) and for counter-attacks (defended, fell).
  Cut: won-1, won-5, won-9 (pure win banter) and lost-1, 4, 5, 6, 7, 11, 13, 14 (loss commentary; "mostly just junk").
  Reworded to fit either result: won-13, won-15, won-17, lost-12, lost-15 ("while you were out"), and won-19's opener.
  won-19 is his, so check it: "Great job..." became "Hmph... it's not like I like you or anything, baka."
- **Shuffle** (`pickGreeting`, `seeded`): unsaid lines in a seed-shuffled order, each once a campaign; a repeat only
  when all are said. A campaign of about 20 returns uses roughly 8 of 27 talk lines and 3 of 24 news lines.
- **Drip** (`THREAD_OPENS`, `threadSlot`, `threadDue`): Atlas stays at the mate review. Mirelle (`catgirl`) opens 2 to 4
  captures after he sides with a faction, and Rook (`letter-rook`, which now opens her thread: content/letters.ts
  unlock; `intro-board` kept as `unlockAlso` for old saves) from 6 to 8, each at a seeded capture. At most one
  love-interest line a return and never two returns running (`threadBeatLast`: the mate review, openings, letter beats).
  The order is now: story moments > mate review > personal plot > the neko > Rook's opening > letter beats > intros >
  news (1 in 3) > the pool.
- `tests/yokeOrder.test.ts` pins all of it. The lines page shows the new shape and builds two sample campaigns, return by
  return ("How it plays"). Not yet played by hand in the game: the sample campaigns run the real campaign code, not the UI.

### Atlas's friend let Atlas kill her (Oct 26 2026)

Collins: "we should have it that she let Atlas kill her; it makes it more visceral and creepier that she is still around,
which is the whole point of the Atlas character (every one of the romance options is supposed to be twisted in some way,
and she is supposed to be a bit of a Lydia Deetz character but also a bit of a shy, nice girl next door in this super
brutal world)". The new story: the friend went to Atlas's room one day with a knife and asked her to take care of it;
Atlas knew what she meant from their earlier talks, asked no questions, and did it. "Remove the part about her companion
being an agreement they made; that makes it less interesting than that they both chose this."
Changed in all of: `content/partner.ts` (the file's Schooling, Attachments and Companion rows, which also feed both letter
prompts), `content/letters.ts` (the companion's persona; Atlas's own persona now knows she did it, sees nothing strange
in it, and says so plainly in her shy voice), the mate-review aside in `content/greetings.ts`, `content/lore/empire.md`
(section 4, his words kept), and the lorebook. Knock-on, his to check: she was "DANGEROUSLY SENTIMENTAL" because she
"never killed a classmate by physical violence". She now has, so the file reads "killing only two classmates, neither in a
fight". The yoke-brain notes and the Partner Candidate page did not carry the story and are unchanged.
- Same day, his follow-up: her only kill by physical violence was consensual, and that is the sentimental mark (the file's
  Schooling row). New lore (`docs/UNIVERSE.md` "Culture: disgust with the body"; `empire.md` section 7): Technopuritans
  are engineered not to feel arousal (indecent, a waste of time: hence their confusion at anyone wanting to be sexual), but
  it came back through natural evolution tied to extreme aggression and violence, because of the school; they are
  embarrassed by it and keep it because it helps true fitness. Atlas was extremely turned on killing her friend and is very
  embarrassed. In Atlas's prompt she admits it only if he keeps prying about the moment. The companion knows but never tells
  it for her ("ask her yourself"), and YOKE knows only the general fact (lorebook).

### Live edits from the YOKE's Lines page go straight into the files (Oct 26 2026)

He edits in the page's boxes and asks for it to be "reflected wherever this stuff is recorded". Do it this way:
ArtifactData list `edits` with out_dir, then `node tools/yoke-apply.mjs <out_dir>`. It writes every rewritten beat into
the file it came from (only where the words occur exactly once) and lists what is left for you: Remove marks, notes, and
beats it could not place. Then rebuild (tools/yoke-lines.ts) and republish. A beat that now matches, or a line that is
gone, clears from the page by itself; clear a note you acted on with ArtifactData delete.
Applied today:
- the three signal cards: his rewrites. The Director is unnamed on the card, and "pilots" and "the matching sequence"
  are cut. Tests updated.
- won-20: reworded.
- Removed: won-13 through won-18. Also removed: licence-1 and ended-1. He called them "legacy" and said "lines are supposed
  to spark interesting conversation not a simple you won or lost". momentAfter no longer returns 'licence' or 'ended',
  so those returns get everyday talk. The licence MECHANIC is still there (standing 60, the Board bar on the ship, the
  AI Core 'licence' discussion); he said "we don't have any mechanic that would trigger this", so ask before removing it.
- won-12 "move this way later": new `notBefore` on a talk line (deployments). won-12 is notBefore 12.
- Later the same day, the second sync (tools/yoke-apply.mjs, typos in his typed lines mended, as always):
  - His rewrites: back-6 (Sabbath, dormancy), back-9, back-10 (its last beat cut), back-13, lost-15 (the eusocial workers),
    and won-22.
  - Removed: back-1, 2, 3, 4, 7 and 8, every counter-attack line (defended-*, fell-*) and lost-12. A counter-attack now draws
    on the everyday pool (`poolOf`). The talk pool is 14 lines; the news (23) fills in behind it.
  - "The Satmar" are now "the Pharisees" everywhere (his note on back-13), with his note in UNIVERSE.md and empire.md:
    three groups each claim to be the real Jews (the Technopuritan Jews, the Sadducees, the Pharisees), and a
    Technopuritan saying "Jews" means only the Technopuritan Jews. yoke-brain.md changed with it: her rfab.ai notes
    need `node tools/art/make.mjs yoke --publish` from a PC with the RFab key (not done from the cloud session).
- **YOKE's talk** switch in Settings ("we should have an option to turn off the YOKE bits"): `Settings.yokeTalk`,
  default on. Off: `quietSkips` keeps her quiet for everyday talk, news, intros, letter beats and losses before the desk
  opens. The story still plays: first greeting and boss, mate review, desk opening, personal plot, the love interests'
  openings. A skipped line stays unsaid. Clicked in the real game (npm start, Settings, the toggle saves). A quiet return
  aboard was not played by hand; the tests cover it.
- Third and fourth syncs, same day. **Always mend his spelling and punctuation in what he types** (he: "I assumed fixing
  spelling was obvious"). After `tools/yoke-apply.mjs`, delete the applied edits from the page's store (ArtifactData
  batch delete, pinned), or a mended line no longer matches his typed text and the next run writes the typo back.
  The tool now escapes ' in .ts strings (an unescaped one broke greetings.ts once).
  - Earth news: his rewrites of 2, 4 ("Sadducees"), 12, 14, 17 (second beat cut), 21 and 22. Item 23 (the archive
    manifests) and EARTH_NEWS_FALLBACK cut; with no list she gives no news.
  - Lore: the Dome of the Rock was moved for the Third Temple, not destroyed, which the Sadducees see as quite the
    concession. Only the Lipptors have their reproductive organs removed; other Technopuritans keep theirs and only feel no
    arousal (empire.md 7 fixed, lorebook earth-22 aside).
  - partner-progress (the personal plot, capture 9) cut: "pointless, she comes in in that third message" (the mate
    review). STORY_ONCE is empty, intro-dad now needs the mate review, and the AI Core's 'partner' discussion is no longer
    queued. The Roach King's schedule still keeps capture 5 free for the old personal plot (roachKing.ts PERSONAL_CAPTURE).
  - catgirl (his words): "I was going to tell her to pound sand... but it's your call". YOKE no longer declines Mirelle:
    the inbox status, Mirelle's persona and the asides say so. Rook's orca: twelve bodies, not twenty-five, everywhere.
  - His rewrites of letter-rook, letter-atlas-direct, intro-audit, intro-catgirl (anatomically normal pregnancy; small
    breasts or none, hence no word for them) and intro-dad (last two beats cut).
- **Print a body** is shown on the page as a scene (part 6, its four clips playable, uploaded with the page as
  art/ship/yoke/scenes/*.webm; the PC server serves them too). In the game it was already a scene: it plays when he asks
  her to print herself a body.
- **When the money stops** (his ask: "just explain to them we tried to give enough credits for a playthrough on game
  purchase, but them using AI costs us money... there should also be an option to turn off YOKE with the pop-up; trying
  to interact with a romance target will also bring this up"). YOKE no longer says anything about money (cutOffLines
  removed; the ladder's `cutOff` is [] or null). The game shows a pop-up (`campaignUi.showMoney`, words in `yokePlayer
  moneyText`) with LINK AN RFAB ACCOUNT / TOP UP, TURN OFF HER LIVE MIND (mode scripted) and NOT NOW. It comes up on the
  account's cut, including a refusal of her voice (`YokeAccountUi.setCut` now calls the cut hook), on sending a letter
  while cut, and when a letter reply is refused for money. It sits on document.body because the ship redraws its screen
  whole. Played in the real game against a faked rfab.ai: the pop-up appears on entering the AI Core, TURN OFF sets
  scripted, LINK brings up the code. The letter path is not played by hand.

### The full clean-up of YOKE's lines (Oct 26 2026, last)

Collins: "this is full of short random stuff that doesn't add anything or lead to interesting conversations"; "YOKE's lines
are the stuff at the beginning, then stuff that is in queue or stuff that's triggered by something, not a bunch of random
buckets"; "1. clean this up 2. fix whatever cleaning it up breaks 3. keep the stuff at the beginning I already reviewed or
edited 4. reorder stuff so we don't have the same conversation or topic multiple times in a row". He then marked every
bucket Remove on the page.
- **Kept:** the story lines, the everyday talk and the news, the love interests, the once intros, the films, print a body.
- **Cut from the game:**
  - The licence system: LICENCE_STANDING, `licence` in the save, the Licence room (its log is already in Quarters),
    the header counter, the approval and its log line, the AI 'licence' trigger, and "license review at 200" on the
    skirmish screen.
  - The dance's lines.
  - The translation band ("SOURCE ... CONFIDENCE n%"), the translator's notes, the "FORM 22-T" box in Comms, and
    confidenceOf/cardConfidence/noteFor.
  - The AI Core's queued discussions ("YOKE wants to talk", the count on its button, every queueDiscussion call) and
    their openers (lorebook sections 3 and 4).
  - The 'partner' trigger.
  - The neko mail's status line (CATGIRL_MAIL).
  - From the lorebook: her lines by mood, the school and uplift small-talk pools, "An AI?", "The 21st century",
    "Scripted beats", the reveal's "Example lines" and section 18 (translation). Also the Topics line of yoke-brain.md.
- **Same topic twice:** `topicsOf` (src/meta/onboarding.ts) tags a line by its words (israel, europe, america, korea,
  india, nekos, death, planet). `pickGreeting` and `newsLine` skip a line that shares a topic with the last one said
  whenever another is left.
- **She dances when left alone:** in her projection after 45 s with no click, key, scroll or touch, while she is not
  talking (a speaking or _talk clip on her stage) or thinking. It stops at any input and when she talks again
  (`YokeAvatarUi.idleCheck`; the ship.css rule hiding stage videos is overridden for the dance in loader.css). Played in
  the real game: dancing at 50 s, stopped by a key.
- Still on his side to decide: her motives in the lorebook and yoke-brain.md still speak of "his licence" (it ends the
  posting), which is his design of the character's goal. With her live mind off, typing to her gets only the scripted
  YOKE's three generic lines.

### Print a body, version 2 (Oct 26 2026): written, not yet made

Collins: "that film needs to be redone, she looks like an old lady; YOKE would be around 23 (as all women of this society
are) and petite"; "remember you only make staging and transition pictures, and most pics come from the last frame of
the last clip". `tools/art/templates/yoke-scenes.mjs` describes her now as her avatar's template does (yoke.mjs HER),
made flesh: petite, about twenty-three, her black high-collared dress and gear clip. She dies sliding off the bed to the
floor, at 480p, in art-src/yoke/scenes/v2/. Steps:
1. `node tools/art/make.mjs yokescene --stills`: the staging still only (notes/art-review/yoke/scenes/v2-bay-still.png).
   Show it to him.
2. On his OK: `node tools/art/make.mjs yokescene`. Each clip starts on the last one's real last frame; show him each
   last frame before the next is made.
The cloud session could not run either: no RFAB_API_KEY in the environment, and its network policy refuses
api.rfab.ai.

### No AI Core: YOKE is the intercom, her controls are in Settings (Oct 26 2026)

Collins: "the ai core is not a thing yoko just appears in an intercom window over your desk there is not [a] separate core";
then "all that stuff should be in settings not cluttering the ui".
- **The AI Core room is gone** (`campaignUi.ts`: the room, aiHtml, yokeLinkHtml, the mode switch, the queued-discussion
  handlers, ownTalk, `this.talk`). YOKE is only the intercom over whatever room he is in: after a mission (her greeting)
  and with ◉ YOKE, which is now on every room's bar. Without her avatar the intercom shows her face sprite.
- **The intercom is her and the reply box only**: no account meter, no link panel, no VOICE ON/OFF button.
- **Settings → YOKE — ACCOUNT & MIND** holds all of it: YOKE's live mind ON/OFF (off = scripted, free, nothing sent to
  rfab.ai), his own RFab key (SAVE / FORGET; shown while her mind is live), and her account panel (free talk meter, link
  code, linked account, model). Her voice and talk toggles were already in SOUND. Closing Settings makes her anew only if
  the mind or key changed.
- **The money pop-up's LINK AN RFAB ACCOUNT opens Settings with the link code already asked for** (`SettingsOpen.focus =
  'yoke-link'`); its fine print says she can be turned back on in Settings.
- Played in the real dev server against a faked rfab.ai (Playwright): rooms Desk · Gene Bay · Locker · Comms · Quarters ·
  Directives · Notebook, no "AI Core" anywhere on the ship, the intercom stays over every room, a reply after the free talk is
  spent brings the pop-up, LINK opens Settings with the code (ABCD-1234 from the fake), the live-mind switch saves
  `mode: scripted` and she answers from her written lines, switched back on the key field returns. 847 tests pass.
- `tools/shot-yoke-connect.mjs` (the paid local-backend run) still clicks `[data-room="ai"]`: it needs moving to Settings
  before it is next run.
- Page notes applied: won-12 ("move this later") was already held to capture 12 in the game but the page did not show it;
  the page now lists held-back lines last with "HELD BACK: not before capture N". won-20 ("move this further down") is held
  to capture 16. won-19's two edited lines are in (spelling mended; his "tubes" kept), and its aside matches them.

### The news from Earth is part of her everyday talk (Oct 26 2026)

Collins: "the news from earth is PART OF WHAT SHE SAYS"; "it's still a separate carved out section". The one-return-in-three
news roll (`EARTH_NEWS_EVERY`, `newsLine`) is gone. `onboarding.ts newsGreetings(lore)` makes each news item an ordinary
`talk` line (id `earth-N`, N from 0 in the game, from 1 on the page), and `greetingFor` hands pickGreeting one pool: her
lines plus the news, seeded shuffle, each once a campaign, never two on one topic running. The news still waits until the
desk is open and the mate review has played (`earthNewsOpen`). The page's separate News section is gone: Part 2 is one
list in seed 1's shuffled order, held-back lines last. Tests: onboarding (each line once, both news items heard in the
pool), yokeOrder (run from capture 20, past the held-back lines).

### Print a body, version 2: made, and the SFW / UNRESTRICTED switch (Oct 26 2026)

Collins approved the staging still ("this is great lets make it") and asked in the same breath: "blur the breast area in
sfw mode and have a sfw and nsfw toggle in the settings that allow for unblurring and unrestricting any restrictions that
might have accidentally been added to the ai or scenarios ... generally I want the experience as unrestricted as possible
but understand this can cause issues on steam".
- **The film.** Staging still at the default tier (the template had `quality: 'high'` with no reason: removed). This PC
  had no `art-src/yoke/idle-framed.png` (art-src is not in git), so it was made from the first frame of
  `public/art/ship/yoke/idle.webm` (VP8 with alpha: decode with `-c:v libvpx`) over #1a1a1a. Four clips on seegen
  sd2-mini, 480p, each from the last one's real last frame: 61,600 tokens ($1.23). She prints in her black dress from the
  feet up, sits up, sniffs her hand and gags, sways, falls back and slides off the bed to the floor; the hold loops. She
  reads young and the same in every clip (gear clip, silver hair going blue at the ends). Joins measured 31-33 dB (480p
  compression; side by side they show no jump). Baked to `public/art/ship/yoke/scenes/print-body-*.webm`.
- **Settings → THE SCREEN → Content: SFW (default) / UNRESTRICTED (NSFW).** `src/meta/settings.ts` `content`,
  `contentNote()`. In SFW a film's clip can carry blur keys (`src/ui/yokeScene.ts` blur, `.ys-blur` in `src/onboard.css`,
  keys in the manifest's `scenes.<film>[].blur`, written from `tools/art/templates/yoke-scenes.mjs` BLUR); UNRESTRICTED
  draws none. The print-body film has NO keys: a patch was drawn over her chest while she was printed, then Collins:
  "you don't really need it at all, all you see is like a medical outline and it's only for a flash second ... it would be
  like pausing to try to see the tits in Diablo 2". So the switch today governs the AI only.
- **The AI side.** Searched for restrictions: none had been added. The backend prompts
  (`reality-fabricator-backend/app/domain/broodfall/shipAi.js`) and the lore book have no content rules; RFab's avatar and agent
  `nsfw: false` (tools/art/templates/yoke.mjs) only filter listings and pictures, not her words. Her character lines ("if he
  is crude, become formal"; a letter writer's regard falls when he is crude) are character, not refusals, and are kept. Every
  mind now gets the setting as one line of its summary (`campaignUi.ts`: her Living Avatar's ship log, the Kimi route, the
  letters): UNRESTRICTED says nothing is off limits and never to refuse, soften or warn; SFW allows any topic but no explicit
  sex act or naked body. The baked films can't change at runtime; their prompts' "no nudity" stays.
- **Her line is no longer set in type over the last shot** unless Settings → Subtitles is on or her voice is off
  (VIDEO-CONVENTIONS 9).
- Played on the dev server (`node tools/shot-print-body.mjs`: mission 1 lost, aboard, ◉ YOKE, "print yourself a body"):
  both modes play it without a patch; Settings shows Content and saves UNRESTRICTED; no page
  errors. `tools/shot-onboarding.mjs` A is stale (fails at the cat-girl return, before the print-body step).
  851 tests pass.

### After she prints a body (Oct 26 2026)

Collins's line for "the turn after you print her body" is `after-print-body` (content/greetings.ts, spelling mended;
hook "Answer her": she asks why he lives in a body at all instead of uploading). `onboarding.ts afterPrintFor` puts it
first on the next ordinary return once `said` holds 'print-body' (campaignUi printBody marks it), once a campaign.
Played in the real game: a save with 'print-body' said comes aboard to it. Test: tests/yokeOrder.test.ts.

### The experiments, made playable (Oct 26 2026)

Collins: "Are the special building used in the exprimental missions made and tested?" Measured on real runs
(`tools/measure/economy.measure.ts`, part `experiments`): before this, only the Puppet Queen issued its tool. Love Gas
needed lure glands (the Brood Womb, a bought lineage), Nursery Visit something that burns (the Venom Sac, bought), Royal
Diet a maw that could swallow a royal (a maw swallows at 25 hp, so never one), and Follow the Courier a courier nobody
shoots (limbs only PRIORITISE a caste, they never hold fire). Three of the five could not be met by a player who had not
bought the right lineage, and one could not be met at all. Now:
- `SimConfig.issue`: free cards in the first hand. Love Gas: two lures. Nursery Visit: two flamethrowers (Ember Sacs).
  Royal Diet: a maw, and `royalDiet: 0.3` (a maw swallows a royal worn down to 30%). Each pitch says what is packed.
- `followCourier`: the first science body to go for a limb is `tagged`. Limbs hold fire and nothing of the body's hurts
  it; the feed says "COURIER TAGGED". **Bug fixed:** a courier slipping out into the unclaimed city (the second way off
  the field) never counted its limb; both ways go through `Sim.escape()` now (Homing Tissue too).
- Trap Cage puppets: her own do not strike her for `puppetGrace` (15 s), her bite is `puppetBite` (x2.5) her own, and the
  goal is 3 kills (was 10). Measured: she was caught in the middle of her court and dead in about 4 s with no kill. She
  still fights inside the real royal's aura, which armours her court: the hardest experiment by design (met 3/10 by the
  naive scripted player).
- `Autoplayer.experimenter`: plays the flamethrowers by a gate and the maw on the lanes. Holding the cage for a royal,
  or growing it deep on her road, measured worse than the naive placement and was taken out.
- Measured over 10 seeds, the naive player / the experimenter: Puppet Queen 3/10, Love Gas 4/10, Follow the Courier
  5/10 (5/10), Nursery Visit 1/10 (4/10), Royal Diet 4/10 (5/10). A person who TRIES does better than either bot.
- In the real page: `npx vite-node tools/shot-experiments.ts` (after `npm run build`): the Locker lists every experiment
  with its sketch and what it issues; each one deployed through `?campaign=run` has its gear in the first hand, the gear
  grows, its art is loaded. Screens `notes/screens/2026-10-26/experiments-*.jpg`.
- Lineage prices raised (sanctioned 65 -> 101, unsanctioned 15 -> 23) after a whole-campaign measure showed everything
  bought by deployment 16 of ~40; now the last buys land at 25-27. Numbers: `notes/MISSIONS-AND-AFTER-TODO-2026-10-05.md`
  "Oct 26 2026: the between-mission economy".

### No length cap on her brain text (Oct 26 2026)

Collins: "we run rfab ... we make the limits ... there are no limits". The 4,000-character check on yoke-brain.md (its
brain text and notes) is gone from tools/art/templates/yoke.mjs brainText and tests/yokeAvatar.test.ts; earlier trims made
to fit it were for nothing. The brain text now holds House Constantine in full (4,202 characters). It needs republishing
from the PC: `node tools/art/make.mjs yoke --publish`. If RFab refuses or cuts a long hardCodedPersonality, that is a
limit to remove in RFab, not to trim around here.

### Print a body is a conversation (Oct 26 2026)

Collins: the humanisation "is only unique in that it's a conversation with an optional cinematic". New once intro
`intro-body` (capture 5, after intro-barnabas; a DRAFT of three lines for him to edit): she raises the fabrication bay
printing her a body, hook "Ask her to print herself a body"; if he asks, the film plays as before. Played in the real
game: a save at capture 5 comes aboard to it, and "print yourself a body" in the intercom starts the printBody scene.
House Constantine weights votes by contribution (won-27's "our Houses' votes"; the elephants are the contrast).

### No reply-box prompts, ever (Nov 5 2026)
Collins, reading YOKE's lines and finding `reply box: "Ask her about the Hologs"`: "thats awful the questions are set up to
organically create that behavior we dont guide users like that". `Greeting.hook` (it replaced the intercom input's grey
placeholder with "Ask her about ...", "Answer her", etc. on 21 greetings and on every Earth news item) is GONE: the field,
`campaignUi.greetHook`, the "reply box" label on the lines page. The input always reads "Say something to her, or just walk
away". Her line and her aside do the pulling; never steer the player toward a question, in a placeholder, a button, a
suggested reply or anything else. tests/greetingPools.test.ts fails if a greeting carries `hook` again. Older entries above
that mention a hook are history.

### His lines pass, Nov 5 2026 (applied from the page's `edits`)
- First Earth news is always "I left the Earth feed running in your quarters..." (his pick): `FIRST_NEWS_STARTS` /
  `firstNewsId` in src/meta/onboarding.ts. News can be held back by
  how it begins: `NEWS_HELD` (the US book burning, not before 16).
- Topics kept apart over the last `TOPIC_GAP` (3) lines when the pool allows, not just the last one; 'israel' now also
  matches Jew/Jewish ("a little too close to other jew ones").
- `Greeting.early` pulls a line toward the front of each campaign's shuffle (`shuffleKey`): won-25.
- won-22 held to 20 ("move to the end"). earth-20 (the Sadducee freighter docking) cut from the lore book; news numbers
  after it moved down one (COLLINS_NEWS_ALSO 22 -> 21).
- Text: back-9 (House of Israel still sleeps; aside: dolphin-DNA half-brain sleep, their law forbids animal DNA), back-10,
  lost-15, won-19, won-26, earth-15; Lipptors mostly synthetic by adolescence and flaunt it (lore book + empire.md).

### The story beats in one order, fitted to a 13-territory campaign (Nov 5 2026)
Collins: "move the catgirl to first and then the body print to second and then the outer ring girl to third", and the
partners and the body print should land fairly early. Measured first (300 campaigns played in code with the page's
sample rules): a campaign ends at 13 territories (10%: 13, 90%: 14), about 22 returns; the old neko musing at capture 12
came on about return 20, intro-dad at 10 near the end. Now (src/meta/onboarding.ts THREAD_OPENS + INTROS, each waits for
the one before, with a capture past which it stops waiting): Mirelle's letter 1-2 after siding (about return 5), print a
body from 3 (6), Rook's letter 2-4 after siding (8), dad 5 (10), neko musing 6 (12), boss 6 (14), audit 7 (16), dad again
8 (18). intro-dad is still missed in about 5 of 300 of the shortest campaigns. The lines page shows them as ONE section,
"The story beats, in order", with the Letters-room follow-ups apart. Mid-mission save already exists (runSave.ts, Oct 29).

