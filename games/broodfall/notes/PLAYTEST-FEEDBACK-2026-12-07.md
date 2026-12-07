# Playtest feedback, Dec 7 2026 (one tester, the Windows build)

The tester played the Windows desktop build of Dec 5 (commit `99fd5b03`). The tester played for one night and took half the planet.
We checked each item against the code before we changed anything. The 11 commits after `99fd5b03` are render
speed work. Only one of them (`75d64bfe`) touches a reported item (item 15). Bruno chooses the items to change.

## The surface (the board)

| # | Report | Verdict | Change to propose |
|---|---|---|---|
| 1 | A limb cannot go on a cell behind another limb. The player must hunt for pixels or turn the map | Real, and worse. With a card in hand, `IsoRenderer.toWorld` (`src/render/isoRender.ts:688`) gives the limb whose body is drawn over the cell. The hover then shows "eat it", and the click EATS the front limb (`src/main.ts:1149-1156`). | With a card in hand, pick the ground cell and ignore limb bodies. To eat a limb, the player clicks its own cell. |
| 2 | A bombard changes its aim when the player clicks a limb to look at it | Real. A click on a bombard arms it (`src/main.ts:1127`). The next left click sets the marker on any claimed cell in range, a limb too (`main.ts:1098-1108`). This is an armed mode, against the project UI rule. A failed click stays armed with no message. | A click on a limb always shows the limb. The marker moves only with a separate gesture: a right click while the bombard is selected, or a drag from the bombard. |
| 3 | Space pauses and also sends the next wave, and war and sci go to 0 | As designed, but a trap. Between waves Space goes one step: organ stage, surface, wave (`src/ui/phaseKeys.ts:27-32`). In a wave Space pauses. One press never does both. At wave start, unspent war goes to 0 and science goes to 0, part of it into chyme (`src/sim/sim.ts:3380-3397`). The hint line says so, but nothing asks before the wave starts. | Ask before a wave starts when war or sci is above 0, or give the wave step its own default key. |
| 4 | The cursor is the OS pointer. The organ list has the OS scroll bar | Real. There is no `cursor: url(...)` and no scroll bar style in any CSS. | CSS: a game cursor, and a thin flesh scroll bar on `#under-left`, `#under-give` and `#under-card`. Needs one cursor picture. |
| 5 | Resources (war, chyme, mass, sci) have no icons | Real. The top bar shows text only. `◆` before CHYME is the only mark. | Draw five small icons (WAR, SCI, ROYAL, CHYME, MASS). Use them in the top bar, the organ stage and the prices. Needs art. |
| 6 | Some evolutions make a limb smaller | Real for 4 class looks. We measured the front idle frame. Height as a share of the base look: lasher BONE 83%, spitter BONE 92%, net SWARM 96%, burster SWARM 98%. The draw scale divides by the body width of each look (`isoRender.ts:2068`). Thus a broad look draws small. All superstructures draw taller. The 18 reshaped limbs have no looks yet (paused for Collins, `HANDOFF.md:1312-1350`). | A class look draws at least 5% taller than the base look. A limb with no look gets no change. |
| 7 | No gore: one shrink-melt death for every cause, no blood on the ground, effects do not change the unit | Partly real. Each of the 30 unit kinds has its own death clip. The sim keeps no cause of death (`Corpse`, `src/sim/types.ts:796`). The "melt" is the creep that digests the body (`isoRender.ts:2811`). There are no blood decals. Burn, poison and slow have overlays. Shred and stun have none. | Large. Keep the cause in the sim, make one death effect for each damage type, and add a ground layer for blood and remains. Needs art. |
| 8 | The creep is boring. It could show what is underground | Partly real. The creep does move: a beat from the landing site, tendrils at its edges, fades (`src/render/boardArt.ts:130-160`). The beat darkens it by only 9%. Nothing on the board shows the organs below. | A stronger beat that flows to the core, and raised veins over the cells above the organs. |
| 9 | The screen goes black for a moment, often after a limb is placed | Not confirmed. The strongest cause: a new card with long text made the bottom bar taller. Then the board canvas resized, and its clear colour is near black. `75d64bfe` fixed that after this build. Other causes, also after this build: long frames from texture uploads (`cad6f57f`, `580c75e3`, `f4da9790`), and a lost GPU context (no handler at `99fd5b03`). | No change. Ask the tester to look for it in the next build, and for the name of the graphics card. |

