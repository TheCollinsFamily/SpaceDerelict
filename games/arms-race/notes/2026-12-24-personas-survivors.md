# Crew round F6, 2026-12-24

**Newcomer.** In [the crossing](screens/f6-crossing.jpg) the upper Anomalocaris
bit me. The other is unmarked. My bite barely scratched the Olenoides, which
still has 97% health. The return pointer now tells me how much work is left.

**Genre veteran.** In [the next beat](screens/f6-late.jpg) a second trilobite
on my left gets its turn. That one healed. At [22 cm](screens/f6-reversal.jpg)
the original hunter flees. These are staged encounters. The first bite uses
mouth collision and the late arrival is a fixture with a copied scar.

**Breaker.** Six focused tests passed. I filled both slots for longer than
a whole reading, interrupted a pointer and tried a nearly dead swimmer
and a nearly healed one. Neither got a false death or full recovery.

## Checks against the play conventions

- YES, mouse steering through the desktop intro, DNA and first card at 1 s,
  mate called at 15 s, editor at 18 s, spine fitted, eggs at 21 s.
  Generation two, 23 kills, no deaths. See [editor](screens/50-desktop-editor.jpg).
- YES, the sea, player and progress bar stay visible under two simultaneous
  pointers. The side view and relatively small player remain deliberate departures
  from the overhead reference. No third caption covers the fight.
- YES, the [walk](screens/f6-walk.jpg) includes the diet picker, shoals, parts,
  draft, sea choices, extinction, collection and ending. Muted rerun at 60 fps
  with no page errors. The first walk and desktop start had timeouts under load.
  Both passed separately. Audio was muted throughout.
- Still weak. A swimmer can leave the frame before a free spot opens.
  If it stays close to the player it may never have room for its name.
  Touch and the land stage remain absent.

Build passed. No balance changes or new assets. $0 spent.

Full suite passed with `TRIP_THREADS=1 npm test` in 57.5 minutes after
the unrestricted run overloaded the machine. All 232 tests passed, none
skipped. Across the 200 counted runs, deaths per minute were 0.32 on Fair,
0.55 on Hard 3 and 0.67 on Hard 5.
