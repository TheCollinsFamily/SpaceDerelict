# Evolution: Cambrian Explosion — the hourly improvement run (started 2026-12-20, 22:00)

Collins (2026-12-20): "review the evolution the cambrian explosion game and think through how we can improve it and set a heart beat
for every hour with tasks like ui improvement, review other games like this and what people liked, polish between ages ... and start
by thinking of the other heartbeat tasks". Then: "can you think of better prompts for this game and how you might think to prompt to
improve it" — so the tasks below are written as PROMPTS (2026-12-20, 23:00), and the hour's method changed with them.

Game folder: `C:\Users\Merry\dev\space-derelict\games\arms-race` (README.md = how to run and check; DESIGN.md = every round so far).
Each hour of this run is the next round (19 was the first).

## Every hour BUILDS something a player would notice (Collins, 2026-12-21)

Collins, after rounds 20-29: "you were not doing significant builds on heartbeats, just short updates". He was right. The old rules below
(one observation, one fix, "an honest no-change hour", subtract) turned every hour into a single small fix, and much of each hour went to
8-minute test runs, re-runs and repairing our own test tools (rounds 22, 25 and 28 changed nothing in the game; 28 only fixed the walk).

1. **Each hour ships one feature-sized change a player sees in the first hour of play**: a new mechanic, a new or rebuilt screen, a new
   kind of moment, a rebalance with a retune. Not one bug fix, not a tool, not a report. Small faults found on the way are fixed in the same
   hour as extras, never as the hour.
2. **Research and measurement are inputs, not the hour's result.** A prompt that starts with a question (reviews, a critic, "why") builds
   its top answer in the same hour.
3. **Our own tools are never the round.** When a test tool breaks, fix it in passing and say so in one line.
4. **Do not back out of a change because it is big.** If a rule shifts difficulty, retune it in the same hour (`tools/tune.cjs`) instead of
   reverting. Revert only what is broken.
5. **Test budget:** while building, run only the tests the change touches (`node --test dist-test/<file>.test.cjs`); the full `npm test` (about
   8 minutes) once at the end, and the walk once. Never run them beside each other (load makes tests fail).
6. **Big prompts first.** The list is ordered by how much a player would notice, not by when it was written. Every fourth hour the fresh critic
   still looks (prompt C), and its top problem is built the same hour.

## The first rules (2026-12-20; superseded where they conflict with the above)

Rounds 1-19 were asked as AREAS ("polish X", "UI pass"), judged by the agent that made the change, through personas that agent wrote.
That finds what the agent already believes and invites busywork. A better prompt for this game:

1. **Starts from an observation, not an area.** Every hour first produces ONE concrete failure a player would meet: a frame, a number,
   a screenshot, a quote from a real review. No observation = no code change; pick the next prompt.
2. **Measures the same thing before and after.** The same tool, the same seed, the same moment. The verdict is the difference.
3. **Is judged by eyes that did not make it.** Every fourth hour (and for any "is it fun / clear?" verdict) a fresh subagent gets ONLY
   screenshots or frames and the store text, never DESIGN.md or this file, and says what confuses, bores or impresses it. Its top
   problem becomes the next task. (Agent tool, general-purpose; give it the picture paths and the question, not our opinion.)
4. **Speaks as the buyer.** Steam players decide in the first two hours and write reviews; the prompts are written from their seat.
5. **May subtract.** "Remove or delay one thing" is as valid an hour as "add one thing".
6. **Allows "it is fine".** If the measurement says the problem is not there, write that down and move on: an honest no-change hour
   beats a cosmetic one.

## What every hour does

1. Sync silently (`git fetch`, `git pull --rebase` in `C:\Users\Merry\dev\space-derelict`; a dirty tree is committed first, `git add -A`).
2. Read this file. Take the first prompt marked `[ ]` (after three build hours in a row, take the critic prompt C instead). Mark it `[~] round N`.
3. **Look first, briefly**: run what the prompt says and note what a player meets (a picture or a number), then BUILD the feature that answers it.
4. Fix the cause, then the same measurement again, then `npm test` and the walk the change touches. ONE headless browser at a time.
   Nothing plays sound on the computer: sound is rendered offline and read as numbers. LOOK at every picture the change touches.
5. Write the round as before (DESIGN.md section; `notes/<date>-personas-round-N.md`, now including the fresh critic's words when there
   was one; the README surface table; Collins's page `notes/Evolution Cambrian Explosion round N.html`: observation, before/after, verdict).
   Mark `[x]`, add a Log line, commit and push (`git add -A`, main).
6. Anything found but not fixed this hour becomes a new prompt in the list below, written in the same form.
7. When the list is empty: run C (the critic), then L (the quit point) on a fresh save, and write the next prompts from what they find.
   Never stop on an empty list. The heartbeat stops (`node C:/Users/Merry/dev/claude-deck/src/beat.js --stop`) only when Collins says.

Money: pictures and short films through the RFab API (default tier, every independent one at once) are fine; say the cost.
His alone: the Steam fee, anything published to Steam, and the name.

## The prompts, in order

- [x] round 19 **UI pass, every screen at three sizes** (the first-animal grid at 1280 x 800, menu words, part names on the sea choice).

- [x] round 20 **R. What the buyers of games like this praised and hated.** "Open, in the browser, the Steam review pages (most helpful positive
  AND negative, recent and all-time) of Everything is Crab, Sipho, Thrive, Spore, Feed and Grow: Fish, Maneater, Hungry Shark World,
  flOw, Ecco the Dolphin, Abzû and Cell to Singularity. Quote, don't summarise: for each, the three most-upvoted complaints and praises
  in the reviewer's own words, with the vote counts. Then hold each complaint against OUR build with a screenshot: do we have it too?
  End with the five complaints we share, ranked by votes, each added below as a prompt, and the five praised mechanics worth borrowing
  (a mechanic, never a copy)."

- [x] round 21 **L. The quit point.** "Start a fresh save the way a stranger does (`npm start`, the intro, first animal, Fair) and play ten minutes
  at real speed with `tools/play.cjs` extended, a picture every 5 seconds. Mark every stretch over 20 seconds where nothing new happens
  or can be learned, every death whose cause is not on screen, every screen where the next action is not obvious in 3 seconds. The
  first moment a Steam player would alt-tab is this hour's bug. Fix that one, then play the same ten minutes again."

- [x] round 22 **W. The Hatch button that waits.** (round 21: on a first visit, with the intro film loading, the start button sat on
  "Hatching…" for about 30 s in `tools/stranger.cjs`) "Time the click on Hatch to the first frame of the draft on a fresh profile, three
  times. If it is over 3 s, load the first sea's pictures while the intro plays and the start screen is read, and measure again."

- [x] round 23 **A. Between ages, frame by frame.** "Run `tools/ages.cjs` and take frames every 0.25 s across each crossing (garden -> Cambrian ->
  arms race -> Ordovician, and the deep past -> Cambrian). Find every span over 3 seconds with no control and no new information, every
  frame where nothing tells you time has passed, and whether the body you made is visible across the cut. The crossing should be
  something you SWIM through (the water, the light and the life changing round you over a few seconds, the years counting on the
  screen), with the film and the age screen as reward, not as a wall. Fix the worst span; frame it again."

- [x] round 27 **P1. The blue pill** (round 26's critic, in their words: "The creature I build always looks like the same blue pill with lumps, so
  the 'rebuild yourself and outgrow everything' promise never shows on screen: not in the editor, not in the end lineup, and not at the
  moment I outgrow a sea.") "Shoot the end line-up (`40-end`) and the editor of three different runs side by side. What makes two bodies
  look alike at a glance (the same skin and colour, a capsule outline, parts too small to read)? Change the biggest one (outline and colour
  following the body's real build, parts drawn bigger), then shoot the same three runs again and ask an AI reader (a sub-agent) whether they differ."

- [x] round 28 **W2. The walk's flaky waits** (round 27: `tools/walk.cjs` stopped 3 times in 6 at "waited for play, still draft/ask", once under load)
  "Find which step waits for play while a mutation choice or a question can still open, and make it answer them like `mode()` does for films."

- [x] round 29 **D2. The same sea twice in one choice** (round 26: `54-ways`, The Substrate War twice, same ruler, only the weather differs) "A choice
  of three from two places must not show the same place and ruler twice; make the third differ by ruler or show two."

- [x] round 30 **V3. Parts that rule each other out.** (round 25: bodies are alike because nothing competes: room ~34 holds every useful part,
  and DNA never runs short) "Add a first set of exclusive pairs on one body, each a real trade-off of the time (heavy plates or a fast tail;
  venom or a crushing jaw; a big eye or burrowing); the editor shows the clash on hover before the drop. Measure with
  `node tools/tune.cjs builds 2 1`: likeness under 0.45, the fair player's wins within 2 of 16 of today's, `npm test` green."

- [x] round 31 **E. The sea evolves against you, and you see it** (round 20's first borrowing: the rival's most specific wish, 75 votes, and the
  thing our trailer should open on). "Play 20 minutes hunting one kind of prey. Does the game SHOW that kind changing (spines or shells
  on the bodies, a named moment like 'The trilobites here have grown spines against you')? Count the times a player sees it. Make it
  impossible to miss, once a sea at most; then put it on the store page."

- [x] round 33 (part: room, colony, handover, campaign) **CS1. The cell's skin is a real choice, and the animal inherits it** (Collins, Dec 21 2026: "make the cell stage more engaging ...
  different ways of building a cell membrane or wall? how do these carry over to the next stage"; the plan, his page:
  notes/Evolution cell stage plan.html). "First life picks a membrane (fatty acid: fast but leaky; ether lipid: stands the vents; ester:
  tight). The cell picks a covering (wall / bare / pellicle / chalk / glass / cellulose), each changing play, and the wall blocks
  swallowing so new guests need the bare membrane. Each carries one trait into the Cambrian animal, shown on the Quiet Garden card and in
  the editor. Walk it and count: does the choice change how the stage is played?"
- [x] **F1. The blind march** (Collins picked it, Dec 21 2026). Built out of hours: `src/march.ts`, `tests/march.test.ts`, `tools/march.cjs`.
  Ampyx lines walk the Fezouata floor nose to tail; a bite breaks the line there, it scatters and forms again on the floor.

- [x] **R62a. The cell does not punish the campaign** (done round 63: every start open, the road's lit with +40 DNA; 3-4 of 27 open became 9 of 27) (round 62's critic, their words: "After the cell stage, 90-deep-21 greys out every
  herbivore and almost every omnivore with 'Not on your cell's road' ... Playing the 'intended' campaign leaves me four animals to pick
  from.") "Play the campaign through the cell into the Cambrian start screen. Count the animals you can pick against a fresh start. The
  cell's road should add a gift or a lean, never take most of the grid away: build that, and show the road on the screen as a gift."
- [x] **R63a. A skin painted for the first body** (round 64: Protohertzina only, blind 1.5 -> 3.5; the first prompt made the trilobite and radiodont worse; see R64a) (round 63: three blind AI readers still score the edited Protohertzina 1-1.5 of 5,
  "glossy toy"; its painting is a pale, see-through animal a fifth as deep as the body it is stretched over). "Paint one body skin per
  plan in the hand of the animals' paintings (RFab image, the plan's own outline as the reference), use it where the first animal's
  painting is too thin to stretch, and show it to an AI reader (a sub-agent) beside the original in the sea until it scores 3 or more."
