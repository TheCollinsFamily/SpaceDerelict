# Crew round F5, 2026-12-23

**Newcomer.** In [the crossing](screens/f5-crossing.jpg) I can see who bit whom.
The upper Anomalocaris bit me. I bit the Olenoides. The lower Anomalocaris
looks just like the first one but has no pointer. The two lines make sense in
black and white, and I can still see my mouth and the water ahead.

**Genre veteran.** At 12 cm I can turn away from the hunter or risk another
bite to finish the trilobite. At [22 cm](screens/f5-reversal.jpg) I can turn on
the hunter itself. These are staged returns in tools/scars.cjs. The first bite
uses the actual mouth collision. The camera can now see both returns at once.

**Breaker.** Four scar tests passed. The layout test sends the hunter and prey
to the same patch of water, puts the player in the way, then tries a bystander,
a corner, a third sighting and a swimmer just off camera.

Still weak: if neither side is clear, a returning animal can go unnamed. A
third sighting can expire while the first two are visible. Memory lasts one body.

## Checks against the play conventions

- YES, both names and tips are clear of the player and controls in the crossing.
  The prey label slides left of the second hunter. The scar itself is still small.
- YES, in the muted desktop run the intro played and skipped. First DNA and card
  at 1 s, mate called at 18 s, editor at 23 s, eggs at 27 s. I saw the new spine
  above the body. Generation two, 24 kills, no deaths.
- YES, the muted walk reached Alum Shale at generation 23 and reported 60 fps
  and no page errors. In 08-hatched the brood and player are clear of the HUD.

Build passed. Existing paintings, $0 spent. Camera and captions only, no balance changes.

The full npm test run stalled. The limited rerun recorded 223 passes and a
narrator coverage failure before it stopped during the unlocked starts. After
rebasing onto 4f2f9caa, all four scar tests passed again. Narrator sentence
coverage now passes, but the voice bank still names missing or empty audio
files during the voice remake (follow-up 12f34f0b). No full-suite pass.