## The organ stage

| # | Report | Verdict | Change to propose |
|---|---|---|---|
| 10 | Mass and biomass mean nothing to the player | Real. Mass makes the body bigger (its bite reach and its area) and raises the threat (`src/sim/sim.ts:722, 830`). No text in the game says so. Two messages use "biomass" for meat (`src/ui/hud.ts:80, 110`). | A hover text on MASS, a codex entry, and "meat" in the two messages. |
| 11 | Some pockets want an organ next to them, others want an organ over them | Real. Features (Sewer Main, Aquifer and others) work on touch, and their hover says so. Deposits (Carrion Pocket and others) pay once when an organ covers them, but their hover shows only the pay (`src/ui/underground.ts:820`). | The deposit hover says "grow an organ over it: paid once". Features say "touch it". |
| 12 | Tissue from the gut to the sewers did not raise the gut's level | As designed, but the preview lies. A Tendril Root carries the adjacency of organs at its ends, not the level from features (`sim.ts:2133-2158`, `DESIGN.md:88-92`). But a root next to the Sewer Main shows "+1 level" (`underground.ts:849-852`), and a root has no level. | No "+level" text for an organ that has no level. The root's text says what it carries. |
| 13 | "drawn twice more often" is engine language | Real. The Brain Node text is "limbs of every organ touching its zone are drawn twice as often" (`content/underground.ts:110`). It means the card draw for the hand. | "Cards for those limbs come into your hand twice as often." Check all organ texts for the same word. |
| 14 | The "What your organs give the surface" block jumps on each hover | Real. The status text above it (`#under-status`) has no fixed height (`src/style.css:421, 549`), and its text changes on each hover. | Give the status text a fixed height. The tester also asks to show each organ's level in the organ list, with a hover that explains it. |

## Small bugs

| # | Report | Verdict | Change to propose |
|---|---|---|---|
| 15 | The ✕ on "SCIENCE PARTY TO THE SOUTH ... NO UNITS" does not close it | Real bug, since Oct 2 (`9673dbe61`). Each second, `raiseAlerts` puts a copy of each alert in the list (`src/sim/groups.ts:442, 472`). The old object leaves the list. The ✕ marks the alert the toast was made from (`src/ui/roster.ts:232`), so after one second it marks a dead copy. SEND works: it finds the alert by its id. | The ✕ finds the live alert by its id. A test keeps it true. |
| 16 | A new campaign does not ask about subtitles | As designed. The game asks once on the first launch (`src/ui/subtitleAsk.ts:2-5`). The choice stays in Settings. FORGET EVERYTHING asks again. | No change, unless Bruno wants it. |

## Story (not code)

| # | Report | Note |
|---|---|---|
| 17 | The premise is not real enough: why does an advanced civilization not use a probe, a virus or asteroids? Why does the planet not use nukes? | For the writers. The tester is halfway through the campaign. Check whether the lore answers this later, and whether it comes too late. |
| 18 | The characters think at the level of Kimi K2.6 | Kimi K2.6 is the default live mind of the ship AI (`HANDOFF.md:1297`). The tester asks for a reason in the story for her limits. |

## What was done (Dec 7, the batch Bruno chose)

Bruno chose items 1, 2, 3, 4, 10 to 15. Each change was played in the dev page (`npm run dev`), and the desktop game
passed `node tools/shot-desktop.mjs`. The screens are in `notes/screens/2026-12-07/`.