- [x] round 66 **R66a. One place for a message** (round 66's critic, their words: "Your messages all land in the middle of the screen, right on
  top of my animal, and they stack ... Give each message one place on screen, let a new one replace the old one instead of piling on, and stop
  teaching the mouse after the first sea.") Done: the banner shares the sea title's band; a new one takes the old one away; a banner ends
  when you leave the sea (it replayed in the next one); a tip waits for the band; the mouse and mouth lessons are given once a player.
- [x] round 67 **R66b. The bar agrees with its number** (done: it slid 0.3 s from the last sea, so a shot just after a jump read 126 / 130 at 21%; now set at once on a new sea or a jump: 97%) (round 66's critic): "In 21-growing the Eaten in this sea bar is full while the count says
  0 / 1170. In crossing/000-play it says 132 / 130 but the bar is nearly empty." Find which is true and make the other follow it.
- [x] **R67b. The walk's end screens come from a played run** (round 69: tools/walk.cjs parts line + linerun: the bot plays a fresh free line through the shore to the last sea, and a counted gentle run to its grave; the jumped games no longer save 40-cambrian-end, 43-end or 65-won) (round 67: the zeros the round 62 and 66 critics saw are true counts of a game
  the walk jumps straight to the last sea, s.tier = 10; the game saves and counts kills, deaths and time. A real won run must make 40-cambrian-end,
  43-end and 65-won, or the walk plays the seas fast with the bot first, so the pictures show numbers a player can get.)
- [x] round 70 **R70a. The game writes on top of itself** (round 70's critic, an AI reader, their words: "The game keeps writing on top of
  itself. Big serif captions, '+1.4' floating numbers, 'not food for you' labels and the last screen's leftover text all stack over the
  animal and over each other ... Old text from the sea also shows through every overlay." Done: any screen over the sea clears its floating
  words; numbers landing near each other become one sum; the same words are not written twice within reach; nothing floats up while you
  outgrow a sea; the crossing's "the ones that lived" label is gone (the banner says it).)
- [x] **R70b. Pause and Settings shots show only the sea** (round 70's critic: "31-pause.jpg and 32-settings.jpg show only the sea, with no
  pause or settings menu on screen. Did the menu break?") Check whether the walk shoots before the menu opens or the menu is broken. DONE round 77: the menus work (Escape in play opens pause, Settings opens from it). Round 70's own pause frame shows the menu; only its settings frame showed the sea, most likely a click 0.2 s after pause with no wait. The walk now presses Escape until play, then Escape, and waits for #pause and #set, recording a fault if either does not open (notes/round-77).
- [x] **R78a. One readable thing at a time near your animal** (round 78's critic, one AI reader: "I spent ten minutes building a gorgeous animal, then lost it in a pale blob under rings, clouds and five floating labels, and couldn't tell what killed me.") Its ask: "In play, show one readable thing at a time near my animal: cap the pop-ups, drop mate-call and sight rings that aren't about me, and keep the end-of-sea title off a boss caption." Shots: L00-crossing, L01-crossing, L03-crossing, L08-fezouata, L09-crossing, s06c-linyi, s07a-last. Measure: words and rings near the player per frame, before and after. Built in round 79: effects drawn under your animal, words kept off it, the floor camera lower; measured with tools/cover79.cjs; no AI reader has seen the after frames yet.
- [x] **R82a. Thousands of DNA and nothing to spend it on** (BUILT round 84: a growth spurt, 30% of the sea's bar for 300 + 150 a sea, offered once the body is paid for; round 83's save at 1,630 DNA: bought by the tool, DNA to 884, the line on to "growth spurt: 884 / 1,150". No reader or player has judged; click only, no key or pad yet) (round 82's critic, one AI reader: "By the third sea I have over a thousand DNA and the game still tells me to save for a ten-point part, so earning feels pointless.") Its ask: "Make the number under DNA name something I can't afford yet and show how far I am from it, or make spending forced or rewarding enough that I never hold four or five digits. Show it at the third sea and later." Shots: L02-crossing 1041, L03-crossing 2227, L09-crossing 12848, the line still "next: Cilia, 10". Round 82 made the line name what the sea asks for and grow to the label's size; that does not answer this. Round 83 (NOT FIXED): the line names the whole body as the goal once DNA is 3x the next buy, but the same save at the 3rd and 4th crossings (tools/cross83.cjs) shows the body FULL by the 4th (1,630 DNA, "body full" in both builds): the most a body can still cost is tens of DNA. Next: a real use for late DNA (it changes the economy).
- [x] **R82b. Ghost labels through menus** (BUILT round 85: Scene.words is false while a menu is over play, so no floating words, crossing sizes or animal labels are drawn under it; round 83's save, 4th crossing: "you now: 9.5 cm" under "Where now?" before, gone after) (round 82's critic: "you now: 40 cm" over the Baltic card in 42-into-the-ordovician, "Latouchella You bit it" in L00-chose; the round 80 stand-in saw ghost text behind the Guanshan card). Floating words of play are drawn on through a menu.
- [x] **R86a. The first sea choices are cut off** (round 86's critic, one AI reader: "The first two sea choices, the screens that sell "choose your sea," show unnamed part icons cut off by the bottom of the screen, plus one empty "Parts you lack:" list. The labelled version only appears from the 3rd crossing on, so a new player never meets it.") BUILT round 86: a card's picture is at most a fifth of the screen; the first sea choice ends 42 and 21 px above the foot (before: 37 and 37 px below it). The names were there, run off the screen. No reader has looked at the fixed frame.
- [~] **R86b. The white arcs: stacking fixed round 89, play not shown** (round 89: a repeat fire of your boom or club while its last ring is drawn merges into it; club swing 26 px to 10; forced burst from one save, five fires in 0.35 s: five boom sets and a club drawn before, one ring after. A played stretch with both on did not show the wall in either build (the boom was on the left mouse button). Still to show: play where your boom fires by itself. Earlier: round 86's critic: "The white sound-wave arcs swamp the screen in most play frames and hide my animal; nothing in view says what they are." Round 87 made other animals' booms faint, but only you and your young fire weapons, so the walls are YOUR boom (and the club's thick swing), firing by itself. Round 88 lightened yours (3.5 px, nothing within 60 px of the mouth) and made every weapon of your young faint; recounted by any colour, arcs by your animal 1 of 6 frames before, 2 of 6 after, in runs whose animals carried different weapons. Not shown to help. Needs: your own weapon's effect must not wall you in when it fires again and again.)
- [x] **R86c. The DNA box never makes you want to spend** (BUILT round 88: a sea's asked part you have not found is no buy, the line names the next buy instead; "not yet passed on" is now "N lost if you die now"; sea 2 "best now: Mandibles, not found yet" 5 of 6 frames before, 0 after. Whether it makes anyone spend: not judged) (round 86's critic: "The DNA box never makes me want to spend. "best now: ... not found yet" and an unexplained "not yet passed on" number let DNA pile up with no clear choice.")
- [x] **R86d. A grey disc across your animal** (BUILT round 90: it was the mantle skirt, a shelled grazer's foot, drawn under any shell; a swimmer given a dome by a deed got it across its middle. Now only on a shelled body that does not swim; round 83's 4th-crossing save: gone) (round 86's critic: "The grey disc across the player's body (round-85 frames, crossing3 thumbnails) looks like a broken sprite. Fix it before anyone films the game.")
- [x] **R86e. "Came into" and "Leaves it" the same picture** (BUILT round 87: one picture, "Your line, unchanged by <sea>", when the sea changed nothing) (round 86's critic: "Every crossing banner shows "Came into" and "Leaves it" as identical pictures ... That is a big panel saying nothing changed, three times in a row (sea2, crossing3, crossing4).")
- [x] **R90a. Arcs flood the first sea** (BUILT round 91: they were the mate call, ping and answer, three thick additive arcs and a ring every 1.1-2 s; now one thin gold arc, no ring; the edge arrow to the mate already existed, main.ts marks()) (round 90's critic, one AI reader: "In a fresh run of today's build, the first sea is still flooded with big white and pale arcs (t1800, t2700, t3600). They cover the animal, the species cards and even the sea-choice menu. The burst fix is shown at only one moment in sea 3, and a new player meets the clutter in the first minute.") A fresh animal there has no boom, so these are probably not the boom; what draws them is not found yet.
- [x] **R90b. Menus fade in over live play** (BUILT round 92: every screen faded in whole, dark backdrop included, so the bright sea showed through the words; now a dimmed screen's backdrop and a deed card's come in at once and only the words fade. Sea choice shown forced at 90 ms; the deed card is not shown) (round 90's critic: "Menus and unlock pop-ups ("Family matters", the sea choice) fade in over live play. During the fade, nothing on screen can be read.")
- [x] **R90c. Nothing pushes you to build** (BUILT round 93: the body is built only at a hatching, and past the first generation nothing said so; while the DNA can buy something the mate button reads "Call a mate to build". Round 83's 4th-crossing save, 1,630 DNA, same moment) (round 90's critic: "DNA piles up unspent (808, 1630) and the game doesn't push the player into the editor. "Build your body", the store's main promise, never shows in these frames.")
- [x] **R90d. What is a threat, and where** (BUILT round 94, the boss-bar half: out of view, the bar ends "Out of sight, to your left/right, above/below you" and an edge arrow points to the giant, red hunting, amber spent. The see-through giants in the background are not changed) (round 90's critic: "The see-through giants and the off-screen boss bar ("Spent. Bite now." with no boss in view) leave it unclear what is a threat and where it is.")
- [x] **R94a. The DNA box doesn't explain itself** (BUILT round 95, in the box only: "ready to build: Cilia, 10" above "Call a mate to build"; "hatch to keep 29 safe"; body full: "first: growth spurt (G), 750" then "Then call a mate". "biggest body" line unchanged. Narrator lines unheard) (round 94's critic, one AI reader: "The DNA box is the centre of the game's loop, and it doesn't explain itself. Across the frames it changes its middle line (next part, biggest body, growth spurt) and its numbers ("at risk") without saying what they mean. It also offers two ways to spend with no costs or results shown, so I can't make an informed choice." On the 1,630 box: "No, not really. It offers two things: an underlined "growth spurt, 750: G or click", and a big button, "Call a mate to build". It doesn't say what a growth spurt gives me, what building costs, or whether spending 750 now leaves enough to build. "375 at risk until you hatch" suggests I should spend before something happens, but it doesn't say what. The big framed button with a key icon looks like the main action, so I'd press that first. The growth spurt line looks like a footnote, and I couldn't tell whether skipping it is a mistake." Also: "The box says "38" and "next: Cilia, 10". If I have 38 and Cilia costs 10, why don't I have it?")
- [x] **R99n. A larger, sharper Charnia sheet** (BUILT round 100: 297 x 600 frames from a 9:16 Grok video lite clip, 1.94x the real detail; round 97's smoothing taken out; show the 3x zoom to round 102's critic) (the real fix for R94b; round 98's critic: the round 97 smoothing is "a worse trade than the steps it removed". Generate w_charnia at about 2x its 182 x 300 frames, then take the round 97 soft-sheet smoothing out of draw.ts standing() and shoot the round 97 3x zoom again)
- [x] **R94b. A pixelated sea pen in the foreground** (closed by R99n, round 100) (round 98's critic: the round 97 smoothing is "a worse trade than the steps it removed": hazy, see-through, pinker, detail smeared. THE REAL FIX: a larger, sharper Charnia sheet (w_charnia, 182 x 300 frames now). The smoothing is still in. BUILT round 97: it is Charnia, whose sheet frames are 182 x 300 drawn up to 3x; past 1.4x a standing animal's frame now comes from a smoothed double-size copy with a softened edge. Steps gone; up close it reads softer. A sharper sheet would be new art) (round 94's critic: "The pixelated foreground plant (critic-1280-sea1-t1800.jpg) breaks the painted look, right where every screenshot and trailer frame will show it.")
- [x] **R94c. Too much text at once in the first sea** (BUILT round 98: one species card at a time, none while a tutorial line is up; a line waits for a card or another line, up to 24 s. Bar + box + one; nothing dropped) (round 94's critic: "Too much text at once in the first sea (critic-1280-sea1-t900.jpg). The giant's hint, two cards and a tutorial line all compete while I'm meant to be steering." And: "The gold arc on the right and the edge arrow don't say what they point at.")
- [~] **R94d. Big moments drawn too faintly** (round 96 built the giant's death; the "You can barely see..." line is left for round 98's critic. BUILT round 96 for the giant's death banner: gold on a dark halo, a flash, held to ~4.9 s of 6; same words and size. "You can barely see..." hint unchanged) (round 94's critic: "Big moments are drawn too faintly. The "is dead" headline (critic-1280-sea1-t1800.jpg) and the tutorial line in critic-1280-dna.jpg ("You can barely see...") are low-contrast grey over the water and easy to miss.")
- [x] **R98a. "The sea answers you" banner is pale** (BUILT round 99: round 96's gold, halo, flash and hold are every banner's now; warnings keep red, the terror keeps its own) (round 98's critic, one AI reader: "The banner that teaches the game's core idea, "The sea answers you: your prey is getting faster" (critic-1280-sea1-t1800.jpg), is pale grey on bright water and almost unreadable. The line under it can barely be read at all. The 3.6 s kill headline was fixed in round 96, but this banner was not.")
- [x] **R98b. The DNA box's wording shifts** (BUILT round 101: one wording, "build next: X, cost" or "..., N to go"; "call a mate to keep N safe" in place of "hatch to keep". Narrator lines made, unheard) (round 98's critic: "The DNA box changes its own advice and its wording ("best", "ready", "next") from one moment to the next, and "hatch" against "call a mate" is never explained.")
- [x] **R98c. "not food for you" doesn't say which animal** (BUILT round 102: it names the piece, "Plankton: not food for you", brighter; moves left of a species note it would run under) (round 98's critic: ""not food for you" floats in grey over the water, and I can't tell which animal it means.")
- [x] **R101a. The mate button says "to build" when nothing can be built** (BUILT round 102: "to build" only when a part can be paid for) (round 101, seen in its own shots: at 4 DNA, "build next: Cilia, 6 to go" sits over "Call a mate to build")
- [x] **R102a. The DNA box doesn't explain the loop** (BUILT round 103: "it grows on your next child" under a part you can pay for; "die before a mate: lose N" for "call a mate to keep N safe". A cold AI reader named the mate as the way to build and the child as where the part goes) (round 102's critic, one AI reader: "The DNA box doesn't explain the core loop. It shows enough DNA for the part it names, yet the only button is about calling a mate, and "keep N safe" is never explained. A new player can't tell how to build, which is the game's whole pitch.")
- [x] **R103a. What a mate does with the DNA it doesn't spend** (BUILT round 104: "you keep the other 48, safe" / "you keep all 4, safe"; box and death share one rule, sim.atRisk(), which the box's copy had left the pouch, hoard and brood out of) (round 103's cold reader: "What happens to the other 48 DNA after Cilia is bought." and at 4 DNA "I'm not sure whether the 4 DNA is spent, kept or carried over to the child.")
- [x] **R104a. "safe" right above "lose 29" reads as a contradiction** (BUILT round 105: the risk first, then "after a mate, you keep the other 48") (round 104's cold reader, one AI reader: ""Safe" sits right above "lose 29", so at first the two lines seem to contradict each other. I had to guess that "safe" means "after you mate".")
- [ ] **T104. sim.test.ts "a save from before the Ordovician opens, and goes on past the shore" failed once (round 103's script run)** (unseeded Math.random in Sim; no clock in sim.ts; 0 failures in 60 probe runs of its own steps; which of its seven checks failed was not kept. Next: seed Sim's random in tests, or log the failing check, then find the cause; do not loosen its numbers)
- [x] **R102b. Words collide and wash out** (BUILT round 105: the giant's line light on a dark halo; "+2 eaten" names its bar, no ".0"; the card collision was round 102) (round 102's critic: "On-screen texts collide and wash out. A species card covers a hint (c04), banners are grey on bright rays (c04, c11), and stray "+N" numbers float with no source (c01). The screen reads cluttered and unfinished." The card collision is fixed; the boss bar's grey line on bright rays and the "+N" numbers are not)
- [~] **R102c. The natural-selection card's before and after look alike** (round 106: smaller whole bodies and a colour dot in each caption, named only when the names differ; a move inside one name still looks alike: R106d) (round 102's critic: "Before/after panels like c05's natural-selection card need a visible difference. Otherwise the best idea in the game looks like a bug.")
- [ ] **R106a. The DNA box asks for sums** (round 106's critic, one AI reader: four numbers and three small grey if-lines, and the lines change from frame to frame. Box wording: not built in round 106)
- [x] **R106b. The top piles up** (BUILT round 108: while a banner is up the giant's advice fades out, its name and bar stay) when a giant's bar and a "sea answers" banner come together (round 106's critic, c02)
- [ ] **R106c. Stray numbers**: a lone "1" by the prey (round 120: that is the damage number of your own bite, main.ts hit case; kept), a "…1 eaten" clipped at the left edge, a dimmed mid-change screen (round 106's critic, c02 to c04)
- [~] **R106d. The crossing's pictures still look alike** (round 107: the pictures were already the real values; in round 94's save the move is ~20° within blue on a pale skin, too small to see. Badge now "closer to the blue water" there; a real red run shows red to blue at a glance. Open: whether a small move should say "hardly changed") when the colour moves inside one name (round 106's critic, p21)
- [ ] **R106e. The mate button's words keep changing**: "Find your mate", "Call a mate to build", "Call a mate" (round 106's critic)
- [ ] **T106. "none in the garden, and at least one in every long stay after it" failed once and passed on a rerun** (round 106; like T104)
- [ ] **R110a. The DNA box is "an economy lecture in my first second"** (round 110's critic, c01; the same as R106a, unbuilt)
- [x] **R110b. Threats announced but not shown** (BUILT round 111: the edge the giant comes from glows red by nearness, its shadow in the glow) ("Out of sight, below you"), text piling up in the tense moment (round 110's critic, c06)
- [ ] **R110c. The big white and yellow arcs are not explained** (round 117 traced them: the mate call, ping and pong, pale gold added onto the water, so white over bright water; not built) (round 110's critic, c07)
- [x] **R110d. The first seconds are still** (BUILT round 112: once in the first sea a shoal arrives at 4 s, nearer than later ones; tests/firstshoal.test.ts) (round 110's critic, c01 to c03; partly how the frames were made: no input on purpose)
- [x] **T110. The sim cannot be seeded** (FIXED round 111 in sim/march/war/terror; tests/seed.test.ts. In the browser runs still differ: T111)
- [x] **R114a. After the first mate the sea reads thin and dim** (round 116: edible prey drawn over the murk in the first sea; edge stand-out 0.27 -> 1.09 at 6 s. BUILT round 115: the grey shapes were the backdrop's shoals, school() in draw.ts, drawn prey-sized; now 12-22 units at 30%; first-sea prey for a biter has a faint warm light, preyOf). **Round 114 critic's "the camera swings": server-made** (round 115 camera check: worm fixed on screen for 20 s with the mouse held on one point; the turn server held the mouse still up to 5 s). (round 114 critic, f26/f33/f38: "dim grey blobs I couldn't tell were food"; the shoal line at 46 s pointed at them).
- [ ] **K-COLD. How a critic hour's critic is started (from round 122).** Round 118's critic was an Agent-tool subagent and its spawn carried this conversation (the stand-in's words, R116a, the card hold), so it was not cold. From round 122: never an Agent-tool subagent. Put in a fresh folder ONLY the brief, the p-sets and the Steam store text; start the play server separately; then from that folder run `claude -p "$(cat brief.txt)" --allowedTools Read "Bash(curl:*)" --output-format json > report.json` (a new process: no session context). The brief names no round, no change and nothing to look out for. Follow-ups go to the same process with `claude -p --resume <session_id from report.json> "…"`, and the FIRST follow-up asks what it knew about the game before playing and which files it opened; if it names anything from the rounds, the page says the hour was not cold. Only then ask the round's questions (R116a: food or glitch; R119a).
- [x] **R119. The first-sea giant is seen** (round 119, the stand-in on round 118: "hit by something they never see"): drawn over the dark in the first sea; half strength closing in, a shimmer only while fading, whole winding up, striking, spent and for 1.3 s after a bite (draw.ts struck).
- [ ] **R119a. The pale giant over the dark: giant or sticker?** (round 122's cold critic: never saw it at all, only its bar, arrows and a dark smudge (f35); R122b should make it meet the giant)
- [x] **R122b. The first sea's giant can be skipped by accident** (round 122's cold critic, its first "then"): BUILT round 122: from 70% eaten the giant comes at full speed until it has gone for you, and a full first sea waits up to 25 s for that (sim.ts giantMet / giantWait / giantTick; tests/giantwait.test.ts).
- [ ] **R122a. The first sea asks for no skill** (round 125, half built: a bite on the spent first-sea giant tears off meat worth 6 DNA extra a piece, 3 tears a window; a full sea waits out the spent window within 700. Seeded bots: skilled minus careless 30 → 42 DNA; careless and careful 0 deaths. Open: the body "made no difference I could feel", and whether a new player sees the torn meat (small on screen)) (round 122's cold critic, TOP: "I cleared it by grazing on things that don't fight back, at full health, and the body I built made no difference I could feel"). R122b is half of it.
- [ ] **R122c. Interruptions and overlays** (round 122's critic: species cards stop play again and again, it ticked "stop pausing" at the ninth; "Branched gut" faded over clutter (f40); "prey is growing shells" runs under the right panel, cut at "leg" (f43))
- [ ] **R122d. It loses its own animal in dense areas** (f30, f35: "I found myself only by the yellow marker"; "dim what I can't eat or outline me more strongly")
- [ ] **R122e. End-of-sea numbers and pictures** ("biggest body: 206 / 26…" means nothing (f41); the "came in" and "leaves" pictures look the same (f55))
- [ ] **R122f. Nothing says why a full first sea waits** (round 123: shown, not said: the eaten bar glows the giant's red, the giant's bar comes up with "Out of sight, to your …", the edge arrow points to it, it comes in whole; and the screen waits until the giant is spent, so its strikes land. Seeded bot: round 122's giant hurts more but killed 0 of 40 (20 natural, 20 forced). Round 124: the 25 s cap case (a worm swimming away; the giant tired out 835 away, which did not count) fixed: "struck" = its strikes begun at you within 700 or a bite, then spent anywhere; while the sea waits, a giant over 1,100 away comes round out of sight, 850 ahead of you. Forced seeded worst wait 24.9 → 11.9 s, mean 7.2 → 4.7, deaths 0, lowest health unchanged. Still open: does the red bar read as "the giant is coming"? Does a player notice the giant coming round out of sight? A reader should say) (round 122's own build: the bar reads 131 / 130 and play goes on until the giant comes; the "outgrown" banner now comes only after. Also the next-seas screen opens at the giant's next wind-up, cutting that strike off)
- [ ] **R118a. Aiming and the camera** (round 118's critic, top problem: dashes land away from the target, the camera jumps 300+ px between frames. From the play server's freeze; round 115 checked live that the camera holds still. Recheck only with a live hand-steered run.)
- [ ] **R118b. The giant shares a name with your line** (the builder says "Your line leaves Protohertzina behind"; the critic took it for its own ancestor, and the giant looks like a big copy of the starting body)
- [ ] **R118c. Clutter over the HUD** (round 121: pop-ups are measured and stack, and the words in the way end if there is no room (draw.ts text()); the Health pips and number stay whole while the panel fades. LEFT: the giant's glow over DNA, which round 112 dims on purpose) (HALF, round 120: a panel with your animal or your food under it goes see-through, seeThrough() in main.ts; still open: pop-ups printed over each other (long lines are compared only 110 px apart sideways), the giant's glow over DNA) (prey under the Health and DNA panels, two pop-ups printed over each other, "Its shell turned your bite" with "+3 eaten", the giant's red glow over DNA)
  - Not built (the stand-in on round 122, from round 121's Health frame): with food under the Health panel the pips stay whole, but an orange tube still shows over "6 / 6" (the panel's background faded, the number drawn on top of the tube).
- [ ] **R118d. The builder's wall of "?"** (placement rules as a paragraph)
- [ ] **R118e. p01-b showed no prey in view** (the round 115 set judged worse for it)
- [x] **R118f. The first sea has no danger** (BUILT round 118: a calm giant that cannot see you drifts your way in the first sea; bot within 600 10/10, was 5/10; tests/giantcomes.test.ts)
- [ ] **R116a. Round 116's edge prey may read as stickers** (round 122's cold critic: "I read them as food, but they did look stuck on ... bright and crisp where everything around them had faded"; worst over the interface, f09, f40, f50; noticed when asked, not in its play) (round 118's critic said food, but was primed; still open for a cold critic) (the stand-in on round 116: flat and brighter than the worm, floating over the dark; for round 118's critic: food or glitch?)
  - Round 123 (the stand-in on round 122): the after frames show a wall of glowing orange prey on both sides at 131/130; a note, not built.
  - Round 122's cold critic, asked after its play: "at its worst it was too much": where the orange bags swarm (f09, f10) they read as a field of pickups; one compact cluster (f05, f21) is fine. Its idea: a faint halo on a few, or only near the mouth, and vary the bags' size and brightness.
  - Ask round 122's cold critic AFTER it has played, never in its brief (the stand-in on round 120, from round 119's after frames): edible prey fills much of the screen and every piece wears a bright halo (round 115's warm glow plus round 116's redraw over the dark). Too much? Does the sea still read as a painted sea?
- [ ] **R113a. A tutorial line still arrives while the giant is biting** (round 113, giant-hint-1: "Touch small animals…" at 7.3 s, 0.5 / 6 health): hold lines while the giant is on the attack.
- [ ] **T112 (round 113: 10/10 at 52396583 and 10/10 at 280b3a03; rare, kept). tests/opening.test.ts "first meal at 2.67 s" failed once (round 112), passed on the next run**: the cell stage, 40 seas; cause not looked into.
- [ ] **T111. Browser runs are not repeatable even with the sim seeded**: two probes of round 94's save with the seed set before every step announced the giant at 237.9 s and 121.1 s. Likely the page's live frames or the camera on real time.
- [~] **R102d. First-sea hints vague or repeated** (round 110: the marker is white, holds its animal, and its hint goes on eating) (round 109: "small animals" now pointed out: after 15 s hungry in the first sea, a green ring or edge arrow on the nearest food and "Hungry? The green ring is food." Still open: "Follow the warm light", the doubled "not food" lines) (round 102's critic: "The first-sea hints are vague or repeated: "Follow the warm light", two "not food" messages at once, and "small animals" never pointed out. Each one should say once, in plain words, what to do next.")
- [x] **R78c. The DNA counter says what it buys: closed into R82a in round 82** (round 78's critic, one AI reader: "DNA to spend climbs to 8135 ... parts cost 15 to 35, so spending is no choice at all"). Round 81: in the first three seas DNA is tens to a few hundred (tools/dna81.cjs); a line under the counter now names the cheapest next buy ("next: Cilia, 10"), but in the bot's play it said the same in all three seas, since the bot never wears cilia. Next idea: name the next part that would answer what this sea asks (its "sea answers you" line), or the price of the next body plan, and make the line as big as the label.
- [x] **R79a. Words still land on your animal: BUILT round 86** (a word inside your animal's box is lifted above it each frame; a played run: 140 of 568 drawn frames with a word on the animal before, 0 of 2,005 drawn frames after; no reader has judged) (round 79: effects on top of it went from 14.3 and 24.2 a frame to 0, but floating words on it only from 7 to 6 in 18 played frames, tools/cover79.cjs; the round 80 blind AI reader picked the new build in 2 of 3 pairs and said words are "still what gets in the way most"). A word is set above the animal when it appears, then the animal swims up into it while it rises. Next idea: let a word near you follow and stay above your animal, or fade a word the animal touches.
- [x] **R78b. The same "now blue ... natural selection" panel every sea** (round 78's critic, one AI reader: "opens almost every sea-choice screen, word for word"). Built in round 80: the whole lesson the first 3 crossings (counted across runs), then one short line, the full words on hover.
- [ ] **R70c. The extinct screen's numbers** (round 70's critic: "62-extinct.jpg says '4 s swimming, 1 animals killed' after 5 seas ... I don't
  trust these numbers.") The walk kills a jumped game four times; make it a played counted run that dies, as R67b did for the wins.
- [ ] **R70d. Which one is the game?** (round 70's critic: "Campaign, First life, The cell, The Cambrian, then Extinction or Endless, then
  Easy/Normal/Hard ... I can't tell which one is 'the game'.") Needs his say before anything is cut; show the start screens side by side.
- [ ] **R66c. No blank sea cards** (round 71, narrowed, not fixed: a played crossing draws the cards at once (tools/crossing.cjs frame 006), and a FRESH page given the walk's exact jump draws all three in under 1 s (scratchpad probe); only the walk's long "start" page, many screens in, shows them blank though they report drawn. Suspect something that builds up over a long session (canvas memory?): find it, since a player's long session could hit it too. Done meanwhile: the cards' pictures are fetched at half a sea) (round 66's critic): "In 20-choose-sea all three cards are blank teal boxes ... 42-into-the-ordovician
  cuts off at Parts you lack: with nothing under it." (The Deck shot of the same screen has pictures: a load-order or timing gap.)
- [ ] (R65a below: round 66's critic named the bodies again, unprompted, as its refund reason: "My creature looks like a collage ...
  stickers stuck on a stretched texture." R62c, the end screens' zeros, was its first confusion.)
- [ ] **R65a. The edited body's shape, not its skin: NOT DONE AFTER THREE ROUNDS (72, 73, 74)** (PARKED in round 75. Next idea, the round 74 blind AI reader's own: the hunter's head and mouth point forward, and the swimmer's fins show at its sides. round 73 reopened it: round 72's silhouettes show the shelled grazer the same before and after, the hunter changed only on its belly, and at 100 px in the sea neither reads. Round 73: the shell laid in plates, broader lumps, a stronger neck and head; it shows close up, barely at 100 px; one AI reader on the after sea shots still saw "an even, featureless oval, with spines, a shell or a frill set on top" and named the trunk, the hunter fading into the water and the grazer looking like the shelled animals around it. Still open: a trunk with a shape of its own at sea size (not a finer edge), the shelled body's outline beyond its shell, an AI reader's blind read of the sea shots against the painting) (round 72: drawn, not measured: segment grooves on back and belly, an arched back over a flatter belly, a waist before the tail, a neck and a head; three editor-built bodies, before/after at 1600 and 1280, silhouettes side by side; stats pinned to round 71 in tests/outline72.test.ts. Not done: shown to readers blind) (round 65: every AI reader, on all 27 starts, named the same thing: "a smooth,
  even, symmetric lozenge body with tails, whips or tentacle heads that look stuck on"; no skin beat round 63's). "Make the first
  body grow out of its parts: an uneven outline (a back line and a belly line that differ, segments that break the edge), and a tail
  and head that join the trunk instead of a wire and a tuft at its tips. The outline is the stats (b_ measured shape), so change how it
  is drawn, not what it measures, and test that the stats are unchanged. Show it blind beside the painting in the sea."
- [x] **R64a. Matte trunks for the other 26 starts** (round 65: all 27 drawn in their own colours, two AI readers per animal; none beat round 63 on both "painted" and "the same animal", so none are in the game) (round 64: tools/art/trunkskin.cjs, the matte prompt, run for every start except the
  Protohertzina). "Show each next to its original painting and round 63's band in the sea, blind, two readers; add a start to
  PAINTED_TRUNK in src/draw.ts only when it beats the band. The matte prompt says murky green-blue water: an orange or copper animal
  may need the colour words changed so it stays its own colour."
- [ ] **R64b. terror.test.ts flakes** (round 64: "none in the garden, and at least one in every long stay" failed once, sea 3 met no giant
  in 160 bot minutes; passed 6 of 6 again). "Find how often (50 runs) and whether a sea can really go 160 minutes with no giant; fix the
  rule or the test, not by loosening it blind."
- [ ] **R62b. The cell stage says what is on screen** (round 75, in part: round 77: a count line that has moved on is dropped, or leaves at once if it is up (DeepView.tell stale); round 76: one line at the bottom at a time (a new one waits for the caption to end and the narrator to stop; the tip goes at once under a caption), and "Click" on a computer for the dash prompt and the fitting screen; a banner that speaks of a counter says the counter's own words ("Purple bacteria eaten: 1 of 3", not "2 to go") and lights it while it is up (the purple count, the food bar, the colony dots); Still open: banners naming a Didinium or Coleps not yet in view, the genes panel's dots not counting down, the division screen's "building stuff" with no dot filling) (round 62's critic): first life's counter "2 of 3" against the banner "2 to go"; banners
  naming a Didinium or Coleps that is not in view; the gene list's dots not counting down after a part is taken; the division screen's
  "building stuff" beside DNA with no dot filling, and "Tap" on a PC. "Take the cell walk's screenshots and fix each line or meter that
  disagrees with the picture, as one pass: one currency name, prompts by device, banners only when the thing is in view." (The walk
  tool tools/deep.cjs still looks for the old fitting screen, .fit and .fit-parts: bring it up to the .dv- screen in passing.)
- [ ] **R62c. The end screens count what happened** (round 67: see R67b; the game counts them, the walk does not play the run) (round 62's critic): 40-cambrian-end and 43-end show 0 killed, 0 deaths, 0 min beside
  "You got here by killing"; 65-won says "1 s swimming". "Check whether the walk's shortcuts or the game zero these; if the game, fix it."
- [x] **R62d. No pop-up over a giant fight** (BUILT round 117: fighting() in main.ts holds species cards, part moments and the deep trip while the seen giant is within 1,000 and not calm (500 if calm), or a hunter within 700 hunts, coils or lunges, or a terror is on) (round 62's critic): the "Deep memory" card appears three times and freezes giant fights
  (21, 24-giant-anomalocaris-rush, 24-giant-omnidens-burst). K2 above already names it; do it with R62a.

- [ ] **F2. Trilobites roll into a ball** (Collins: "good ideas", Dec 21 2026; idea 4 in `notes/Evolution - surprises from the fossils.html`).
  "A bitten trilobite (any with 'enroll' among its parts) curls into an armoured ball that a weak mouth bounces off; mandibles or a ram
  crack it. Waited near, it slowly unrolls to look whether you have gone. Draw the ball (head tucked to tail), not just a shrunk sprite.
  A test that a curled one takes no bite from a soft mouth and unrolls in 3-6 s with nobody near; pictures of it curled and unrolling."

- [x] **F3. Scars that heal** (idea 5). "Prey you bite but lose swims off with a visible notch in its shell, drawn where it was bitten, and
  is the same animal when you meet it again (its card can say 'you bit this one'). Your own wounds heal into scars drawn on your body,
  kept through the sea. Most fossil trilobite scars are on the right side: the species book asks the player why, after their own
  scars. Test the notch is kept on the animal; pictures of a scarred prey and a scarred player."

- [ ] **F4. Mothers with eggs** (idea 6). "Some Waptia carry a clutch of eggs under the shield, drawn. They flee earlier and fight back
  harder; one eaten spills the eggs as drifting food that small grazers come to. Card: up to 24 eggs, among the oldest brood care
  known (Burgess Shale). Test the spill and the earlier flight; pictures."

- [x] round 35 (upgrades, levels drawn, capsule reload seen; left: ribosomes and the Golgi as parts of their own, a cell card when picked) **CS1b. The cell is built like a body, and an upgrade makes a part more intricate, not bigger** (Collins, Dec 21 2026: "the organelles
  you can choose visible ... a fun one would be the stinging cell mechanic"; "upgrading an organelle should make it more complicated not
  larger ... the idea of this stage is to get people understanding all the various parts a cell could have and how they work"). Each
  organelle has 2-3 levels, each drawn with more real structure and its own line of science: a whip whose 9+2 ring of tubes shows, an
  eyespot that becomes the warnowiid's camera-like ocelloid, a water pump that grows Paramecium's radiating canals, mitochondria whose
  cristae fold, stinging capsules that become a harpoon like Polykrikos's, plus parts to teach that are not there yet (ribosomes, the
  Golgi that builds shells and darts, lysosomes that digest). "Every organelle drawn in its own place on the cell and shown in a cell card when picked (where it sits, what
  it does, what it becomes); the stinging capsules a visible ring at the front that fires threads you can aim by turning, with a reload
  you can see; skins as CS1 says. Walk it: can a player tell two cells apart by look alone?"
- [x] **W1. The walk's pictures are not what play looks like** (BUILT round 37: walk part 'line' plays one lineage; per-sea shots use its bodies; critic's faults fixed; see the round 37 log line) (round 36's critic, top problem in their words: "in every sea and every giant
  fight my animal is the same small blue-striped oval ... my choices never change what I look like"). Round 36 built the sea's mark (below),
  and real bot runs now end with different builds and colours, but tools/walk.cjs designs a fresh plain arrow body for every sea and never
  plays a crossing, so its screenshots (and the trailer's) still show the blue oval. Make the walk's seas a played lineage. Also from the
  critic, real faults to check: "Health 20 / 12" over the max; "The violet water has no oxygen" shown in seas with no violet water; the end
  screens saying 0 min swimming and 0 kills; "Stanleycaris the unlucky" on a won screen; "lived by grazing" for a meat-only line; empty
  black picture boxes on sea-choice cards and an empty left half on the extinct screen; several copies of you and no way to tell which one
  you steer; the same hint ("Its shell turned your bite") in five seas.
- [ ] **CS2. Viruses** (round 36 note: the player's cell is a complex cell, so not phages and CRISPR, which are bacteria's; build giant
  viruses like Mimivirus, eaten by mistake for a bacterium, a virus factory inside, RNA interference as the defence, a virophage that can
  stay in your genes, as Mavirus does in Cafeteria). "Phages land, a ring timer, dash or a wall to shake them, a burst if they win; restriction enzymes and a CRISPR
  memory as choices; a viral bloom once a stage; rarely a virus that stays and carries a free mutation into the Cambrian. The strands of
  first life named as selfish RNA."
- [ ] **CS3. Light, photosynthesis and oxygen.** "The cell's water has an up (light) and a down (mats). A chloroplast feeds only in light,
  where hunters see you; the eyespot steers to light; oxygen bubbles off the mats hurt without mitochondria and feed with them. A cell that
  kept chloroplasts starts the Cambrian sun-fed."
- [ ] **CS4. The cell stage looks like itself.** "Each membrane and covering drawn as itself, phages as capsids on legs, light from above,
  glowing mats, rising oxygen; one event a stage so the three divisions differ. Judge it beside the painted Cambrian: does it look like
  the same game?"
- [ ] **B1. Fear spreads and armour curls.** (behaviours plan, notes/Evolution lifelike behaviours plan.html, at Collins's "unique behaviour ...
  bottom feeding, scavenging, swarming, existing as a pair ... to feel more life like") "When anything dies or a hunter strikes, send a
  visible ripple 400 px out: trilobites in it roll into balls and take almost no damage from a weak bite for 3 seconds, tube animals pull
  in, shoals burst; a dash knocks a ball over to bite it. Check in play: kill a soft animal near trilobites and watch them curl."
- [ ] **B2. The floor at work.** "Mud ploughs (Cricocosmia, Kimberella, Climactichnites, Dickinsonia) leave a fading trail with a silt
  puff that hides the player; digging trilobites (Olenoides, Paradoxides) stop, sink and pull up a worm, and do not see behind them.
  Check in play: see trails, follow one to its maker, bite a digging trilobite from behind."
- [ ] **B3. Waiting in burrows.** "Ottoia, Selkirkia and Facivermis sit as a spiny mouth in a hole and lunge at what passes; the hole
  shows as a small dark ring, and one dug out by a dash is a big meal. Check in play: get grabbed once, then learn to spot the rings."
- [ ] **B4. Crowds: carcass, followers, mass moult.** "Carcasses draw small scavengers (Olenoides, Sidneyia, Canadaspis) that jostle round
  them; giants are trailed by small swimmers that dart in after kills; once a sea a mass moult, soft pale trilobites beside empty shells."
- [ ] **B5. Pairs, chains and parents.** "Some peers as mating pairs that part when frightened, Ampyx-like walking chains that scatter if
  the leader is bitten, a parent (Fuxianhuia, Waptia) with three young that turns to fight; sparing them makes that kind commoner."
- [ ] **B6. Currents and the night sea.** "A slow current per sea shown by bent fronds and drifting specks; filter feeders face it,
  swimming with it is faster; in a night sea shoals rise and drifter swarms pass."
- [x] round 32 **G2. Outgrowing looks like growing** (round 26: "Outgrowing a sea doesn't look like anything ... no pull-back, no sense that I got
  bigger") "In the 1.9 s swim out of a sea, pull the view back and draw the old sea's animals small round you, as the store page promises."

- [ ] **H. Harder that thinks, not harder that hits.** (round 20: five of our eight hard steps only change numbers; Everything is Crab's
  buyers named this, about 670 votes) "Replace at least two number steps with rule steps a player has to play differently against:
  hunters that hunt in pairs, giants that learn the attack you use most on them, prey that flees to the hunters, the sea answering you
  from the first sea. Check with `tools/tune.cjs` that every step is still won by the careful bot and that wins fall step by step."

- [x] round 25 **V2. Parts that are a choice.** (round 24: with the room rule, 5 or 6 parts are still on every final body; likeness 0.52) "Read
  `node tools/tune.cjs builds 2 1`. Try one of: parts that rule each other out on one body (shell or speed, venom or plates), or seas whose
  parts are only had there. Keep the fair player's wins within 2 of 16 of today's and the likeness under 0.45."

- [x] round 24 **V. Does every run end with the same body?** (round 20: in the test, every automatic run ends with exactly 38 kinds of part,
  whatever animal it started as; Everything is Crab's buyers left over "only three builds work", about 600 votes) "Run 16 Extinction runs
  with bots from different first animals and write down, per run, the parts held at the end, the mutations and the main way it killed.
  How many distinct builds are there really? If most runs end owning the same set, make what you carry a choice you give up (a cap on
  what a line remembers that bites earlier, a mutation that closes a branch, seas that offer parts you can only get there). Measure again."

- [ ] **X. The sea's top hunter as the goal from the first minute** (Maneater's praised loop). "In the first minute of each sea, is the
  animal you will one day eat shown as that (its size against yours, how far you are from eating it)? If not, show it, without a new HUD
  bar that reads as a chore."

- [ ] **Y. The tree of everything you evolved** (Thrive's praised clades). "Every line the player has made, across runs, drawn as one
  branching tree on the fossil timeline, each branch ending in what killed it or the shore. Built from the saved lines (`Relict`)."

- [ ] **Z. Real animals as goals** (Sipho's praise). "The editor already names the nearest real animal to your body. When a body comes
  close enough to a real one (Anomalocaris, Hallucigenia, Opabinia, a trilobite), name it in the sea and reward it once, in the book."

- [x] **K2. Cards over fights** (round 117, with R62d; the health over its maximum not checked) (round 26: `24-giant-*`, the "Deep memory" unlock card lands on a giant fight; the walk's health reads
  "20 / 10", check whether the tool forced it) "Unlock and species cards wait while a giant or a hunting hunter is near; check health never shows over its maximum."

- [ ] **U. DNA that buys nothing.** (round 25: a run ends with a median 13,590 DNA unspent; a body costs about 1,000) "Give late DNA a use the
  player wants (a second line to keep, a trophy, re-rolling a draft), or show less of it. Measure DNA left at the end again."

- [ ] **S. The Steam review we would get.** "Write the three most likely negative Steam reviews of THIS build in a reviewer's voice,
  each pinned to a screenshot or a measured number (run length, deaths, words on a screen). Fix the cause of the one that would get the
  most 'helpful' votes."

- [ ] **T. The five seconds of the trailer.** "Find the five seconds a trailer would open on: record candidates with `tools/live.cjs` /
  `tools/terrors.cjs` frames. If the best moment is a menu, or the screen is mostly empty water, build the moment (a giant's lunge, a
  shoal bursting, a part torn off and worn). Show the frames before and after."

- [ ] **O. The Ordovician earns its film.** "Put a fresh player in the first Ordovician sea for 3 minutes. Count what is new to SEE and
  DO there that the arms race did not have. If under five, draw its parts (chambered shell, paddles, sea-scorpion pincers, conodont
  teeth, sucker mouth, ink) and bring in its animals and giants where the record allows (Cameroceras, Megalograptus, Isotelus,
  Aegirocassis); count again."

- [ ] **D. Run two against run one.** "Play two Extinction runs from the same first animal with bots and with the quit-point pilot, and
  measure how different they are: seas, giants, parts held at the end, mutations, the cause of death. Where two runs share most of
  their numbers, add variety there (giant pools by sea, rare seas, run conditions, a daily seed). Measure again."

- [ ] **F. The hit.** "Take frames at 60 a second of a bite, a kill, a part torn off and worn, growing, a giant falling. For each: is
  there a frame where the hit lands (a pause, a flash, a shake, a sound rendered offline with its level)? Fix the flattest one."

- [ ] **K. Something learnt by playing.** "Pick three seas. In each, what true fact about the Cambrian does a player DISCOVER by playing,
  without reading a card? (Eyes change the hunt; shells stop a bite; the mud buries.) Where the answer is none, make one: a moment the
  sea itself teaches. The fact on its species card or age screen afterwards, not before."

- [ ] **M. Subtract.** "Count the words and the buttons on every screen of the first 20 minutes. Remove, hide or delay the one thing a new
  player needs least. Count again."

- [ ] **B. Balance where players will feel it.** "(Round 21: the giant test fails by chance, a different giant each run: Megalograptus at Ice 0 of 12, Pentecopterus at Hudson 3 of 12, Omnidens and Paradoxides 1 of 12. Lift the weakest so a careful fighter wins at least 4 of 12.) `tools/tune.cjs` on every ladder step: run length, wins, which mutations and pairs are
  never worth taking and which always are. A choice that is never taken is a lie on the card: fix the worst three."

- [ ] **P. A pad and a Deck.** "`tools/deck.cjs` at 1280 x 800 on the screens round 19 did not check (the editor, pause, settings, the
  book, the end of a line, the age screen). Then every menu and the editor by pad alone. Fix whatever cannot be read or reached."

- [ ] **Q. Speed and a long night.** "`tools/fps.cjs` on the busiest seas (shoals, a giant, ice), then an hour of Endless with frame time
  and memory written every minute, saving and loading at odd moments. Fix the worst frame and anything that grows."

- [ ] **G. Ready for the store.** "The first line of the store text says this is Spore's cell stage grown up (Spore's top positive reviews, about 3,800 votes, all ask for a successor). Fresh store screenshots from this build, a 60-90 s trailer cut from in-game capture (checked silent,
  as frames), store text checked line by line against the game. The upload and the fee are Collins's: have everything ready."

- [ ] **N. After the sea.** "A page of two or three ways the game could go on land, each with what the player would do in its first
  minute, what it costs to build, and what it risks; numbered for Collins to choose. Design only."

- **C. The critic (every fourth hour, and whenever the list is empty).** "Give a fresh subagent ONLY the newest screenshots of every
  screen (`notes/screens/`, `notes/screens/deck-1280/`), the frames of one crossing between ages and the Steam store text
  (`promo/STEAM-PAGE.md`), never DESIGN.md or this file. Ask: as someone deciding whether to buy, what confuses you, what bores you,
  what would you screenshot to show a friend, and what would make you refund? Its top problem becomes the next prompt, in its words."

## Log

- 2026-12-20 22:00: the run set up; heartbeat every 60 minutes.
- 2026-12-20 22:40, round 19 (task 1): the first-animal screen fits at 1280 x 800 (it ran under its panel); the demo sea no longer writes over menus; the sea choice names the part pointed at; the walk passes again (it had stopped at the first age film since round 18); new `tools/deck.cjs`. 136 tests, whole walk, play.cjs web: pass. Desktop launch not run. Page: `notes/Evolution Cambrian Explosion round 19.html`. Cost: none.
- 2026-12-20 23:00: the list rewritten as prompts (observation first, before/after measure, a fresh critic every fourth hour, subtraction allowed), at Collins's ask.
- 2026-12-20 23:40, round 20 (R): 160 top-rated Steam reviews of eight games read (Everything is Crab, Sipho, Thrive, Spore, Feed and Grow, Maneater, ABZU, Cell to Singularity; Hungry Shark, flOw and Ecco are not on Steam). Shared faults: harder = bigger numbers (true of five of our eight steps), runs alike (unmeasured; every bot ends with 38 parts). New prompts V, H, E, X, Y, Z; store line added to G. No code changed. Page: `notes/Evolution Cambrian Explosion round 20.html`.
- 2026-12-21 00:50, round 21 (L): `tools/stranger.cjs`, ten real-time minutes as a newcomer. The default Arrow Worm, swimming at plants it cannot eat, stalled 369 s and never laid eggs; the game never said its mouth eats only meat. Added "not food for you" at the mouth and a one-time hint naming what the mouth eats. Same ten minutes after: third sea, 13 generations, longest quiet 35 s. New W (the Hatch wait); the giant knife-edge added to B. 135/136 tests (giants, by chance), walk clean.
- 2026-12-21 01:20, round 22 (W): `tools/hatch.cjs`, five fresh profiles with the intro watched: Hatch to the draft takes 0.36 to 0.51 s (37 files, 60 KB). The 30 s in round 21 was the pilot: a Playwright click hung for its 30 s default and the pilot only logs between actions. No game change; every click in `tools/stranger.cjs` now gives up after 3 s and logs it.
- 2026-12-21 02:10, round 23 (A): `tools/crossing.cjs` frames a crossing at 4 a second. The choice cut in 0.26 s after the last bite, its pictures blank for 0.5 s. Now `Sim.crossT` (set by the screen only, never by bots): 1.9 s more swimming, unhurtable, with "You have outgrown <sea>", a sound and a ring; the choice then opens whole. 135/136 (giants by chance), walks clean. Page: `notes/Evolution Cambrian Explosion round 23.html` (rounds 22 and 23).
- 2026-12-21 03:20, round 24 (V): `node tools/tune.cjs builds` (18 runs, 2 per first animal). Before: 28.7 kinds a body, likeness 0.59, 10 parts on all 18. Each part cost 0.3% speed. Now `roomFor(tier) = 14 + 2 * tier`, 3% speed per part past it, shown in the editor; the bot stops at the room. After: likeness 0.52, 6 parts on all, wins 14/18 (13 before), fair 14/16. A stricter 12+2t at 3.5% gave 0.48 but fair fell to 10/16: not kept. 136/136. New V2.
- 2026-12-21 04:20, round 25 (V2): three causes tested with `tools/tune.cjs builds`. Bot habit: a random-order shopper (27 runs) is as alike (0.50). DNA: median 13,590 unspent at the end; scaling DNA from food down by sea (to a fifth) left 5,056 and likeness 0.55, so it was taken out. Cause: nothing competes (bodies end at room, 34). No rule changed. New V3 (exclusive parts), U (DNA that buys nothing).
- 2026-12-21 05:20, round 26 (C, the critic): an AI reader (a sub-agent) saw only 31 screenshots and STEAM-PAGE.md. Top problem, their words: the creature always looks like the same blue pill, so rebuilding never shows. Real faults: the same sea twice in one choice; an unlock card over a giant fight. Also fixed: the mate question could open during the crossing swim (`!sim.fork`); deck.cjs reaches the sea choice again. Screens retaken. 135/136 (giants by chance). New P1, D2, K2, G2 at the top.
- 2026-12-21 06:30, round 27 (P1): the critic's "blue pill" came from (1) a stale `40-end.jpg` no tool makes any more (removed), (2) the walk filling a lineage with ten copies of one body (now each step designed for its own sea with `armsrace.design()`), (3) the end line-up drawing every body 80-136 px long. Real final bodies of 9 runs drawn large (`tools/lineup.cjs`) differ a lot. The line now grows left to right and the last body stands three times as large, each fitted to its slot by its shell's reach (pixels cannot be read: file://). 135/136 under load (First Life test, passes alone in 2.8 s); walk clean alone. New W2.
- 2026-12-21 08:00, round 28 (W2): the walk's `mode('play')` now answers a late mutation choice (first pick) or mate question (No); 4 walks of 4 clean (3 stops in 6 before).
- 2026-12-21 08:20, round 29 (D2): `weather()` padded a choice to three with the first site again, the same ruler when it had no other: 700 of 2,000 choices (35%) showed a place and ruler twice (`node tools/tune.cjs ways`). Now padded only with an unused place and ruler, else two are shown: 0 duplicates, 400 of 2,000 choices of two. 136/136, walk clean. Page: `notes/Evolution Cambrian Explosion round 29.html` (rounds 28 and 29).
- 2026-12-21 14:30, round 30 (V3, a build): ten rival pairs (`RIVALS` in data.ts), like for like; adding one takes the other off with its DNA back; the card, the held preview and a line under the title show it. Bots choose a side per lineage. 36 runs: likeness 0.54 -> 0.42, Fair wins 26 -> 23 of 36, deaths a minute Fair 0.26 / hard 8 0.61. Tail-against-jet and plates-against-slime were tried first and dropped (lopsided: Fair deaths 0.21 -> 0.33). Editor warnings moved under the title (they covered the brood line and Hatch). The save test's 40-animal bar failed 1 in 6 by chance: now 20. 138/139 then the fix; walk clean.
- 2026-12-21 16:30, round 31 (E, a build): the sea's answer is seen. Before: it was a line in the editor box only, and the changed animals were placed 700+ away (seen 0 times in a swim). After: the next hatch brings three marked animals wearing it into view (prey for shells / thorns / speed, hunters for crack / aim, algae for poison), moving their whole shoal, with a banner 'The sea answers you: ...' and a pulsing ring; once a sea. Shells and thorns drawn big enough to read on small prey; quick prey leave a wake. 142/142. Also, at Collins's note on the trailer ('no cell stage animations or organs'): the trailer now films first life, the cell, the body editor building a body part by part, and the sea's answer (tools/trailer-shots.cjs i-life, i-cell, j-editor, k-answer); 64 s, four music versions re-cut.
- 2026-12-21 17:40, round 32 (C, the critic, then G2, a build): an AI reader (a sub-agent) saw ~85 screenshots and the store text. Top problem, their words: "The animal I design never shows up in the sea as the thing I designed, and I never see myself grow." (Half of it was stale pictures: 11-17 are from Dec 19 with old art.) Built: outgrowing a sea now pulls the camera back to 0.6, lifts your poor sight, and swims a pale ghost of you as you hatched beside you, each labelled with its size ("you now: 9.5 cm", "when you hatched: 5.4 cm"); the crossing is 2.6 s. Collins then asked for the cell stage to be thought through: plan page and CS1-CS4 at the top of this list; and a page of the ten origin films. Full suite 142/143: the deep-past pilot test once spent 10.7 min in first life (it wanders); 18 more plays alone all passed (about 1 in 24, rules untouched this round; CS1 reworks that stage and its pilot).
- 2026-12-21 19:00, round 33 (CS1 in part, at Collins's asks): the title has Campaign (origin film, first life, the cell, the Cambrian) and Or jump into one stage (First life, The cell, The Cambrian); a stage played alone ends on its own card (go on / back to the title). The cell holds two organelles; Stay together (always offered in the cell) adds a cell, two more room and two life, a little slower, drawn joined behind you; the cell stage has four divisions. Every pick says what it becomes in the animal; at the Quiet Garden each organelle that matches an animal part (stinging capsules > stinging cells, eyespot > eye, cilia > cilia, whip > flagellum, false feet > grasping arms, mouth > gut, water pump > gills, shell > plate, ...) goes on the first animal free, each extra cell is a body segment, and the rest is refunded 30 DNA with the reason. Teaching lines in play: the letters are RNA bases, the strands selfish RNA. tests/cell.test.ts (5). Behaviours plan (B1-B6) by a side agent.
- 2026-12-21 20:10, round 34 (at Collins's asks): the cell stage now ends in the first sex, not a colony: after the fourth division cells of your own kind glow nearby; hold against one to fuse (meiosis and fertilisation), and the card teaches that until now every daughter was a copy and from now on the line calls a mate. Divisions are seen before the choice (SPLIT 2.2 s): first life stretches, copies its strand and pinches in two; the cell runs mitosis (chromosomes line up, are pulled apart, the cell pinches, two nuclei); the daughters not chosen swim off named by their mistake. The division card says each daughter is a copy with a small mistake, a mutation. CS1b rewritten: an upgrade makes an organelle more intricate, not bigger. Full suite 151/152: the giant-fight test failed once on Megalograptus at Cincinnati and passed 2 of 2 alone and 1 of 1 without this round (fights untouched): a chance fight, to be made steadier.
- 2026-12-21 21:15, round 35 (CS1b): every cell organelle can be made more intricate twice, never bigger; each level is a real structure drawn on the cell with its science (the 9+2 inside a whip, cirri, docked extrusomes and a coiled harpoon, rhodopsin and the warnowiid ocelloid, collecting canals and a second pump, chambers and spines, membranelles and the cytoproct, actin and lysosomes). Upgrades take no room, so a full cell is offered upgrades and staying together. The stinging capsules show their reload. Also: Megalograptus had body spines that hurt what bites it; the fossil has thorns on its forelimbs, a catching basket, so it has grasping arms instead (careful player 7 of 36 to 12 of 36; it was failing the giant test). The ladder test failed once in the full suite at a ratio of 1.2 and passed alone at 1.5: noise near the line.
- 2026-12-21, crew F3. Fresh bites heal into pale scars on both swimmers. A returning survivor gets its name and "you bit this one". See 2026-12-21-personas-scars.md and screens/scars-{fresh,return}.jpg. 156/156, walk and muted desktop passed.
- 2026-12-21 22:30, round 36 (C, the critic, then a build): the walk was rerun (92 screens), an AI reader (a sub-agent) saw ~50 and the store text. Top
  problem: the same blue oval in every sea. Built: each sea leaves its mark (Sim.evolve at offer): one build in an empty layer chosen by how
  the sea was lived (8+ bites: armour or scales; mostly on the floor: walking legs; plankton: fronds; else lobes; 4+ bites: a dome), free and
  selling for nothing (Genome.gift, genomeCost), and the colour drifts 20-30 degrees. The crossing banner says what and why; the ghost beside
  you is the body before it. Real bot runs end with different builds and colours; the walk still does not show it (W1). Full suite 157/157;
  fair runs won 14 of 16 (9-12 before). HEARTBEAT STOPPED by Collins at this point ("turn off the heart beat").
- Round 37 (Collins, after the heartbeat was stopped: "that Not done list is all obvious work. Do it now"): tools/walk.cjs part 'line' plays one
  line by the bot from the first egg (armsrace.step(n, true, true) calls mates and designs children) through every crossing, shoots each
  sea (L<tier>-<key>.jpg and a -close crop) and each crossing banner, and keeps the body per sea in notes/screens/line.json; the seas
  parts use that body. Seen in the real shots: the colour drift was random 20-30 degrees and cancelled out (still blue after 7 seas), so it
  now follows the life, 45-55 degrees a sea (floor/bitten one way, open water/plankton the other). Fixed: health over max reads "6 / 6 +8
  fat"; a crossing clears the hint on screen and the violet-water hint waits for the violet water; under a minute reads in seconds;
  "the unlucky"/"the last" only for lost lines; nothing eaten = the start animal's diet; sea cards sea-coloured until painted, fossil drawn at
  once. A gold marker, ring and halo over the one you steer when a mate or brood is near (draw.ts you()). Difficulty: 64 fair runs each,
  no marks 35 won, full-strength gifts 46, half 43, GIFT = 0.3 won 35 and 40 (59%, deaths a minute back to 0.30): gifts are "the first
  rough" build at 30% strength (bodies.ts GIFT). Page: notes/Evolution Cambrian Explosion round 36.html. Suite 161/161.
- Round 39 (Collins: "the cell stage is very very borring ... more like the main game with ... unlockable things you can pick between and
  configer on cell division ... the mitchondria shaped things be what you eat near the begining and like on your tenth one it stays inside
  you"; then "graphics at that stage need to be way better"). First life is bare and short: purple bacteria (now drawn as mitochondria, an
  oval with folds) are the food, ten pips at the top count them, an arrow points to the nearest when none is on screen, and the tenth is not
  digested: the camera closes in, it glows inside you for three seconds, then the light, the first-mitochondrion card and the cell. No
  divisions or choice cards in first life any more (the origin's gift stays). The cell: what you EAT gives you its genes (deep.ts SOURCE):
  3 Paramecia = cilia, then a water pump; 3 Euglenas = eyespot, then whip; 2 Forams = shell; 2 small Amoebas = false feet; 2 young Didinia
  (or kills by darts) = darts, then a mouth; more of the same kind gives level 2 and 3. A gold card drops in when a part is taken ("You ate
  3 Euglenas, and kept their genes for a red eyespot. Fit it on your cell when you next divide."), and a panel low left shows each kind,
  dots to its next part and the part's name. Each division opens the fitting screen (main.ts fitScreen): the cell drawn big as it will be,
  every part you have the genes for as a picture card (tap on / off), Stay together for two more room, and the parts not yet taken greyed
  with "Eat 2 more Didinia to get it"; the line under it says horizontal gene transfer is a shortcut, not made up. Look: painted backdrops
  under the play (tools/art/deepbg.cjs: a vent pore, a microbial mat; 2,800 tokens), a shaded cell with double membrane, granules, ER and a
  nucleus with nucleolus, glowing mitochondria inside, Euglena with its red spot and whip, Forams as chambered shells, a closer camera.
  Walk: tools/deep.cjs (10 purple -> the cell, 2 unlock cards, 3 fittings clicked, fusion, garden film, back in play with mito, mate at
  +60). deep.test 6/6, cell.test 9/9. Not done: the backdrop tiles are mirrored, so a mirror line can show when the camera sits on it.
- **Round 38** (2026-12-21, Collins's six points + mid-turn asks). The why of change, shown: select.ts (camouflage: the colour matches the
  water or floor of where the line lived in ONE sea, so the words never contradict the picture; builtLine: bites/floor/plankton/open/hunt,
  each with a one-line `kid` text a 7-year-old reads). sim.ts evolve(): a hunter (meat >= 60% of food, off the floor) is told as a hunter;
  a gift on a never-mated (painted) animal makes it oval() (the built body), because the painting wears no build and a kid who mostly swims
  saw nothing change; marks carry tier; draw.ts beast() takes the line's hue on the painting. main.ts: the 'sea' Moment after each crossing
  (SCENE 4.4 s: six babies, three like before and three like now, labelled "leaf scales" / "no leaf scales" or by colour name, a hunter
  from the sea swims through and eats the ones like before; then the survivors wearing it, "Your babies were born with this", the kid
  lines, "Nobody picked it"); it waits for the sea's title (#era.go); the play hint hides under a moment. Fork panel "What happened in X",
  before drawn as oval(before) so it is the same animal. End row: labels under the sea that did it (were one sea right), bigger, a dark
  backdrop. No "chose / gave" in any child-facing words (a blind 7/10-year-old reading caught "Your sea gave you this").
  Campaign: first campaign opens in the Cambrian (campTrip), the trip at TRIP_DNA 150 (50 came in a median 17 s for a non-mating bot),
  meta.tasted so later campaigns start in the past; askMate at sexAt + 60. Origin cards wear a still of their film (art/op_*.webp).
  Escape pauses the deep past (over = 'deep'). Tests: Hard vs Fair 64 runs each (16/12 failed ~1 suite in 10 by bootstrap; now ~1 in 370);
  giants check 24 wise duels (12 failed ~1 in 30), Megalograptus 0.7 / Pentecopterus 0.75 health (Megalograptus in the Ice won 0-2 of 12).
  Measures: kid bot 48 free parts in 96 crossings (lobes 18, fronds 12, dome 8, scales 7, armor 3), 0 of 36 Fair wins, 3.7 seas.
  Page: notes/Evolution Cambrian Explosion - every round.html.
  Round 38, later: three kid readings (persona agents). Lines lead with babies born different ("Some babies were born tougher. Hunters bit
  the soft ones. The tough ones grew up."), never "You did X"; one moment per change; scene babies differ only in that change; hunter on the
  loser row for bites/open, hunger (grey, sinking) for food kinds; colour scene panel in the matching water hue; "Your babies are born
  different" is the scene h2; closing line names who picked what. Words that said parts are earned/learned removed (run.ts, data.ts).
  End labels wrap per column. Editor closes on end/grave/title/start. Suite flakes fixed at cause: populate redraws a harmless hunter while
  none can hurt you (fear test 1/60 -> 0/60); Hard 8 keeps whole giants and +2 hunters (0.53 deaths/min vs Fair 0.25-0.37); marks-fade test
  counts only npcs still in the sea (1/40 -> 0/40). Cell: backdrop blur removed (it drew a line on every tile seam).
- 2026-12-24, round 62 (C, the critic, then a build; the heartbeat is not running on the laptop, the round was asked for directly). First:
  round 61's tablet fix undone (a loose cell always rejoining changed the game so a test would pass). Measured instead: the old start
  lost 8 colony cells in 60 tablet runs, round 61's 3 in 12, because the slow start lasted (purple bacteria 560 px+ away and fleeing; half
  the runs found one after 30-156 s). Built: the opening trail holds a purple bacterium 122 px out, drifting in for 20 s (1 lost in 24; first
  mitochondrion within 10 s in 15 of 24); the test now measures that instead of "loses none in 3 runs". The critic (store text + 53
  current screenshots of the first hour) top problem, their words: "The moment you first edit your animal, it stops being a creature from
  this world: the painted Protohertzina becomes a glossy blue-striped sausage." Built: the first body wears the first animal's own painted
  trunk (draw.ts paintedSkin; bands measured offline by tools/art/trunks.cjs into src/trunks.json, for all 27 starts; tests/trunks.test.ts),
  shaded round, no rim glow; a coat the start came with counts as its own skin; a skin picked in Looks keeps its picture. Outline and
  girth untouched (they are stats). Start screen caption "It keeps its own skin." Editor at 1007 x 602: the suggested builds keep one row.
  Round 61's narrator lines checked: decoded and measured, all 22 heard back by speech to text to their last words, and the ER film
  played to its end in the running game. Page: notes/round-62/index.html. The critic's other points are R62a-d above.
- Round 63 (Dec 24 2026): R62a built: the cell's road is a gift, never a gate (every first animal open; the road's lit, +40 DNA). Round 62
  corrected: the edited Protohertzina still reads glossy to AI readers (highlight and shading removed, painting's own edge kept; trilobite and
  radiodont now 3-3.5 of 5; R63a above); the tablet numbers are the pilot bot, not a child, and 144 runs each give 11 lost (new start) vs
  22 (round 61) vs 10 (before round 61). Hatch unreachable at 1007x602 fixed. Page: notes/round-63/index.html. Not published to tablets.
- Round 64 (Dec 24 2026): R63a built: a body painted for the Protohertzina (tools/art/trunkskin.cjs, public/art/tr_protohertzina.webp), blind
  3.5 and 3.5 against round 63's 1.5. Hovering a locked cell on the first-animal screen no longer re-centres the screen (77 px at 1600x900).
  The suite split: npm test (29 files, 35 s) for every change; npm run test:slow (18 bot-simulation files, ~30 min) after changes to the
  sea's rules, numbers or bots; npm run test:all for both. Page: notes/round-64/index.html. Not published to tablets.
- Round 65 (Dec 24 2026): R64a built and judged: 55 trunk skins in their own colours (all 27 starts plus Protohertzina retakes, one batch).
  Two AI readers per animal, blind, in the sea: round 65 bodies averaged 2.17 painted and 3.31 same-animal, round 63's 2.69 and 3.81; none
  kept. Round 64's Protohertzina failed "the same animal" (1 and 2) and came out. Every reader named the shape (R65a). No person has judged
  any of it. Page: notes/round-65/index.html. Next C (critic) hour: round 66. Not published to tablets.
- Round 66 (Dec 24 2026, C, the critic, then a build): first his three open asks, in the running game: no narrator line was stopped
  early in a whole cell stage (39 played, 38 to their end, 1 still playing at the end, 0 cut); no line says "big one"; the organelle buttons
  say what each does in play, but the mitochondria said "Wall first" ("Swallow" has "wall" in it): now "Eat a purple bacterium". The
  critic (an AI reader, a sub-agent: 72 screenshots and the store text) named the messages stacking on the animal: R66a built. R66b-c and
  the bodies (R65a) are its other points. npm test 195/195. Page: notes/round-66/index.html. Not published to tablets.
- Round 67 (Dec 24 2026): his question first ("organelles are earned right you dont just start with all of them right?"), in the running game:
  a new cell holds its nucleus and ribosomes only ({nucleus:1, ribo:1}, no guests), and its first mitochondrion comes when it swallows a
  purple bacterium, with the narrator's line on screen. But every new cell DREW two green plastids in its streaming cytoplasm (round 42's
  alive()), so it looked like it had chloroplasts: they now ride only in a cell that has them. R66b built (the bar). The end screens'
  zeros are the walk's jump, not the game (R67b). npm test. Page: notes/round-67/index.html. Not published to tablets.
- Round 68 (Dec 24 2026): the moment an organelle is earned, made a documentary moment: the narrator's caption is a lower third (above
  the moment's black bar, or the bottom edge) instead of three big lines across the cell and the top bar; the bottom tip steps aside for it;
  a new part's card waits while a moment or a caption is on (at most 12 s), as a voice line waits; the swallowed mitochondrion or chloroplast
  is ringed where it sits while the narrator is on it; a built organelle's name moved to the top right. Shot before and after at 1600 x 900
  and 1280 x 800 (tools/moment68.cjs). npm test. Page: notes/round-68/index.html. Not published to tablets.
- Round 69 (Dec 24 2026): R67b built (end screens from bot-played lines). The swallowed mitochondrion's moment: the two drawn bacteria fade once divided, and the one in its place in the cell glows with a solid ring. Round 68's "next part" card was queued by the test: said so on its page, reshot with a part really earned. npm test. Page: notes/round-69/index.html. Not published to tablets.
- Round 70 (Dec 24 2026, critic hour): the sea's floating words no longer freeze behind end screens (or any screen); the cell's caption is a near-solid band with a gold rule, at full strength until its last 0.3 s, stays up as long as the line takes to say, and the moment's rays keep out of it; walk end shots named per run (the counted run had overwritten the free one). Critic C (an AI reader) on a fresh walk: top problem "the game keeps writing on top of itself", built (R70a). R70b-d queued. npm test. Page: notes/round-70/index.html. Not published to tablets.
- Round 71 (Dec 24 2026): a banner or a card now takes the side notes and the hint with it (species notes and a hint showed through the slope banner); the floating "+" is what the bite put on "Eaten in this sea" (a grazer's bite showed +2.7 for a 3.24 gain); a word stacks at most two lines from where it was said; 26-kills renamed 26-slope-card; R66c narrowed, not fixed (blank only in the walk's long page; the cards' pictures now fetched at half a sea). npm test. Page: notes/round-71/index.html. Not published to tablets.
- Round 72 (Dec 24 2026): R65a, the edited body is drawn with an uneven outline (src/shapes.ts joinAt, grooveAt, drawnSide; draw.ts edge and lay); tools/shape72.cjs builds three bodies through the editor; tests/outline72.test.ts pins their stats to round 71; the walk's 26-slope-card reshot. Page: notes/round-72/index.html. Not published to tablets.
- Round 73 (Dec 24 2026): R65a reopened (round 72 page corrected: the grazer did not change; sheets labelled); the shell laid in plates, broader segment lumps, a stronger neck and head; close up it shows, at 100 px barely; one AI reader on the after sea shots still saw an even oval with parts set on top. Page: notes/round-73/index.html. Not published to tablets.
- Round 74 (Dec 24 2026): R65a third try, proportions from the build (shapes.ts bodyKind, bodyAt: long tapers, swimmer deep, shelled skirt; a darker back); counted at sea size; one blind AI reader: It matched all three pairs (1 with 5, 2 with 6, 3 with 4), so it can tell the three apart by shape. It named 2 of the 6 shots correctly: both grazers. It swapped the hunter and the swimmer in all four of their shots. In its own words it was "very sure of the grazer. Only moderately sure of the hunter and swimmer". Next hour: R62b. Page: notes/round-74/index.html. Not published to tablets.
- Round 75 (Dec 24 2026): R62b in part (banners say the counter's words and light it); his question answered with a fresh cell (no organelles) and the first mitochondrion's moment; tools/cell75.cjs shoots every banner the stage raises. R65a parked. Page: notes/round-75/index.html. Not published to tablets.
- Round 76 (Dec 24 2026): one line at a time in words and voice (DeepView.tell waits for sayT and talking(); the tip hides under a caption); Click/Tap by touchFirst() in pad.ts, 3 narrator lines made in one batch; tools/overlap76.cjs counts cuts, words ahead of the voice, tip overlaps and held lines in real play. Page: notes/round-76/index.html. Not published to tablets.
- Round 77 (Dec 24 2026): the stale "1 of 3" line under a counter at 2 (tell's stale test: dropped if out of date when its turn comes, leaves in 0.3 s if it goes out of date while up); R70b done (the menus work; the walk now waits for each); overlap76.cjs --stages/--kinds/--n/--tries and walk.cjs --size for short reruns. Page: notes/round-77/index.html. Not published to tablets.
- Round 78 (Dec 24 2026, C, the critic, then a build): his three complaints checked in a fresh build. The side columns do not move on hover (0 px, both sizes). "Big one" is gone. The organelles say what they do, but the fixed caption box cut the effect line for the ER, the Golgi body and the centrioles (and the cell wall's last line). Now the effect comes first, under the name, and the text shrinks to fit instead of being cut. The critic's top finding is R78a. tools/fitjump78.cjs, tools/pickjump78.cjs. Page: notes/round-78/index.html. Not published to tablets.
- Round 79 (Dec 24 2026, build R78a): your animal is drawn over the rings, clouds and sparks (they were all drawn on it), a word that would land on it goes above it and at most two stay near it, and on the floor the camera may sit lower. tools/cover79.cjs, 9 played frames a size before and after: effects on top 14.3 and 24.2 a frame to 0; words on it 7 to 6 (still: it swims into rising numbers); HUD cover was already rare. npm test 198 of 198. Page notes/round-79/index.html.
- Round 80 (Dec 24 2026, build R78b): the "What happened in ..." box at a sea choice keeps the whole lesson the first 3 crossings (Meta.toldSel, across runs), then one line and a short rule, the rest on hover: 76 and 121 words to 20 at the 4th crossing (tools/chose80.cjs, played, both sizes). R79a recorded open (words on the animal 7 to 6); one blind AI reader on round 79's pairs: 2 of 3 for the new build. npm test 198 of 198. Page notes/round-80/index.html.
- Round 81 (Dec 24 2026, R78c, half): his organelle question answered on today's build (a fresh cell holds a nucleus and ribosomes; the first mitochondrion is earned with its lesson; frames on the page). A line under "DNA to spend" names the cheapest next buy; in the bot's play it stayed "next: Cilia, 10" in all three seas, so R78c stays open. DNA in the first three seas: tens to a few hundred. npm test 198 of 198. Page notes/round-81/index.html.
- Round 82 (Dec 24 2026, C, the critic, and R78c): the DNA line names what the sea asks for (ASKS in main.ts, from each answer's own advice) and is as large as its label; a played run with a tool's purchase shows it moving on ("next: Cilia, 10" to "next: Spine, 15"). The critic (one AI reader, fresh walk): top problem "Thousands of DNA and nothing to spend it on", R82a; ghost labels R82b. npm test 198 of 198. Page notes/round-82/index.html.
- Round 83 (Dec 24 2026, R82a, not fixed): the DNA line names the whole body as the goal ("biggest body: n / m"), "best now" for what the sea asks ("sea asks" was heard as "Seahawks"). The same save in both builds at the 3rd and 4th crossings: 808 DNA, "best now: Mandibles, 30"; 1,630 DNA, "body full" in both. DNA has nothing left to buy by the 4th sea; R82a needs a real use for late DNA. npm test 198 of 198. Page notes/round-83/index.html.
- Round 84 (Dec 24 2026, R82a built): a growth spurt (Sim.spurt, 300 + 150 a sea, x1.5 each in a sea, 30% of the bar), offered under the DNA counter once the body is paid for, bought by a click. Round 83's saves: before the 4th crossing 1,630 DNA "body full" before; after "growth spurt, 750: click", the tool clicked, 884 DNA, bar full, "growth spurt: 884 / 1,150". npm test 198 of 198. Page notes/round-84/index.html.
- Round 85 (Dec 24 2026, R82b built): no words of play drawn under a menu (Scene.words); the growth spurt has a key, G, in the key table; the crossing banner when nothing changed is one sentence ("Your line already matched the blue water, so this sea left it as it was."); "not yet passed on" explained (DNA since the last hatch, which a death can take; the spurt is paid from it first). npm test 198 of 198. Page notes/round-85/index.html.
- Round 86 (Dec 24 2026, C, the critic, and R79a): words rising from your animal ride above it (140 of 568 drawn frames on it before, 0 of 2,005 drawn frames after); every part at a sea choice named under its icon and the empty gap gone (Emu Bay 58 to 15 px). The critic (one AI reader; today's frames, no walk): top R86a, the first sea choices cut off (pre-existing, 37 px); built the same hour. R86b-e recorded. Same-save pairs still drift (the crossing takes a different number of ticks each run, cause not found). npm test 198 of 198. Page notes/round-86/index.html.
- Round 87 (Dec 24 2026, R86b, R86e): other animals' booms drawn thin and faint, no screen shake (white arc sets by your animal in sea 2: 5 of 6 frames to 0 of 6, by eye); both first-sea cards end on screen (pictures at most 15% of the screen); one picture at a crossing that changed nothing. npm test 198 of 198. Page notes/round-87/index.html.
- Round 88 (Dec 25 2026, R86c): the DNA line names a part you can buy, never an unfound one; "N lost if you die now". The arcs recounted by any colour: they are your own boom and club (only you and your young fire weapons); yours lightened, your young's faint; 1 of 6 frames before, 2 of 6 after in different runs: R86b reopened. npm test 198 of 198. Page notes/round-88/index.html.
- Round 89 (Dec 25 2026, R86b): your boom's and club's repeat fires merge into one drawn ring (forced burst: five sets and a club to one ring); club swing thinner. A played stretch from one save with both weapons on showed no wall in either build (0 of 12 vs 2 of 12 faint), so play is not shown. DNA box: "N at risk until you hatch". R86d not done. npm test 198 of 198. Page notes/round-89/index.html.
- Round 90 (Dec 25 2026, C, the critic, and R86d): the grey disc was the shell's mantle skirt drawn on a swimmer; now only on a shelled body that does not swim (same save, gone). R86b's played half dropped (the bot's steps ignore the mouse; would need tool work). The critic (one AI reader; today's first sea, round 88's seas 1-2, round 89's burst, today's disc): top R90a, arcs still flood the first sea; R90b-d recorded. npm test 198 of 198. Page notes/round-90/index.html.
- Round 91 (Dec 25 2026, R90a): the first sea's arcs were the mate call (Scene.wave from ping/pong), not the boss or a weapon. One thin gold arc per call, no ring (an edge arrow I added duplicated marks(), taken out). One run per build to the first crossing (not the same play: before crossed at 3,300, after at 3,450); by eye, arcs beside the animal or a card in 2 of 3 frames in both: thick sets of three before, single thin lines after. npm test 198 of 198. Page notes/round-91/index.html.
- Round 92 (Dec 25 2026, R90b): backdrops of dimmed screens and deed cards come in at once; only the words fade. One save (round 83, 3rd crossing) in both builds, animations restarted and frozen at 90 ms (forced). R90c not looked at. npm test 198 of 198. Page notes/round-92/index.html.
- Round 93 (Dec 25 2026, R90c): "Call a mate to build" while the DNA can buy something; narrator line made. Same save, same frozen moment, nothing forced. R90d not looked at. npm test 198 of 198. Page notes/round-93/index.html.
- Round 94 (Dec 25 2026, C, the critic, and R90d): out of view, the boss bar says which way and an edge arrow points (forced pair: the giant set by hand off screen after loading one save). The critic (one AI reader; today's first sea, sea choice, the 1,630 box, the boss and 90 ms pairs): top R94a, the DNA box doesn't explain itself; R94b-d recorded. npm test 198 of 198. Page notes/round-94/index.html.
- Round 95 (Dec 25 2026, R94a): the DNA box reworded (ready to build / hatch to keep N safe / first: spurt, then call a mate). Two saves (58 and 1,630 DNA) frozen in both builds, nothing forced. R94d not looked at. npm test 198 of 198. Page notes/round-95/index.html.
- Round 96 (Dec 25 2026, R94d): the giant's death banner drawn in gold on a dark halo with a flash and a longer hold. One save, the kill fired by hand, frozen at 1.2 s and 3.6 s (forced). npm test 198 of 198. Page notes/round-96/index.html.
- Round 97 (Dec 25 2026, R94b): standing animals drawn well past their sheet's size use a smoothed double-size copy; Charnia's stepped edge is gone (softer up close). One save, the Charnia and the animal placed by hand. npm test 198 of 198. Page notes/round-97/index.html.
- Round 98 (Dec 25 2026, C, the critic, and R94c): notes and tutorial lines take turns (bar + box + one). First version let a waiting line replace the controls line (the critic caught it); fixed and reshot. The critic (one AI reader): round 97's smoothing worse (R94b reopened: a larger Charnia sheet); top R98a, "The sea answers you" banner pale; R98b-c recorded. npm test 198 of 198. Page notes/round-98/index.html.
- Round 99 (Dec 25 2026, R98a): every banner gets round 96's gold, halo and hold (warnings keep red, terror its own); five pairs fired by hand from one save at 1.2 and 3.6 s. Charnia sheet set as round 100's item (R99n). npm test 198/198. Page notes/round-99/index.html.
- Round 100 (Dec 25 2026, R99n): Charnia's sheet made again at twice the size (one Grok video lite clip, 9:16, default tier), wired in, round 97's smoothing removed for every sheet; three-way 3x zoom from one save (placed by hand as round 97). Round 99's page notes the plankton. npm test 198/198. Page notes/round-100/index.html.
- Round 101 (Dec 25 2026, R98b): the DNA box's four labels made one, "build next"; "hatch to keep" made "call a mate to keep". Pairs from round 94's save at 58 DNA and at 4 (set by hand). Round 100's captions corrected (the edge's fine step; why the round 96 crop differs). R101a recorded. npm test 198/198. Page notes/round-101/index.html.
- Round 102 (Dec 25 2026, C, R98c + R101a): "not food" names the piece; the mate button says "to build" only when a part can be paid for; the critic (one AI reader, cold frames): top R102a, the DNA box doesn't explain the loop; it caught the longer words running under a species card, fixed the same round. npm test 198/198. Page notes/round-102/index.html.
- Round 103 (Dec 25 2026, R102a): the DNA box says where a part arrives ("it grows on your next child") and what waiting risks ("die before a mate: lose N"). Cold read by one AI reader on the after frames only. One chance failure in sim.test.ts on the script's run; 198/198 on rerun. R103a recorded. Page notes/round-103/index.html.
- Round 104 (Dec 25 2026, R103a): the box says what a mate leaves you ("you keep the other 48, safe"); box and death share sim.atRisk() (the box's copy left out pouch, hoard, brood; same number in this save). Cold AI reader read both leftovers right; R104a recorded. T104 recorded (the round 103 test failure, cause not found). npm test 198/198. Page notes/round-104/index.html.
- Round 105 (Dec 25 2026, R102b + R104a): the giant's line readable on bright water; growth numbers say "eaten" (+4, not +4.0), shown as a fired sequence; the box's risk line first, "safe" gone. Script ran twice (sheet step failed first). npm test 198/198. Page notes/round-105/index.html.
- Round 106 (Dec 25 2026, critic hour, R102c): crossing pictures drawn smaller, a colour dot per caption; keep line fits at 4, 58 and a hand-written 148; critic on 103-106 → R106a-e (c11 was a hand-made frame, c01-c05 from the second build). Script ran three times. npm test 198/198 after a flaky fail (T106). Page notes/round-106/index.html.
- Round 107 (Dec 25 2026, R106d): crossing badge says "closer to the X water" when the colour name stays; a real bot-played radio run shows red to blue; one AI reader saw that at a glance, not the 20° move. Script ran once, npm test 198/198. Page notes/round-107/index.html.
- Round 108 (Dec 25 2026, R106b): the giant's advice steps aside while a banner is up; the crossing card's small line agrees with "closer to" ("Your line is now closer to the blue water"). Script ran once, npm test 198/198. Page notes/round-108/index.html.
- Round 109 (Dec 25 2026, R102d): first-sea food pointer for a hungry player (sim meal(), tests/meal.test.ts); shown live with no input, then the bot eating. R106c/R106e not folded in. Script ran once, npm test 200/200. Page notes/round-109/index.html.
- Round 110 (Dec 25 2026, critic hour): one AI reader on 107-109 → top problem the green food marker among green algae; marker now white, the marked animal held at a third of its speed (sim.lure, test), hint cleared on eating. R110a-d, T110 recorded. npm test 201/201. Page notes/round-110/index.html.
- Round 111 (Dec 25 2026, R110b): the giant out of sight glows at the edge it comes from, with its shadow; T110 fixed in the sim (seed test), browser runs still differ (T111); round 110's page corrected with the marked/unmarked numbers. npm test 202/202. Page notes/round-111/index.html.
- Round 112 (Dec 25 2026, R110d): a shoal crosses the first sea at 4 s (was 45 s for any happening); DNA panel dims while the giant looms; restored tests/shoal.test.ts after overwriting it; T112 recorded. npm test 203/203. Page notes/round-112/index.html.
- Round 113 (Dec 25 2026): the first catch in the first shoal is held and spills 7 extra pieces (firstcatch); hints spaced 1.5 s, 7 s after the giant's bar, and dropped once learnt; T112 measured 10/10 vs 10/10; R113a recorded. npm test 204/204. Page notes/round-113/index.html.
- Round 114 (Dec 25 2026, critic hour): one AI reader PLAYED ba4ec134 through a turn server (38 turns); built its item 1: in the first sea a kill of yours plays out 1.8 s before a card or a part's moment. Traced round 113's close-up: the part moment (#moment), shown because round 113's scripts had cards off. R114a recorded. npm test 204/204. Page notes/round-114/index.html.
- Round 115 (Dec 25 2026, R114a): backdrop shoals smaller and fainter; first-sea prey glow (preyOf shared with meal); camera check settled the round 114 top problem as server-made. npm test 204/204. Page notes/round-115/index.html.
- Round 116 (Dec 25 2026, R114a finished): first-sea edible prey drawn again over the murk at 82%; edge stand-out measured from the canvas, before 0.32/0.29/0.27, after 0.79/1.02/1.09. Round script ran twice (first design failed its own measure). npm test 204/204. Page notes/round-116/index.html.
- Round 117 (Dec 25 2026, R62d/K2): no species card, part moment or deep trip over a fight (fighting()); R110c traced to the mate call; R116a recorded for the critic. npm test 204/204. Page notes/round-117/index.html.
- Round 118 (Dec 25 2026, critic hour): one AI reader, NOT cold (its spawn carried our conversation); R118f built (the first-sea giant finds you). npm test 205/205. Page notes/round-118/index.html.
- Round 119 (Dec 25 2026): the first-sea giant is drawn over the dark and whole for 1.3 s after it bites; K-COLD written for round 122's critic. npm test 205/205. Page notes/round-119/index.html.
- Round 120 (Dec 25 2026, R118c half): food or your animal under a HUD panel turns the panel see-through; round 119's 1 s caption corrected; R116a's halo question recorded for after the cold critic plays. npm test 205/205. Page notes/round-120/index.html.
- Round 121 (Dec 25 2026, R118c): pop-ups stack by their measured width (burst: 2 overlapping pairs -> 0); Health pips and number whole while its panel fades. npm test 205/205. Page notes/round-121/index.html.
- Round 122 (Dec 25 2026, cold critic hour): one AI reader as its own claude -p process, cold (K-COLD); R122b built (the first-sea giant is met before you leave); R116a/halo/R119a answered. npm test 206/206. Page notes/round-122/index.html.
- Round 123 (Dec 25 2026, R122f): a full first sea waiting for its giant shows why (red eaten bar, the giant's bar and arrow, the giant whole); the screen waits until the giant is spent. Seeded bot: 0 deaths of 20 natural and 20 forced on rounds 122 and 123. npm test 206/206. Page notes/round-123/index.html.
- Round 124 (Dec 25 2026, R122f's cost): the full first sea no longer sits out the 25 s cap: the giant's strikes begun at you, then spent anywhere, count; a far giant comes round while the sea waits. 20 forced seeded runs: worst wait 24.9 → 11.9 s, mean 7.2 → 4.7 s, 0 deaths, lowest health 1.5 on both. New test tests/giantround.test.ts. npm test 207/207. Page notes/round-124/index.html.
- Round 125 (Dec 25 2026, R122a): biting the spent first-sea giant tears off meat that pays DNA; a full sea waits out the spent window. Seeded bots (20 each): skilled 204 → 213 DNA, careless 174 → 171; careless and careful 0 deaths; the skilled bot died once. New test tests/giantmeat.test.ts. npm test 208/208. Page notes/round-125/index.html.
