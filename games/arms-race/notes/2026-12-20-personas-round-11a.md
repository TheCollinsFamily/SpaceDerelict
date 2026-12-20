# Persona passes, round 11, the other session: grazing through shoals (2026-12-20)

Agent observations from muted scripted browser and desktop play, screenshots and bots. No human playtest this round.

**First-time player.** Pale sparks travel with the orange swimmers. In the Emu Bay sequence the two halves peel away and the edible gold plankton hangs in the gap. The nearby hint tells you to circle back. See [the split](screens/86-graze-2.jpg) and [the trail](screens/86-graze-3.jpg).

**Spore player.** With a plant mouth I can aim along the shoal for a long trail or clip one edge and come around for the rest. A mixed mouth can also hunt. A meat-only mouth keeps the old view.

**Roguelite player.** Nine seconds to eat the trail, thirty before each swimmer feeds again. Spending a dash on food leaves less room to escape a hunter.

**Balance.** Measured before the concurrent hunter update landed. Twelve bot runs per setting before and after, using `node tools/tune.cjs 12 0:0 1:1 1:0`. Each cell gives wins out of twelve, mean deaths and minutes.

| Setting | Before | After |
| --- | --- | --- |
| Gentle, careless | 12 / 0.1 / 18.8 | 12 / 0.2 / 19.9 |
| Fair, careful | 8 / 4.8 / 15.9 | 10 / 4.6 / 24.1 |
| Fair, careless | 9 / 5.7 / 13.6 | 8 / 6.4 / 14.0 |

These small random samples cannot establish a change in difficulty. The bots do not deliberately line up grazing passes.

**Still weak.** Gentle remains nearly deathless. The nine shapes need individual measurements. Sound was muted. A human should try finding the trail without the hint.

**Checklist.** Same dash, Esc and saves. The walk now uses the species card's stop control to clear queued discoveries and places the called mate within contact range. Existing art reused, $0 spent.

**Verification.** Build and muted desktop play passed. The shoal tests passed 30 consecutive runs. `npm test` passed 68 of 69. The randomized difficulty test fell below its normal mortality floor, then passed unchanged in isolation at 0.00, 0.05 and 0.17 deaths per minute. The full muted walk ran at 61 fps and missed one controller click on New lineage. After synchronizing simulated button edges with gamepad polling, the screens section passed separately. The walk also allows the extra egg mutation and measures swimming in simulation time.

After merging round 10, the build and all 12 shoal and hunter fear tests passed together.
