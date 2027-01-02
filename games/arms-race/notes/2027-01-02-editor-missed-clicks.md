# The editor clicks the full walk missed under load

Card ef5391b9. On Jan 2 the full walk dragged three parts on, then missed
sizing the eye with the wheel and timed out on Copy.

**What the trace shows.** A wheel event reaches the page with a frame.
With the editor's frames held to 200 ms, the walk read the eye 120 ms
after the wheel and still saw size 1. When the wheel lands, the body
settles and the spine moves from 722,325 to 620,351. A spine position
read before that and clicked after it is empty water: nothing is picked
and Copy never shows. One late frame gives both misses. No overlay was
over the canvas, and the toolbar was clear of both parts.

The original failure left no trace, and eight undisturbed replays beside
other load did not miss. The late read and the moved spine were measured.
That the Jan 2 run hit that gap is the inference.

**The walk.** Same real mouse. Each action is now seen to land before
the next place is read, up to 10 seconds. A miss prints the cursor, what
lies under it, the hovered, picked and wanted part, the toolbar and the
last events (`tools/editprobe.cjs`). `--frame=200` makes the editor's
frames late on purpose.

**A bug in the game, found by the same trace.** A clicked part goes to
the end of the list, but the editor kept its old place as the hovered
one. Turning the wheel without moving the mouse sized another part and
spent DNA on it: spine clicked, plate grown. The part under the pointer
is now found again when the button comes up. The walk checks it.

**Checks.** Build and 459 tests passed. Walks at 200 and 400 ms frames
passed. The full walk took 131 captures at 60 fps with no page errors.

**Run it.** `node tools/walk.cjs <out> start --frame=200`
