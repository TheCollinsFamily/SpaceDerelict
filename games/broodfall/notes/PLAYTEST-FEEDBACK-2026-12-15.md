# Playtest feedback, Dec 14 2026 (one tester, after a full campaign)

We checked each report against the code and the sim before we changed anything. Bruno chose five fixes on Dec 15.

| # | Report | Verdict | What was done |
|---|---|---|---|
| 1 | Every conversation is erased at the end of a campaign, with no warning | Real. NEW CAMPAIGN on the end screen started at once. The mind id comes from the campaign seed, so a new campaign had a new YOKE | One card for both NEW CAMPAIGN buttons (`src/ui/newCampaign.ts`). It can keep the letters and YOKE's memory (`src/meta/carry.ts`) |
| 2 | "Only spitters" failed after a win | As designed, but the game never said so. Any other limb fails it, a wall or a free limb too | The goals panel says THIS FAILS IT before the click, and FAILED with the reason after it. The report gives the reason (`goalBroken`, `brokenBy` in `src/meta/goals.ts`) |
| 3 | Some dares and experiments cannot be met | Real. "Everything burns" needs 40 bodies at once. Most landings never send a wave that large | The briefing offers only what the landing can meet (`src/meta/feasible.ts`) |
| 4 | The $3 of live talk is used up fast | Real. Each letter sent the whole lore book. rfab.ai cut it at 60,000 characters, so its last sections never reached a writer | `src/meta/loreFor.ts`: a letter gets about 25,000 characters. YOKE's fallback model gets about 58,000, whole to its last section |
| 5 | It is not clear which unit is "the royal" | Real. Some goals count the royal, consort and matron. Others count the royal only | Each goal text names what it counts |
| 6 | Meat that is not spent is lost | As designed | No change |

## Measured (Dec 15, the scripted player, a core that cannot fall, 6 landings, 1 seed each)

- Wave rows by wave: 0, 0, 1, 3, 5, 5, 5, then 5 or 6, then 6. Wave sizes: 18, 23, 50, 33, 56, 59, 62, 88, 91, 92, 95, 98.
- Militia come in waves 3 and 4 only, 29 in all. The militia form asked for 30 to 60, so no landing could meet it. It now
  asks for 20 at every tier.
- "Everything burns" and "Forest" are now offered on holds of 9 waves or more.
- No royal came in holds of 10 and 12 waves. The notebook page "Royal taste test" says so in the briefing.

## Played in the page (1280x720, sound off, YOKE scripted)

- **New player:** picked Burster with "Only spitters" on. The dare turned amber, THIS FAILS IT. After the limb was placed
  it turned red, FAILED: you grew Burster. The report says the same.
- **Returning player:** NEW CAMPAIGN on the end screen and in the main menu. Esc changes nothing. KEEP starts a new seed
  with the old mind id, and every letter is there. The test found that the menu dropped the KEEP answer. It is fixed.
- **Planner:** the Commuter Ring, the Temple and Foundry Plains each show three forms and only dares that they can meet.

## Not checked

- No live call to rfab.ai was made. The lower price of a letter is computed from the backend's rates, not read from a bill.
- YOKE's main mind (the avatar) does not get this lore book, so fix 4 does not change the price of talk with her.
- The desktop build and the `.bat` launcher were not started.
- At 1280x720 the goals panel covers the left end of the hint line. It did so before this change.