| # | Change | Proof |
|---|---|---|
| 1 | With a limb card, a creep node or a spread in hand, the pointer picks the ground cell. A limb body does not take it (`IsoRenderer.toWorld(x, y, ground)`). A limb is eaten from its own cell. | In the page: 15 points on cell 524 picked the spitter on 525 before. A click there now grows a spitter on 524, and the front spitter stays. The eat prompt still shows on the spitter's own cell. |
| 2 | A sling, lobber or bombard aims with the RIGHT button. A left click shows the limb clicked, or closes the panel. The bombard stays selected after its marker is set. The limb texts say "right-click". | In the page: a left click on a spitter with the bombard selected shows the spitter, and the marker does not move. A right click sets the marker. |
| 3 | The step key asks before a wave that loses war or science. The start button turns yellow and says what is lost. A second press within 4 s starts the wave. Wave 1 and a wave with nothing to lose start at once. | `tests/phaseKeys.test.ts`. In the page: one press asked, the second press started wave 2. Screen: `space-asks-before-wave.jpg`. |
| 4 | A bone claw cursor (a red one over what can be clicked) on every screen, and scroll bars in the game colours. 81 cursor rules use it. | In the page: both cursor pictures load at 32 by 32. The organ list shows the red scroll bar. |
| 10 | MASS has a hover text on the wave line. Two messages say "meat" or "limb eaten", not "biomass". | Read in the page. |
| 11 | A deposit says "Grow an organ OVER this cell to take it: paid once." A feature says the organ itself must TOUCH it. | In the page, on the Research Lab and the Sewer Main. |
| 12 | Only an organ with a level shows "+1 level" beside a feature. A root says "no level: a root carries sharing, not levels". | In the page. Screen: `root-next-to-sewer-text.jpg`. |
| 13 | The Brain Node and the Atrophy Gland say "come into your hand", not "drawn". So do the organ summary, the level card and the codex. | Read in the page. |
| 14 | The summary stays at the foot of the column. The hover text takes the room between the board and the summary. | In the page, over all 30 organ cards: the summary title stayed at one height. At 1920 by 1080 every text fits. At 1024 by 768, 10 long texts scroll. Screen: `organ-stage-summary-at-foot.jpg`. |
| 15 | The ✕ sends a `dismiss-alert` command, and the sim finds the live alert by its id. | `tests/groups.test.ts`. In the page: the ✕ closed an engineer alert, and it stayed closed. |

The tests of the changed files pass: 69 of 69, with the placement guardrail. The other items wait for art or for the
writers.

## The second batch (Dec 7): items 6 and 14b

| # | Change | Proof |
|---|---|---|
| 6 | Each upgrade look draws at least 5% taller than its base look. `tools/art/lib/lookHeight.mjs` measures the height from the foot to the top of the first idle frame. A look that is too short gets a `lift` in the manifest, and the board multiplies its scale by the lift. `putVariant` writes the lift at each bake. `node tools/art/look-lift.mjs` writes all lifts again. The swamp pool lies flat and gets no lift. | 11 looks got a lift. Lasher BONE was 80% of its base look and now has a lift of 1.312. `tests/lookHeights.test.ts` measures all 55 looks on the real atlases. In the page: five lashers, each in a different look, drew with the scale that their lifts give. |
| 14b | A theme organ's card shows its level in effect, not only the level bought: "LV 4 · 1 bought". The board label shows the same level. The hover text says where each level comes from and what a level gives. An organ with no free level says how to get one. | In the page: a Bone Forge next to the Geothermal Vent and the Sewer Main showed "LV 4 · 1 bought". Its hover said "+1 from the Geothermal Vent and +2 from the Sewer Main". A click took it to "LV 5 · 2 bought". Screen: `organ-level-in-list.jpg`. |

## What the tester liked

- The social world: groups come in naturally, shown and not told.
- The companion who prints a body that dies at once.
