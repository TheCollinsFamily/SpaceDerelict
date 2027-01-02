# Evolution: Cambrian Explosion: design

(Called Arms Race until 2026-12-20.)

The brief (Collins, Dec 2026): take the kids' "Spore stage one", keep the science and time-period theme, bring the mechanics
back to the original Spore, make it for adults, take out the questions.

**Who it is for (Collins, Dec 22 2026): "this game is not primarily made for children its made for adults my kids just will play it".**
Design every moment for an adult Steam player first; the children's tablet pages (`?kids`, `?kids&sea`) adapt it (read aloud, gentler
numbers, questions), never the other way round.

**Big moments (round 48, Collins: "how do we create those holy shit moments or moments where they go after something high stakes but
risky and get rewarded"; he chose these):** a dead Cambrian animal on the mat, swarmed by scavengers and patrolled by big hunters (the
hunted food patch); latching on in the right place (a wound, a Paramecium's mouth) and digesting it from the inside; slow motion at a
near miss; something enormous passing (an animal of the next stage, its mouth drawing the water in). Each one: the prize and the danger
both visible before you commit, and a payoff that changes the go.

**The layer below (round 49, Collins: "not a lot of giant things passing behind, which is one of the keys of that first stage of Spore").**
Spore's cell stage always shows life bigger than you below the play, out of focus; as you grow, "objects that are in the background draw to
the foreground" (the Spore wiki), so what was scenery becomes your peer and then your prey, and the next size up appears below. Ours: two or
three things several times your size always swim below (dimmer, less colour, a little soft: depth), now and then catching something; at each
division they rise into your layer and the next rung appears (LADDER in src/deep.ts, ending with the real sub-millimetre Cambrian animals,
the Orsten fauna and Saccorhytus, a look ahead at the Cambrian stage); and every 20 to 35 seconds an animal of the next stage passes far
behind as a huge dark shape. Keep the background a ladder of sizes, never the same cells as the play made faint.

## The one idea

The Cambrian was an arms race: eyes, jaws, shells and speed appeared because other things had them. Spore's cell stage is
already that game. So the theme is not a skin on the mechanics; each mechanic is the thing the period is about.

## The loop (about 10 to 48 minutes shore to shore, measured with bots)

1. Swim with the mouse. Eat what your mouth can eat. Food is DNA (money) and growth (size).
2. Kill something carrying a part you lack, or find a carcass or a moult, and the part is yours to use.
3. Call a mate, swim to it, rebuild the body in the editor. Removing a part refunds it in full, so experiments are free.
4. DNA you have not passed on is what death takes. That makes "one more kill" or "mate now" the running decision.
5. Fill the bar: the camera pulls back, the giant from the background is now in the water with you, and soon it is lunch.

## What came back from Spore, what stayed from the kids' game, what went

Checked against `mudpuppy-tablet/docs/rules/learning-games-ten-million-babies.md`.

| | Kids' game | Here |
|---|---|---|
| Earning | Eat; about one question a generation; pearls and a shop | Eat and kill |
| Parts | Born by luck, kept as family traits when they help | Taken from the animal that has them |
| Body | Choose which baby to be: honest natural selection | Built in an editor: Spore's way, and not how evolution works |
| Danger | Hunters and starvation | Hunters; no starvation, but death costs DNA |
| Diet | Born and inherited | Your mouth decides: plants, meat or both |
| Science | Lessons, questions, a narrator | Short notes on what you kill, dates, real places |

Kept: art, animals, eight seas, giants as shadows, hunters that tire, going on as a sibling, carcass, bloom, mudslide, dead water.
Gone: questions, lessons, narrator, emoji, stars, pearls, shop, hunger.

## Second round (Collins, Dec 2026)

His notes after playing: no loose parts on the premade animals; an oval body from the first evolution; the order of the parts has to make sense; sizes and
docking points; enemies must turn as well as you do; many more enemies; a card for each first kill and a species book; carnivore, herbivore, omnivore said plainly.

- **Two bodies.** Generation 1 is a painted real animal and shows no parts. From generation 2 the body is an oval whose pattern comes from that animal.
- **Sockets.** Back and belly carry a row of sockets and each end has one. A part of size n covers n of them. Power by size is 1, 1.8, 2.5, 3.1, so many small
  parts beat one big one per socket, and one big one does what small ones cannot (pierce a shell, see far). The end sockets take any size.
- **Movement follows physics.** At millimetres water is syrup: cilia and flagella work and fins do nothing. At centimetres it turns round. So everyone starts with cilia or
  a flagellum, and the editor says how well each part works at your present size. Legs and bristles work on the floor.
- **Mouths are tools.** Each says what it eats. Comb and pore cannot bite; a radula strips mat; a cone crushes shell.
- **Every animal bends along a chain of joints, head first.** Walkers push off the floor and come about. Drifters never turn round. `tests/sim.test.ts` holds the limit on how fast any of them may turn.

## Decisions

- **Placement matters.** Tails and flagella push properly only from the back end. Spines stab and plates block only where they are.
- **Sight is a part.** With an eyespot the sea is mostly fog. Vision is one theory of why the race began, so it is also the first purchase.
- **Hunters are beatable.** They lunge, then tire. The answer to a bigger animal is timing, then a better body, then size.
- **Grazing is a full route**, not a worse one. Plant eaters find parts as moults and win by armor, spines and speed.
- **Blood is its real color**: blue copper blood for arthropods and molluscs, red for vertebrates, violet for priapulid worms.
- **Invention is labelled.** Venom on anything but a jellyfish and the electric organ are called speculation where you read about them.
- **The card is a reward, not a lesson.** It pauses the sea once per species, closes on a click, Space or E, and can be turned off from the card itself.
- **The eras are in date order, the guests are not always.** A few animals appear outside their exact date to fill a niche
  (Omnidens, 518 Ma, is the last apex at 490). Each note gives the true date and place.

## Guardrails (tests)

All nine animals reach the shore in over 10 and under 60 minutes with 12 to 24 kinds of part; hard kills more than easy; floating still never
leaves the first sea; a body that never changes takes over twice as long and dies about five times as often as one that evolves.

## Third round: an arms race that races back (2026-12-19)

What was wrong: the bots ended nearly every run with 30 of 31 parts, so all builds met in the middle; the sea never reacted; giants were big ordinary hunters; a second run was the first again.

- **The sea answers habits.** What you do most is counted, and at each mating the strongest habit is answered (shells, thorns, speed, hardiness, crushing jaws, aim, toxic algae). The answer is announced in the editor, where it can be designed against.
  An answer nobody needs any more fades, and a new sea forgets some.
- **Two real places, one choice.** The card says what each costs (its water, its giant) and gives (parts you lack). Two offers never share a giant.
- **A line remembers twelve kinds of part.** Choosing is the point. Wearing a part keeps it.
- **Combinations are visible before they are owned**, with the missing part as a silhouette.
- **A giant is a fight about timing.** It warns, strikes and, if it missed, is spent for four seconds. Bites hardly mark it otherwise, and clinging gets you thrown off. It must never use the plain lunge of small hunters (it did at first, up close; `tools/trace.cjs` found it).
- **Plant eaters** are noticed from less far, hurt less and grow faster, because they cannot bite their way out. Hunters meet two more hunters.
- **Eating opens beginnings.** The book is kept across runs; three of an animal lets you start as one.

Guardrails: every giant is beatable, and a bot that fights properly (about 70%) clearly beats one that only charges in (about 40%); an ordinary run meets giants, is answered and builds combinations (`tests/meet.test.ts`); a bite takes health.

## Fourth round: more of everything, and a film to open it (2026-12-19)

Asked for: more levels, more parts, more enemies in each, better graphics, an intro, and not to worry about the money.

- **A second chapter.** The shore is now the end of the Cambrian, not of the game. Three Ordovician steps follow (478 to 445 Ma) and end with the first great dying. Why there: it is where the straight-shelled giants and the sea scorpions live, so the enemies change shape, not only size.
- **Every step is a choice**, two or three real places. The Baltic has no jawless fish in it because none are known from there.
- **A fifth way of fighting.** The big cephalopods throw out their arms and reel you in. Dash to break the grip. Up close there is no safe angle, or charging in would beat them.
- **Water that shrinks.** Ice comes down, or the sea drains. Both are the real cause of that extinction, and both push you toward the floor.
- **Twelve parts, each with a job nothing else does** (tentacles hold, helmet stuns, ink hides, brood pouch saves your DNA, the lantern opens dark water...).
- **Depth is painted, not blurred.** Four layers move at their own speed. Layers repeat by overlapping soft edges, never by mirroring: a mirrored rock reads as a face.
- **Blood is thin.** With three times the animals, the old opaque puffs hid the fight.
- **Films are wordless.** In a first shot, the animal must already be in the still: a video model asked to invent one gives it a seal's face or a whale's tail.

Guardrails: giants are judged all together (12 fights each, 8 threads): careful play wins about 8 in 10, charging in under half as many.

## Fifth round: lines that can die out (2026-12-19)

Asked: what do people like about games like this, how do we make it better, and can it have a roguelite element.

What players and reviewers say (sources in `notes/Arms Race round 5.html`): the cell stage is loved for a body you build that changes how you play, and for outgrowing what hunted you; it is faulted for being short, easy and impossible to lose. The closest rival, *Everything is Crab*, is praised for a creature that visibly becomes its choices and for a sea that lives without you; it is faulted for upgrades so frequent that each one means little, for a few best builds, for bosses that never change and for late difficulty made of bigger numbers.

Decisions:

- **A death has to cost something, and so eggs are counted.** Three. The first brood in each new sea lays one, so mating is worth it and a good sea repairs a bad one. The endless game stays exactly as it was.
- **Few choices, each one large.** About a dozen in a run. A mutation always gives and takes; none is a plain plus 5%.
- **Two of them make a third thing.** The card says so when you hold the other half.
- **You see it on the animal.** Glass, thorns, stripes, green skin, a glow, a bigger mouth, a bigger body.
- **The road is a bet.** Each way on carries a risk and a prize as well as a place.
- **What you lose comes back.** An extinct line turns up in the sea where it ended, in the body you gave it, and eating it offers you its mutations.
- **Unlocks add variety, never strength.** Sixteen mutations open by deeds. There is no currency and nothing to grind: the first line starts as strong as the hundredth.
- **The ladder changes rules**, one at a time. Winning opens the next.
- A choice ignores clicks for its first half second: it can appear in the middle of a fight.
- Leaving and coming back never rerolls: the choice, the ways on and the eggs are all in the save, and it is written at every death.

Measured (bots, 24 runs each): Gentle won 24, Fair 16, Hard 8 won 2. A won Fair run is about 12 choices. Alone, over three seas, most mutations are worth between 0.8 and 1.5 times none; Pack hunters was 2.4 and was cut back.

Guardrails: `tests/mutations.test.ts` (each rule by itself, including that the endless game knows nothing of it) and `tests/runs.test.ts` (36 whole runs: gentle is gentle, fair can be won and lost, the top is harder, a run fits in an evening).

## Sixth round: more to choose from, and a better-looking animal (2026-12-19)

Asked: more options for each thing, and better graphics.

Decisions:

- **Forms, not more parts.** The part list was already long. Each of 39 parts now has two more forms at the same price. A form must gain something and lose something against each of the other two; `tests/forms.test.ts` checks that for all of them. No unlocking: knowing the part is knowing its forms.
- **No armed mode.** Placing or clicking a part opens the bar over it, and the three forms are there as pictures. The next part of that kind starts in the form last chosen.
- **The animal was the worst-looking thing on the screen**, because its parts were tinted grey and did not belong to the body. Now a part has the skin's color where it meets the body and a second color at its tip, its lower edge fades into the skin, and there is a soft shadow under it. Six parts that were drawn by code (eye, hairs, slime, venom, pigment, shock) are painted.
- **Skins are free and change nothing but looks.** A start has its own, so 27 beginnings do not end in nine bodies.
- **The year can be seen.** A condition used to be a line of text at the fork. Ash falls, the tide is red, shed skins drift.
- **Four cards instead of three**, because with 60 mutations a choice of three missed pairs too often; and a paid second look, dearer each time, so that DNA competes with the body for it.

Measured (bots): Gentle won 16 of 16, Fair 21 of 32, Hard 8 3 of 16. Alone, over three seas, the new mutations are worth 0.8 to 1.3 times none, the new pairs up to 1.9. Splitting and Scar tissue pay in eggs and DNA, which that measure does not see. 60 frames a second at 2560 x 1440.

The speed tool used to set health to a million, and the HUD draws one heart each: its old numbers (52 to 58) were mostly that.

## Seventh round: a fight you can read, and a body with a shape (2026-12-20)

Hourly round. Weak after round 6: care did not pay, and every body was one oval.

- **Why care did not pay.** Giants warned before a strike; ordinary hunters did not, and biting a tired one woke it. There was nothing to read and nothing to gain. Now a hunter draws back, glows and opens its mouth (0.62 s on Fair, 0.42 s at the top of the ladder). For the last 0.3 s it has chosen its line: moving then is what saves you. A miss gives a dash of breath back and leaves the hunter spent for about 2.6 s, taking 1.6 times the damage, and bites no longer wake it. A hunter that misses a plant eater lets it go. A strike that lands does 3.8, not 2.
- Same light as a giant's warning, so one thing is learned once.
- **Shapes are free, and the oval is still what follows the first animal** (Collins asked for that oval). Each of the other eight gains one thing and loses one. They multiply the back and the belly separately, so sockets, handles and skins all still work.
- Fixed: an animal hit twice in the instant it died paid out twice; a lost line could give two mutations.

Measured (`tools/tune.cjs`): a strike lands on a still player 99 times in 100, on one who steps aside 36. Fair, before: careful pilots won 31 of 48 with 4.4 deaths, careless 30 of 48 with 4.3. After: careful 57 of 80, careless 27 of 56. The careful bot had to learn to dodge for this; that same bot on the old rules won 22 of 32 with 4.1 deaths, so part of the gap is the rules' and part is a pilot who uses them. Hard 8, careful: 10 of 32. One batch of 24 is worth little: careless bots won 13 of 24 and then 28 of 32 on the same rules (strike 2.8), so the strike was raised and measured on 56 and 80 runs. `tests/runs.test.ts` now compares deaths a minute, which hardly vary, instead of wins.

Guardrails: `tests/strike.test.ts`, and careless play must cost at least a third more deaths a minute in `tests/runs.test.ts`.

## Eighth round: eating feels like eating, and no more faces in the rock (2026-12-20)

Hourly round. Weak after round 7, seen on screenshots: eating was numbers popping off, your young were copies of you at nearly your size, and the backdrops were mirrored.

- **Backdrops go on into themselves.** The rule "never mirror" held for the other layers but the backdrop itself was flipped at every repeat. All 25 are now joined end to end along the path where the two ends differ least (`tools/art/tile.py`). The join takes 12 to 30 percent off the width, so a picture comes round a little sooner.
- **A mouth pulls.** Food it can eat, in front of it and close, is drawn in. The Feeding current mutation still reaches about five times as far. Poisonous algae are never pulled in: eating those has to stay the player's own mistake.
- **You can see it go down.** Each mouthful swells the body on its way from mouth to gut (0.7 s), bigger for bigger bites, capped so that a feast does not turn the body into a ball. The first animals are paintings and do not swell. Mouthfuls in a row sound a rising note.
- **Young hatch at half their old size and take 80 seconds to grow up.** You can tell at once which one is you. If you go on as one of them it is full size, as before.
- **A big kill slows the water for an instant**, at most once in four seconds, and longer for a giant. Without the limit it happened about once a second and felt like lag.

Measured (bots): Fair careful 26 of 40, careless 18 of 40; Hard 8 careful 9 of 24; Gentle careless 24 of 24 without a death. Within luck of round 7. 60 frames a second.

Guardrails: `tests/feed.test.ts`.

## Ninth round: a sea with something in it (2026-12-20)

Hourly round. Weak after round 8: about 90 animals were alive at any time, but over a circle 3800 across, so the part on the screen was often bare; and small swimmers spawned in a bunch that fell apart at once.

- **Shoals.** Small swimmers follow one of their own, each with a place beside it. If it dies the next takes over. One that takes fright frightens them all, each on its own line, and they close up again when it is over. They flee what frightened them: before, prey chased by a hunter near the player fled the player.
- **The sea comes to you.** When fewer than two animals move on the screen (or fewer than six, for two seconds), a calm shoal from far off is set down just outside the edge of the window, on the side you are heading for, and swims across. It is moved, not added, so there is no more life or food than before. `Sim.half` is told the real width of the window, so nothing pops up on a wide one.
- Rejected: simply more animals. It costs frames and makes the crowded seabed worse.
- The care check moved from `runs.test.ts` to `care.test.ts`, with 24 runs a side instead of 16 and 12. It failed once by luck; the limit (a third more deaths a minute) is the same.

Measured, 8 minutes a sea in all eleven, four animals: fewer than two moving animals on the screen 11.5% of the time before, 2.5% after; animals alive in the whole sea about the same. Fair: careful 80 of 108, careless 48 of 108. Hard 8, careful: 8 of 24. 60 frames a second.

Guardrails: `tests/shoal.test.ts`, `tests/care.test.ts`.

## Tenth round: growing turns the tables (2026-12-20)

Hourly round. Found by measuring: an ordinary hunter only let go of a player 1.5 times its length, and none was ever that short. So every hunter hunted you at every size, in every sea, and from the Last Cambrian Sea on they were all exactly the same length, shorter than a grown player. Growing is the heart of this kind of game and it changed nothing about who was afraid of whom.

- **Size decides.** A hunter no longer than you (`EVEN` 1.02) lets you be. One clearly shorter (`RUNS` 1.15) turns and runs, if you can bite: plant eaters are left alone but frighten nobody. Giants and lost lines fear nothing. A stretched body counts for a little, so length is not a trick.
- **Hunters come in all sizes**, 112 up to 170 or more, instead of one size a sea. You have to look at which one it is.
- **The sea stays dangerous.** Harmless hunters do not count toward how many a sea keeps, up to four extra.
- **Yesterday's hunters.** When you outgrow a sea, four of what hunted you there are in the next one at half your size. Eating one pays 4 DNA more, and says why.
- A frightened hunter brakes and wheels round. The first version swam straight at you while turning.

Measured (`tools/tune.cjs fear`, carnivore): newly arrived, 100% hunt you, as before. Full grown, 34 to 65% do and 18 to 36% run; before, 100% and none. Fair: careful 52 of 80, careless 35 of 80. Hard 8, careful: 10 of 24. 60 frames a second.

**Correction to rounds 7 and 9.** Deaths a minute over whole runs flattered careful play, because careless runs end early, before the long seas. With eggs that never run out and 14 minutes each, three batches of 20 a side: before this round careful 0.42 and careless 0.65 deaths a minute, after it 0.33 and 0.50. So care is worth about 1.5 times, not 2 or more, and this round did not change that. `tests/care.test.ts` now measures it this way, pools up to three batches, and asks for 1.25 (it asked for 1.3 of the flattering number).

Guardrails: `tests/fear.test.ts`, `tests/care.test.ts`.

## Eleventh round: grazing on the move (2026-12-20)

After round 9, a shoal gave a hunter something to chase. A grazer could swim through it without anything happening.

- **Pick a line through the shoal.** A plant-eating mouth sees pale plankton flickering behind feeding swimmers. Dash within 115 units of one and it scatters, leaving a mouthful drifting in the current for nine seconds. The alarm spreads through the group. Only the swimmers you passed close to leave food.
- **Turn back or keep chasing.** A second pass can catch swimmers on the far edge. Each needs 30 seconds to feed again. The loose plankton counts toward the sea's normal food supply and goes through the same mouth, growth, DNA, sound and mutation rules as any other plankton.
- A meat-only animal sees the ordinary shoal. The cue follows the mouth you build, including a mixed diet. No new control or save field.

Guardrails in `tests/shoal.test.ts` cover distance, repeat dashes, diet and eating the loose food. The regrouping fixture now lets the last alarm expire before it sets a long travel timer. The same timer controls flight.

## Eleventh round: grazing is something you do (2026-12-20)

Hourly round. Half of the starting animals can graze, and grazing was the dullest thing in the game: algae in loose clumps of two to four, then empty water. A pilot who sees only the screen had nothing to eat in sight 30% of the time.

- **Drift lines.** Nearly half of the algae now gather in long winding rows of 8 to 12, as floating things do where water meets water. You see a route and swim it.
- **One is always ahead.** When a plant or mixed eater has had almost nothing to graze in sight for about a second, algae from far off are laid out as a line just off the screen, on the way they are going (`lead()`). Nothing appears on the screen and no food is added.
- **Full flow.** Algae and plankton eaten less than 1.5 s apart count as a row. At ten you swim 15% faster and each mouthful pays a third more than the first did. A pause or a toxic one ends it. The words "in full flow" and a trail of bubbles show it; one hint explains it.
- **Paid for.** There are more mouthfuls, so each is worth less than before: 0.68 of the old value alone, 0.9 in full flow. The first version kept the old value and plant eaters earned 70% more.

| | Before | After |
|---|---|---|
| Plant eater, sees only the screen: nothing to eat in sight | 30% | 3% |
| the same: mouthfuls a minute | 68 | 113 |
| the same: DNA a minute | 109 | 160 |
| Plant eater, the bot: DNA a minute | 119 | 133 |
| Plant eaters, a whole Endless game (9 animals, one run each) | 47 min | 44 min |
| Fair, careful and careless | 52 and 35 of 80 | 26 and 18 of 32 |

The bot looks farther than the screen, so it hid the old problem; `tests/eyes.ts` does not. Meat eaters are unchanged. 60 frames a second.

Guardrail: `tests/graze.test.ts`.

## Twelfth round: stalking (2026-12-20)

Hourly round. Prey used to bolt when you were 210 away, whichever way it faced and however slowly you came, and the only way to hunt was to chase. A pilot who came round behind and slowed down earned 35 DNA a minute, against 63 for swimming straight at things.

- **Animals see ahead and poorly behind** (`shown()`). From straight behind, prey lets you come more than twice as near before it bolts; slow water gives you away less; a dash tells everything. Hunters that have not noticed you follow the same rule, more weakly. Giants do not.
- **You can see where it looks** (`gaze()`). A soft fan of light in front of the nearest animal that has not seen you: pale for prey, red for a hunter that would hunt you. One at a time, and only close by.
- **The pounce.** An animal that looks elsewhere needs 0.6 s to understand a dash, also when its shoal takes fright. Then it flees.
- **Caught unawares.** The first bite on an animal that has not seen you hits twice as hard. If it dies within 1.5 s it leaves two or more extra pieces of meat, and the shoal is not alarmed by the death. The Ambush pair of parts used to give the double bite; it now gives triple.

Hunting only prey, 60 runs of 90 s a pilot (40 for the old rules), DNA a minute (`tools/tune.cjs stalk`):

| | Before | After |
|---|---|---|
| straight at it | 63 | 78 |
| dashing at it | 93 | 118 |
| stalking and pouncing | 35 | 117 |
| creeping, no pounce | not measured | 94 |

Two batches of whole runs on Fair (the second on the final rules): careful 28 and 23 of 32, careless 18 and 17 of 32. Deaths a minute over equal time, final rules, one batch: careful 0.27, careless 0.55. 60 frames a second. Single batches of that test have ranged from 1.2 to 2.7 times, so it does not show by itself that care pays more than it did. The careful bot also stalks now.

The walk failed about one time in eight, later more often, on the choice of a sea: it clicked 0.3 s after a pause, and the cards take no click in their first 0.35 s. The walk now waits. The game was right.

Two sessions each made a round 11. They fit together: plankton shaken from a shoal counts toward full flow. The other session's notes are in `notes/2026-12-20-personas-round-11a.md`; my round 11 had overwritten them.

Guardrail: `tests/stalk.test.ts`.

## Thirteenth round: a body that reacts (2026-12-20)

Hourly round. Looked at every screen of the game side by side: the animal you build was the stiffest thing in it. Its parts moved with the water and knew nothing of what went on. Half the charm of Spore's cell is that it looks back at the world.

- **It looks** (`src/life.ts`, `feel()`). Eyes and eye stalks lean toward what matters: a hunter that is after you first, then food, then a mate. The young look at you when there is nothing better. Eyes widen with fear.
- **It opens its mouth** for what it can eat, in front of it, about a body length before it gets there: grasping arms part, tubes reach out.
- **Spines and hairs lie back** at ease and stand up when something hunts you, quickly up and slowly down.
- **Wounds show on the skin**, up to eight bites, always in the same places, and go as you heal. Health can be read off the animal.
- The body narrows a little in a dash.
- All of this is looks. `src/sim.ts` does not read it and did not change; a test holds that. In the editor and the gallery parts stand as before. The painted first animals have no parts and only follow the old motion.

Also, left from round 12: a slow key (Shift, can be changed; a line of keys that already used Shift gets C), so that stalking works on the keyboard, and the light in front of a hunter is clearly red.

The test on turning failed about once in twenty runs: it took a far shoal being set down out of sight (round 9) for an animal snapping round. It now judges only what can be on the screen.

60 frames a second. Guardrail: `tests/life.test.ts`.

## Fourteenth round: terrors, the deep past and the ice (2026-12-20)

Asked for while playing. In order:

- **Young and eggs explained.** An egg is a life; a young one alive is +5% DNA from food each and keeps your DNA when you die. The HUD and the editor say how many and why.
- **Terrors** (`src/terror.ts`, `src/dread.ts`): five giant events, from the third of a sea on, never in the first sea. Each has a counter: ride the pass, bite the maw's lip as it pulls back, ink or shock the stare, ram the chase with a front weapon. Beating one gives a trophy part nothing else gives.
- **Every first kill of a species gives an organ**, shown on its card (or as a moment when cards are off).
- **The deep past** (`src/deep.ts` rules, `src/deepdraw.ts` drawing, `src/origins.ts` the ten origins). The first death of a lineage plays a rewind to four billion years ago. You choose an origin of life (RNA world, metabolism first, membranes first, alkaline vents, clay, iron-sulfur, a warm little pond, the primordial soup, tidal pools, seeds from space), each with a real person and date and a start of its own, and a 12-second film that ends on a bubble with a gold strand; the game picks up on that same bubble and pulls back. First life: eat letters, shake off parasite strands by dashing, fight other bubbles for fat; three divisions, an invention at each (several marked as guesses), then take a purple bacterium in alive: the first mitochondrion. The cell: three divisions, anything eaten has a 1 in 10 chance to stay (mitochondria, a chloroplast, a spirochete). Then the daughters stay together, and the line comes back to the sea where it died, with what lives inside it (small lasting boons) and the DNA it made. After the first time, a lineage can start there.
- **The ice** (in `src/sim.ts`). The last sea of a run, grown, no longer opens a way out: the ice comes in waves of about 45 seconds. The ice presses down, dead water rises, starving hunters come straight at you; from wave 2 a terror too. After each wave a crack opens for 30 seconds: swim up through it and the run is won, or stay. Waves lived through count for every later run: 1 an extra egg, 2 forty DNA, 3 fifteen per cent more health, 5 a trophy part.

Measured: bots through the deep past in 3 to 8 minutes. Whole runs (`tune.cjs 30`): careful 26 of 30 won, hard step 22 of 30. A careful bot left in the ice dies four times by the end of wave 2.
Guardrails: `tests/deep.test.ts`, `tests/ice.test.ts`, `tests/terror.test.ts`. Films cost $18.03 of pictures and clips this round (over the usual ten), plus about $2.87 before.

## Fifteenth round: the deep past, closer and fuller (2026-12-20)

Played in real time (`tools/cell.cjs`), the deep past was an empty screen: the camera sat far out, so your bubble was a speck, and food was spread over a field twice the size of the view, so most of the time there was nothing on screen. That is the opposite of Spore's cell stage, which is crowded and close.

- **Camera closer**, tied to your size: you fill about a tenth of the screen's height, and it pulls back as you grow.
- **The world kept near you** (1,500 to 950 units), and **food in patches**: letters and bacteria come in clumps of 3 to 8, so you graze a patch, then hunt the next. More letters around (70 to 100), more bacteria (42 to 56), fewer vents (5 to 3).
- **Swallowing you can see**: what you eat is pulled into you and shrinks, then sits inside as a bubble that fades over three seconds (green for algae, gold for fat).
- **The ringed hunter warns you**: it slows and a red ring tightens around it for most of a second before it lunges. Before, the lunge came with no sign.
- **Far life**: dim shapes of cells and strands drift behind the play, so the water feels alive.
- **Divisions cost more** (first life 40/56/72, the cell 60/78/96), because food is now easy to find. The test bot still gets through both stages in 5 to 6.5 minutes, with no deaths.

Tried and taken out: a glow at the screen's edge as the ice and the dead water close in. It did not show in the screenshots.
Frame rate in both stages: 60.

## Sixteenth round: you can see the ice close in (2026-12-20)

The ice waves were felt but not seen: in wave 1 the ice sat just above the screen and the dead water just below it, and the dark around you (the hole of light your sight makes) hid both edges anyway. You were hurt by a thing you never saw.

- **The camera pulls back in a wave** (`Scene.pull`, to 0.72 of the usual closeness, eased) and comes back in the calm. Spawns stay off screen, because the sim takes its half-width from the camera.
- **The ice lets the daylight through**: the dark is lifted in a band along the underside of the ice, so the icicles show however deep and dark the sea is. A fainter band lifts it at the dead water, so its purple shows.
- Nothing about the rules changed: the same waves, the same band, the same damage.

Tried and taken out in round 15: a glow at the screen edges. This round's fix lights the ice itself instead.
Measured: 60 frames a second in wave 2 with a terror on screen; tests pass (ice, terror, sim, care, runs, deep, unlocked1).

## Seventeenth round: a bug found by playing (2026-12-20)

The whole-game walk (`tools/walk.cjs run`) had stopped passing since the deep past went in, and nobody had noticed because round 14 ran only its other parts. Following it up found a real bug: the trip to the deep past that a first death owes was kept even when that game ended. Die once, quit to the title in the seconds before the rewind, start Endless, and Endless opened on "4,000 million years ago" instead of the sea. The same happened to a new lineage after a lost one.

- Fixed in `src/main.ts`: the trip owed is dropped whenever a game starts (`begin`) or the grave, title or start screen opens. It is owed again at the next first death of an Extinction run, so nobody loses it.
- The walk waited 9 seconds for the grave; the extinction moment lasts 9 seconds, so it now waits up to 15.
- The walk's waits now say which screen they found instead of a bare timeout.

Checked: `walk.cjs run` passes again with no page errors; the deep walk still goes first death, rewind, origins, film, both stages, and back. The long run test (`runs`) passed alone in 106 seconds; run beside the other long tests it once timed out at 210, from load, not from this change.

## Eighteenth round: four ages, each with its own parts, and films between them (2026-12-20)

Asked by Collins: "parts differences between ages and how those transitions work, and probably transition videos".

What was wrong: the first sea, the Ediacaran garden ("nothing here hunts yet"), offered 26 parts, among them harpoons, mines, clubs, blades and stinging lashes, because the weapon parts had been spread over every animal. Three quarters of all parts were on offer by the third sea, and the three Ordovician seas brought nothing new. Moving from sea to sea was the same card every time.

- **Four ages** (`src/ages.ts`): the Ediacaran garden (before 539 Ma), the Cambrian begins (539 to 521), the arms race (521 to 485), the Ordovician (485 to 443). Every part has the age it first turns up in the rocks and a one-line note saying what the record shows, or "a guess", or "the game's invention".
- **An animal gives only the parts its age has** (`Sim.closed`): kills, moults, carcasses, lost lines and the thief mutation all go through it. Parts you already have are never taken away. New parts by sea, before and after: 26, 15, 10, 6, 1, 1, 0, 1, 0, 0, 0 became 12, 11, 22, 4, 2, 2, 0, 1, 4, 1, 0.
- **The Ordovician has its own parts now**: chambered shells, swimming paddles and pincers (sea scorpions), shearing teeth (conodonts), sucker mouths and ink. They were Cambrian before; they are not any more.
- **The sea choice says when an age begins**: "A new age: ...", and the parts new to it come first, outlined in gold.
- **Crossing into an age**: its film the first time (any click skips it), then the age screen: what the age was, and each new part with what it does, its fossil date and the animals here that carry it. Seen once, the film is offered as a button instead of forced. Out of the deep past, a film of cells staying together and becoming the first animals.
- **Three new films** (`tools/art/films.cjs`: a_garden, a_burrow, a_eyes; 13 seconds each, wordless). Two shots were made again: a trilobite eye drawn as a cartoon eyeball, and a starfish 535 million years ago.

Measured: tests pass (a new `tests/ages.test.ts`: every part has an age and a note; every new age opens with at least four new parts in every sea of its first step; every part can still be found; nothing from a later age drops in the garden). The deep pilot and giants tests time out only when the whole suite runs at once and pass alone. `tools/ages.cjs` walks every move between ages with no page errors.
Bots over whole runs, 40 each against the old code: careless 31 and 31 won; the hard step (9) 25 against 28, and 15 of 30 in another batch. The hard step is a little harder, because the Cambrian lost cutting teeth, pincers and suckers.
Money: $3.75 for the films (nine clips, two made again, three cuts).

## Nineteenth round: the screens at a Steam Deck's size, and nothing of the demo sea over the menus (2026-12-20)

The first hour of the hourly run (`notes/HOURLY.md`, asked by Collins: "ui improvement ..."). Every screen was walked at 1600 x 900 and,
with a new tool (`tools/deck.cjs`), at the Steam Deck's 1280 x 800 and at 1920 x 1080.

- **The first-animal screen ran under its own detail panel at 1280 x 800**: the nine columns of animals could not shrink below their
  words, so the omnivores' last column sat behind the panel. Every column may now shrink; names shrink with their card (never broken
  mid-word, never under 11.5 px); below 1500 px wide the grid takes more of the width from the panel.
- **The demo sea behind the title and the start screen wrote its words over the menus** ("caught unawares", "+2"): the bot's events went
  through the same floating text as the player's. Only the player's sea writes now (`say` in `happen`).
- **The sea choice names the part you point at**, on the card itself, on a line of its own that keeps its height (so the icons never
  jump under the pointer). Before, the names were only in a tooltip, late with a mouse and never with a pad.
- **The walk had been stopping since round 18**: the first age's film and screen now come after the birth mutation, and the walk waited
  for the sea. It now clicks through a film and an age screen the way a player does.

Measured: 136 tests pass; the whole walk, the Deck walk at both sizes and the first 50 seconds by `npm start` (`tools/play.cjs web`) pass
with no page errors. The desktop launch was not run this hour (its window opens on Collins's screen).

## Twentieth round: what buyers of games like this praise and hate (2026-12-20)

Research, no code. The ten most helpful positive and ten most helpful negative English Steam reviews of Everything is Crab, Sipho,
Thrive, Spore, Feed and Grow: Fish, Maneater, ABZU and Cell to Singularity (Hungry Shark, flOw and the original Ecco are not on Steam;
Steam's review endpoint refuses scripts, so the community pages were read in the browser). Page: `notes/Evolution Cambrian Explosion round 20.html`.

- **The nearest rival is dropped for sameness**: six of Everything is Crab's ten most helpful negative reviews say every run is the same
  (one map, the same enemies, three builds that work, harder = bigger numbers). Its most specific wish: enemies that evolve from their
  own pressures. That is this game's idea; it should lead the store page and the trailer.
- **Two of their faults are ours**: five of our eight hard steps only change numbers; and every bot run in `npm test` ends holding exactly
  38 kinds of part whatever animal it began as, which needs measuring before it is called a fault.
- **What buyers praise**: a Spore successor (Spore's top positive reviews are all "make Spore 2"), beauty and music (ABZU), charm and facts
  (Crab, Maneater's narrator), growing to eat the hunter you hid from (Maneater), real biology and the clade tree (Thrive).
- New prompts in `notes/HOURLY.md`: V (same body every run?), H (harder that thinks), E (the sea evolving, seen), X (the top hunter as
  the goal), Y (the tree of every line), Z (real animals as goals); and the store's first line in G.

## Twenty-first round: where a stranger would quit (2026-12-21)

`tools/stranger.cjs` plays ten real-time minutes the way a newcomer does (`npm start`, a fresh profile so the intro plays, the default
first animal, a few seconds on every card, chasing what is near, fleeing what comes) and reports the stretches with nothing new.

- **Observation:** the default Arrow Worm is a hunter, but a newcomer swims at the green bits first. Its mouth passed over algae and
  plankton for six minutes (369 s with nothing new; 10 of 91 eaten; never laid eggs) and nothing in the game said why.
- **Fix:** a mouth touching food it cannot eat sends `nofood` (player only, at most every 2.5 s, `Sim.noFoodAt`): "not food for you" at
  the mouth, and once a game a hint naming what this mouth eats. No rule changed.
- **Measured the same way after:** third sea, 13 generations, 17 animals in the book, longest quiet 35 s (the start screen).
- Also seen: Hatch waits about 30 s on "Hatching…" on a first visit (prompt W). The giant test fails by chance on a different giant each run
  (weakest at 0 to 3 of 12; prompt B). Page: `notes/Evolution Cambrian Explosion round 21.html`.

## Twenty-second round: the Hatch wait was the tool's (2026-12-21)

Round 21's stranger run showed Hatch sitting on "Hatching…" for 30 s. `tools/hatch.cjs` timed it on five fresh profiles (intro watched,
start screen read, a real pointer click): 0.36 to 0.51 s, 37 files, 60 KB. The 30 s was a Playwright click hanging for its default timeout
while the pilot, which logs only between actions, wrote nothing. No game change. Every click in `tools/stranger.cjs` now gives up after 3 s.

## Twenty-third round: outgrowing a sea is swum through (2026-12-21)

- **Observation** (`tools/crossing.cjs`, 4 frames a second from the last bite): the choice of sea replaced the sea 0.26 s after the bite,
  with its pictures blank for about 0.5 s; nothing in the sea marked the moment.
- **Fix:** `Sim.crossT`. The screen (never a bot, so the tests' runs are unchanged) sets 1.9 s when a choice comes in play: the sea steps on,
  the player cannot be hurt (`hurt` returns while `fork`), a banner "You have outgrown <sea>", the grow sound and a ring; then the choice.
  The frame loop's catch-all waits for it. A save loaded at a choice still opens it at once.
- **After:** 2.1 s of swimming; the choice opens with its pictures loaded. The new sea's background still crossfades from the old one over 3 s
  (by design, kept). Page: `notes/Evolution Cambrian Explosion round 23.html`.

## Twenty-fourth round: room on a body (2026-12-21)

- **Observation** (`node tools/tune.cjs builds 2 1`, `tests/builds.ts`): 18 whole runs ended carrying 28.7 kinds of part each, ten of them on
  every body; two bodies shared 0.59 of their kinds. A part past ten cost 0.3% speed, so carrying everything was free.
- **Fix:** `roomFor(tier) = 14 + 2 * tier`; every part past it adds `CROWD = 0.03` drag. The editor's memory line says "n of room parts
  before the body is crowded", red with the speed lost when over. `Bot.design` stops at the room.
- **After:** likeness 0.52, six parts on every body, 14 of 18 runs won (13 before); tests 136/136, fair 14/16 (15/16 before).
  12 + 2t at 0.035 reached 0.48 but the fair player fell to 10/16, so it was not kept. Still open: V2 (parts that are a real choice).

## Twenty-fifth round: why bodies end alike (2026-12-21)

Measurement only. `Bot.wild` (shuffled shopping, tests only) and `Trip.dnaLeft` were added to `tests/builds.ts` / `tests/counted.ts`.
- A random-order shopper (27 runs) ends as alike as the usual one (0.50 vs 0.52), same four parts on all: not the bot's habit.
- A run ends with a median 13,590 DNA unspent. DNA from food scaled by `1 / (1 + 0.35 * tier)` still left 5,056 and likeness 0.55, so it
  was removed: scarcity of DNA is not what would diversify bodies.
- Bodies end at exactly `roomFor(10)` = 34 parts: room is the only limit and every useful part fits. The fix is parts that exclude each other (V3).

## Twenty-sixth round: the critic (2026-12-21)

An AI reader (a sub-agent) saw only the newest screenshots (walk and Deck), two crossing frames and `promo/STEAM-PAGE.md`. Top problem: "The creature
I build always looks like the same blue pill with lumps, so the 'rebuild yourself and outgrow everything' promise never shows on screen."
Also: too many systems at once; the editor's grey "?" wall; cards over giant fights; the same sea twice in one choice (`54-ways`);
outgrowing a sea shows no pull-back. Would send a friend `12-china` (Amplectobelua lunging). New prompts P1, D2, K2, G2.
Fixed on the way: `askMate` no longer opens while `sim.fork` (the 1.9 s crossing swim).

## Twenty-seventh round: the blue pill (2026-12-21)

- **Observation:** the critic's "same blue pill" picture (`40-end.jpg`) was stale (no tool makes it now) and, like the walk's current end
  shot, showed one body copied ten times. Real final bodies (`node tools/tune.cjs builds 1 1 usual <json>`, drawn by `tools/lineup.cjs`)
  differ a lot by first animal and build. What made them look alike in play: the end line drew every generation 80 to 136 px long.
- **Fix:** `ending()` grows the slots left to right (92 x 64 to 162 x 114) and gives the last body 330 x 220 at the right. Each body's length
  is cut to fit its slot by how far its shell reaches (`shellBox`), and the slot clips the rest; pixels cannot be read back because the game
  runs from file:// in the desktop app. The walk's history is now designed per sea (`armsrace.design()`).

## Rounds 28 and 29: the walk answers late screens; no sea twice (2026-12-21)

- 28: `tools/walk.cjs` `mode('play')` answers a mutation choice or the mate question that opened after the step that caused it (3 stops in 6
  walks before, 0 in 4 after). Test tool only.
- 29: `Sim.weather` padded every run's choice to three by repeating the first place, with the same ruler when that place had no other; 35% of
  choices showed one place and ruler twice (`tests/ways.ts`, `node tools/tune.cjs ways`). Now it pads only with a place and ruler not yet
  offered, from any of the next places, and otherwise shows two (20% of choices). 136/136.

## Round 30: rival parts (2026-12-21)

- Round 25 found bodies ending alike because nothing competed for a place. Ten pairs (`RIVALS`, data.ts) are two ways of doing one job, of
  about the same worth, none of them a kit: jet / paddles, plates / hinged shell, lantern / pigment, compound / camera eye, gills / chambered
  shell, striking muscle / panic gland, acid / ink, legs / flaps, gut / brood pouch, touch bristles / pressure line. Adding one takes the other
  off (`clearFor`), DNA back. The editor names the rival on the card (red when it is on the body), shows the body without it while held, and
  says it on a line under the title. The first complete pair comes in age 1.
- Bots (`Bot.sides`) pick one side of each pair per lineage. 36 runs (`node tools/tune.cjs builds 4 1`): likeness 0.54 -> 0.42, Fair wins
  26 -> 23 of 36, deaths a minute Fair 0.26 / hard 8 0.61 (before 0.21 / 0.41). Tail / jet and plates / slime were tried first and dropped:
  lopsided, the bots on the weak side died half again as often (Fair 0.33).
- Editor warnings stand on their own line under the title (they had covered the brood line, then Hatch).

## Round 31: the sea answers, and you see it (2026-12-21)

- The sea's answer to how you hunt (`respond`, sim.ts) used to live only in the editor box; the animals it changed were placed out of sight.
  Now it is owed (`owedAnswer`) and shown on the next hatch, once a sea (`shownAnswer`): `showAnswer` picks three nearby animals that should
  wear it (small prey for shell / thorn / swift / hardy, hunters for crack / aim, the four nearest algae for poison), moves each with its
  whole shoal to 290-380 from you on your side, gives them the trait and a mark (`Npc.marked`, a dashed amber ring that fades).
- The `answered` event puts up the banner "The sea answers you: <what>" with why and what to do, and rings each one.
- Drawing: shells and thorns have a minimum size so they read on small prey; quick prey leave a wake.
- Trailer: the cell stage, the body editor and the answer are filmed from the real game (`deepTick`, `PARTS` on the page hook).

## Round 32: outgrowing is seen (2026-12-21)

- While `sim.fork` is open (the crossing, 2.6 s, then the choice) the camera pulls to 0.6, the sight dark lifts (`lift`), and `grew()`
  draws a pale ghost of the body at hatching length (100 * bulk) under you, with "you now" and "when you hatched" sizes.
- The critic's "same blue sliver" came partly from stale seas pictures (11-17, Dec 19).

## Round 33: the campaign, and the cell hands its body on (2026-12-21)

- Title: Campaign (begin(), then the origin pick, first life, the cell, the Cambrian) and one stage alone (`deepOnly`, `Deep.only`).
- The cell: `room` = 2 a cell, `held` = organelles of stage 1; `COLONY` is always the third pick and adds a cell (+2 room, +2 life, 6% slower);
  four divisions (`divs`). Drawn as joined cells behind you.
- `CELL_TO` (deep.ts) maps organelles to animal parts; `Sim.fromCell` places them on the real first body (oval, then addPart, both sides
  tried), extra cells become segments, the rest 30 DNA back with a reason; `takeCell` is a gift (no cost, no generation).

## Round 34: from splitting to sex (2026-12-21)

- The cell stage ends like first life: when open, `kin` cells (your own kind) come near; holding against one for 2.2 s fuses (`fuse`).
  First life ends by taking a bacterium in (the mitochondrion), the cell by the first sex; in the Cambrian a line calls a mate.
- `DeepView.split` (SPLIT s) shows a division before its choice: `dividing()` draws mitosis or a fat bubble pinching; `leave()` sends the
  daughters not chosen away, named. A division's events are handled before the choice is shown.

## Round 35: organelles more intricate, not bigger (2026-12-21)

- `UPGRADE` (deep.ts): two levels for each cell organelle, each an Invention with `lv`. `Deep.lvs`, `lv(k)`, `up(k, a)`; effects in speed, turn, gulp, sight, heal, `reload`, dart reach and damage, food, shell guard.
- Picks in the cell: a new organelle while there is room and an upgrade, then Stay together; when full, two upgrades and Stay together. An upgrade takes no room.
- deepdraw.ts draws each level as structure; darts are capsules along the front that refill with the reload.
- data.ts: Megalograptus has grasp (its catching basket) in place of spine.

## Crew round F3: the one that got away (2026-12-21)

A survivor used to look like its neighbours once its health bar went away. Now a mouth hit leaves two cuts.
The cuts narrow and turn ivory over six seconds. Lose sight of that swimmer for over two seconds and its next
appearance briefly tells you which individual you bit. Only one name appears at a time.

- `scar` in sim.ts projects the contact onto the spine and remembers the flank and position. A second bite
  in the same spot reopens it. Each body keeps at most five marks. A new body or sea clears yours.
- draw.ts follows the bending spine. On painted animals the ends are inset to keep the cuts off antennae.
  Sightings are keyed by the individual. No extra random draws, damage, healing, rewards or save fields.
- After you have been bitten, the trilobite card asks how a survivor could have got its scar.
- Tests in tests/scars.test.ts and two views in notes/screens/scars-{fresh,return}.jpg. Existing paintings,
  procedural marks, no art spend.

## Round 36: each sea leaves its mark (2026-12-21)

- `Sim.lifeIn` counts bites taken, seconds on the floor and in open water, plant and meat food in this sea; reset in go().
- `Sim.evolve()` (called by offer) gives one build in an empty layer, free (`Genome.gift`, subtracted by `gifted()` in genomeCost), and drifts the hue; `Sim.mark` keeps what, why and the body before, which the crossing ghost (draw.ts grew) draws and the banner names.

## Crew round F4 (2026-12-22) — the hunter comes back

Two Anomalocaris swim into view. One put a scar on you. A coral name and a moving pointer pick it out
for 2.8 seconds after more than two seconds away. Grow a biting body big enough to turn that individual
into prey and the name flashes up in green, even if you never lost sight of it. Killing it earns a
personal message. A survivor you wounded still gets the ivory name.

- Sim.hurt records a damaging, survived bite against the individual in a weak map on the current body.
  A new body starts fresh. The ordinary fear rule and the message share the same size check.
  Momentary dread and rush cannot take credit for growth. Giants and lost lines stay dangerous.
- Scene keeps one caption, giving a returning attacker priority over wounded prey. The pointer follows
  the animal while the label slides inward at the screen edge. No new command or balance change.
- tests/scars.test.ts covers twins, temporary fear, growth, giants, the kill and a new body.
  tools/scars.cjs stages the two encounters in notes/screens/scars-{hunter,reversal}.jpg.
  Existing animal paintings and animated canvas type. RFab spend $0.

## Round 58: the cell stage teaches the cell (2026-12-23)

Collins, after playing it: lines came far too often; keeping daughters should be its own colony track and the way to the first sex;
chloroplasts only with a wall; wall and chloroplasts should choose what you become in the Cambrian; cilia should be findable after the
whip; and above all, "the whole cell game's point was to teach about organelles and what they do".

- **Organelles** (`ORGS` in `src/deep.ts`): nucleus, ribosomes, ER, Golgi, lysosomes, peroxisomes, centrioles, mitochondria, chloroplasts,
  three levels each, the true job of each being its effect (nucleus: room for parts; ribosomes: mending; ER: less harm from stings and
  poison; Golgi, after ER: reload and a life; lysosomes, after Golgi: faster digesting; peroxisomes: fat food; centrioles: turning, and
  level 2 needed for cilia). Built from building stuff (`mat`, 5.5% of food eaten). Mitochondria and chloroplasts are never built from
  nothing: they come by swallowing their bacteria (endosymbiosis), then grow in number. Drawn in the cell, more at each level; pointed at
  or tapped, named with their job (read aloud on the tablet). The fit screen (`fitScreen` in `src/main.ts`) is organelles / parts / colony.
- **Colony**: `COLONY_GOAL` 4 cells after the 4th division opens the way to the mate; alone, at division `LONE` (6). Its own panel and HUD pips.
- **Chloroplasts need a wall** (`shell`): without one a blue-green bacterium is digested (`nochloro`), and removing the wall loses them.
- **Roads** (`ROADS`, `Deep.road()`): no wall = hunt, wall = armour, wall + chloroplasts = garden. The campaign's end card shows it and the
  start picker opens next with only that road's starts open (`cellRoad` in main.ts); a title-screen Cambrian game is unchanged.
- **Lines**: `DeepView.tell` gate: once a run per key unless `news`, 7 s apart (2.5 s for `must`), one line waiting up to 8 s. Measured with
  `tools/lines.cjs`: 12.7 lines/min, 51 repeats before; 6.7 lines/min, 0 repeats after.
- Tests: `tests/cell58.test.ts`. Page: `notes/cell-r58/index.html`.

## Round 59: the division screen is the cell; the big moments are moments (2026-12-23)

- **Division screen** (`fitScreen`): the live cell is the centre (520 px), with organelle chips in two columns round it. Each chip has an
  icon, pips and one short line (`OrgDef.short`, "Burns food for energy"); the fuller line and the next level's effect only in a caption
  on hover. A click on a chip, or on the organelle in the drawn cell, grows it at once with a pop and glow (`popFx`) and a sound
  (`sfx.organ`). Parts and colony are tabs. Default view: 3,582 characters on screen before, 480 after (-87%).
- **Tablet** (`kidsFit`): no printed words: round organelle buttons bob beside the cell, Go is a round ▶, each tap is read aloud.
- **Moments** (`DeepView.beat`): endosymbiosis (sym, 4.8 s), cilia after the whip (4.4 s, a before/after of how the cell moves), the
  colony of 4 calling a mate (3.4 s), the first sex (5.6 s: meiosis halves the chromosomes, the cells merge, the new cell is born). The
  camera pushes in until the cell's radius fills a share of the screen (`BEAT_FILL`; a seventh of the push under reduced motion); the
  stage's clock runs at a tenth and no card opens; a tap, click or key skips after 0.35 s. One documentary line each, said at once
  (`tell(..., { now })`).
- **Stakes** (`Deep.knock`, `LOOSE`): a hard bite in stage 1 knocks one colony cell loose. She takes her 2 lives and drifts off on the
  far side from the biter. Swim into her within 7 s (16 s on the tablet, where she swims back herself) or she is gone. A wall halves
  the bite and spring threads stop it, so neither knocks her loose. Never once the way out is open, never the last cell. Why this one:
  the colony is the currency of the stage's climax (the first sex at 4 cells), so losing a cell costs progress towards the best moment
  without ever being a death; the fix is a skill (a quick chase), so a rescue is a small high of its own; and the wall and spring threads
  gain a second job. Pilot check (`tests/cell59.test.ts`): careful, 9 knocked loose and 9 taken back; careless, 8 of 11 lost; both finish.
- **Near misses** (`Deep.nearMiss`): a lunge missing by a hair, a slip out of a vortex, or getting away on the last life. The screen's
  edges pulse twice and the music drops out for a second under two heartbeats (`sfx.near`), at most once in 20 s, no words. On the
  tablet, the pulse alone at half strength.
- **The end card brags**: two or three facts from this run (cells taken back or lost, when the first chloroplast settled in, escapes by
  a hair, cells at the fusion), in place of the card's long paragraph. On the tablet the end card is those pictures (a dot each time),
  read aloud, and a round "again" button.
- Test hook `armsrace.drive()`: the pilot steers a real game (real moments, cards and division screens): `tools/play59.cjs`. Shots:
  `tools/cell59.cjs`. Page: `notes/cell-r59/index.html`.

## Crew round F5 (2026-12-23) - two animals cross paths

F4 gave the entire sighting to one animal. When the hunter came back alongside a wounded
trilobite, the chance to finish the hunt could pass without a word.

- Two short pointers can now share the water. The hunter gets first claim, followed by
  a hunter you have outgrown, then prey. Each keeps its own 2.8 seconds.
- Place each above or below its animal in the visible camera frame. Leave room for the
  player's centre, the controls and the other pointer's motion. Slide around nearby swimmers
  when the tip can still reach. The extra water drawn beyond the screen no longer starts the clock.
- Rejected a label on every survivor. A shoal could cover the fight. No changes to damage,
  spawning, saves or controls. Existing paintings, $0 spent.
- Reproduce with node tools/scars.cjs notes/screens f5. Layout checks live in tests/scars.test.ts.

## Crew round F6 (2026-12-24) - finish the hunt

In F5 a wounded swimmer could spend its entire return behind two other names.
Even when it got a turn, its scar looked the same whether it had recovered or was nearly dead.

- A pointer gets 2.8 seconds. While both places are taken or the layout cannot fit
  its name, the swimmer keeps its remaining time. A hunter can still interrupt prey.
  Outgrowing that hunter starts a fresh reading. Memory follows the individual.
- A returning prey animal shows its current health beside the bite reminder. Round up
  small fractions to 1% and cap wounds at 99%. Only full health gets the healed line.
- Rejected a third simultaneous pointer. The two already straddle the fight in the
  crossing. No changes to damage, healing, the scent sense or what spawns.
- Reproduce with node tools/scars.cjs notes/screens f6. See f6-crossing and f6-late.
  Six tests in tests/scars.test.ts cover the identity, placement and timing rules.
  Existing paintings, $0 spent.

## Round 61: organelles are earned, each one filmed (2026-12-23)

A new cell has only its nucleus and ribosomes. Centrioles are built at a division; the first mitochondrion is a purple bacterium swallowed and kept. Each first organelle gets a wildlife-film moment (DeepView beat 'org': letterbox, the organelle ringed and glowing, a lower-third name, the narrator's line from main.ts ORG_FILM), queued after the split, never over a card or the tablet quiz. Page: notes/cell-r61/index.html.

## Round 62: your first body wears its own painting (2026-12-24)

A fresh critic's top problem: "The moment you first edit your animal, it stops being a creature from this world: the painted Protohertzina becomes a glossy blue-striped sausage." The plan's own skin (and a start's coat) is now the first animal's painted trunk, the solid middle band of a_<beast> (measured offline: tools/art/trunks.cjs -> src/trunks.json), stretched over the plan skin's outline and shaded round (draw.ts paintedSkin). A skin picked in Looks keeps its picture. Outline and girth are stats and are untouched. Also: round 61's "a loose cell always rejoins on the tablet" was undone; the opening trail instead holds a purple bacterium 122 px out (Deep.lure), so the slow start without a mitochondrion is short. Page: notes/round-62/index.html.

## Round 63: the cell's road is a gift, not a gate (2026-12-24)

After the cell stage every first animal stays open. The starts on the road the cell took (ROADS in deep.ts: hunter, armoured, garden) are lit and bring ROAD_GIFT (40) more DNA; from the cell, the first one selected is on the road. Before, the road shut every other start, leaving 3-4 of 27 on a new save. Short screens scroll the first-animal picker (Hatch was out of reach at 1007x602). The first body's painted skin keeps only the painting's own light and its own back and belly edge; the Protohertzina still reads glossy (R63a: a skin painted for the body). The first mitochondrion no longer stamps the end card's chloroplast line.

## Round 64: a body painted for the Protohertzina (2026-12-24)

(Undone in round 65: the Protohertzina skin failed "the same animal", and no other passed; PAINTED_TRUNK is empty.) The first body's skin, for starts in `PAINTED_TRUNK` (draw.ts), is a trunk painted for that body: the start's own painting redrawn by RFab image-to-image as only its trunk, murky and matte, with no rim light and no bright stripe (tools/art/trunkskin.cjs, public/art/tr_<beast>.webp; `tr_` because `t_` is the terrors' prefix). Only the Protohertzina so far: blind AI readers scored it 3.5 against 1.5 for the stretched band; a glassier first prompt made the others worse. While a locked cell is hovered on the first-animal screen, the card on the right keeps the picked animal's height, so the screen does not re-centre. Tests: `npm test` is the everyday run (35 s); the 18 whole-game bot simulations are `npm run test:slow` (SLOW in tools/build.cjs).

## Round 66: one place for a message (2026-12-24)

The banner ("You have outgrown ...", the terrors' words, the shore) now sits in the sea title's band, above the animal, which the camera keeps at the middle of the screen. A banner and a title never show together: each takes the other away. A banner ends when the game leaves the sea, because hidden under a film its animation started again when the sea came back. A tip (#hint) waits for the band and for a crossing, up to 12 s, then is dropped. The first lessons (the mouse, and the mouth for each diet) are kept in localStorage arms-race.taught and given once a player, not once a page load. The division screen's mitochondria said "Wall first" because whyShort tested for "wall" before "Swallow"; whyShort moved to deep.ts with a test. Page: notes/round-66/index.html.

## Round 67: a new cell shows only what it has (2026-12-24)

The cytoplasm's stream (DeepView.alive, round 42) carried two green plastids round every cell from its first second, so a new cell, which has only its nucleus and ribosomes, looked as if it had chloroplasts. They now ride only in a cell that has chloroplasts (stage 1, olv(chloro) > 0); otherwise the slot carries an oil drop. The Eaten-in-this-sea bar is set at once on a new sea or a jump of more than a quarter, instead of sliding 0.3 s from where the last sea left it. Page: notes/round-67/index.html.

## Round 68: an organelle earned, filmed (2026-12-24)

In the cell stage the narrator's caption (DeepView say) is a lower third: smaller, centred in half the screen's width, its last line 30 px above the moment's black bar or the bottom edge, so it never covers the cell or the top bar; the bottom tip fades while it shows. A new part's card (pops) waits while a moment plays or a caption is up, at most 12 s, so two lessons never land at once. During a swallowed organelle's moment (sym) the new mitochondrion or chloroplast is ringed where it sits (DeepView.spots, as orgFx does for a built one). A built organelle's name card in its moment moved from the bottom right to the top right. Page: notes/round-68/index.html.

## Round 69: end screens from played runs, the earned mitochondrion stands out (2026-12-24)

The walk's end screens (40-cambrian-end, 43-end, 65-won) are shot from games the bot played from the first egg (walk.cjs parts line and linerun), so their numbers are ones a player can get. In a swallowed organelle's moment, once the bacterium has divided its two drawn copies fade (0.7 s), and the organelle in its place in the cell gets a warm glow, a solid ring and two rings running out while the narrator is on it. Page: notes/round-69/index.html.

## Round 70: one set of words at a time (2026-12-24)

The sea's floating words (Scene.text) are cleared whenever any screen comes up over the sea (show(m) with m other than play): the sea stops under a screen, so they froze behind it. A floating "+n" that lands within 90 px of one still rising adds to it and becomes one sum; the same words within 220 px are not written twice; nothing floats up while you outgrow a sea (crossT), and the crossing no longer writes "the ones that lived" (the banner's subtitle says it). In the cell stage the narrator's caption is a near-solid band with a thin gold rule, full strength until its last 0.3 s, up for as long as it takes to say (1 s + words / 2.6), and the swallowed organelle's rays stop above it. Page: notes/round-70/index.html.

## Round 71: a banner takes the screen; the "+" is the counter's (2026-12-24)

banner() and openMoment() call hush(): the side notes (toasts) and the hint go at once, with no fade left behind. Sim.gain() returns what it added to growth, and the eat event carries it as `grew`: the floating "+" is that number (the diet's 1.2 for a non-hunter, mutations, a zoom that adds nothing), so it matches "Eaten in this sea"; `val` is still the food's worth. Different words stack at most two lines. Half way through a sea, the next seas' card pictures (background, giants, two animals) are fetched (warm() in hud). R66c is not closed by it: the blank cards appear only deep in the walk's long page. Page: notes/round-71/index.html.

## Round 72: the edited body grows out of its parts (2026-12-24)

R65a. The trunk of an edited body is drawn, never measured, with: a groove between each segment (6 + segs) on the back and, half a segment along, on the belly; a back arched 24% and a belly 14% flatter (not under a shell); a waist into the tail (28% of the height at the tip), a neck dip and a head swell round the mouth (src/shapes.ts joinAt, grooveAt, drawnSide). draw.ts uses them in lay()'s tall and sides and in its local edge(), so parts sit on the drawn skin. skin(), sockets and stats are untouched: tests/outline72.test.ts pins three editor-built bodies to round 71's numbers. Page: notes/round-72/index.html.

## Round 73: R65a at sea size (2026-12-24)

Drawn segments are 4 + segs (round 72's six fine grooves vanished at 100 px); grooves broader (cos^7); the neck dip 26% and the head 24%. A shell other than a coil or a cone is laid in plates, one per drawn segment, each skewed so its front edge lifts 10% of the shell's height, lapping the one behind (draw.ts shellOn). Close up the outlines changed 17% (hunter), 8% (grazer), 5% (swimmer) from round 72; at 100 px it barely shows, and one AI reader still read an even oval with parts set on top. R65a is open: the trunk needs a shape of its own at sea size.

## Round 74: the build sets the trunk's proportions (2026-12-24)

shapes.ts bodyKind(g): 'shell' (a shell not a coil or cone), 'swim' (lobes or torpedo), 'long' (2+ segments or worm), else 'plain'. bodyAt(g, s) multiplies the drawn height (and draw.ts edge(), so parts follow): long tapers from 38-45% at the tail to full at the head; swim is up to 1.5 at the middle; shell and plain are 1. A shelled body gets a mantle skirt under the shell (0.8 of the shell's width each side, in the body's dye). Every unshelled edited body gets a darker back stroke (darkBack). Drawn only: stats pinned. Round 74's blind AI reader matched the three bodies' pairs and named the grazer, but swapped the hunter and the swimmer: the shapes now differ, but do not yet say which one hunts (it asked for a forward head and mouth on the hunter and visible side fins on the swimmer). R65a open; next is R62b.

## Round 75: a banner and its counter are one thing (2026-12-24)

In the cell stage a line that speaks of a counter is told with lit: 'count' | 'bar' | 'colony' (DeepView.tell, litBy by its words, so a line that waits for a gap is still lit when it shows); the hud frames that counter in gold while the line is up. The purple line says the counter's own words ("Purple bacteria eaten: 1 of 3."). tools/cell75.cjs plays first life and the cell with the pilot and shoots each banner it raises. Page: notes/round-75/index.html.

## Round 76: one line at the bottom at a time (2026-12-24)

A line in the cell stage never starts over another: DeepView.tell queues it while the caption is up (sayT > 0) or the narrator is talking (audio.ts talking()), and sayOn says it once both have ended and the gap has passed (urgent lines wait up to 16 s, others 8 s). The only exception is a moment's own line (o.now). The stage tip hides at once under a caption. Prompts say Click on a computer and Tap on a touch screen (pad.ts touchFirst(), kept out of the files the narrator's sentence collector reads). tools/overlap76.cjs measures it in real play with the voice running in a muted browser.

## Round 77: a line that counts is never out of date (2026-12-24)

DeepView.tell takes stale: () => boolean. A line out of date when it is asked, when its wait ends, or after a split holds it, is never shown. One that goes out of date while up leaves in 0.3 s. The purple line uses it (deep.purples !== e.n). Any new line in the cell stage that names a count should pass one.

## Round 78: what an organelle does comes first, and is never cut off (2026-12-24)

The division screen's caption box keeps one size (Dec 23, so hovering moves nothing). Pointing at an organelle shows its name, then what the next level does in play (gold), then what it is. The box is 6.4rem tall, in rem so its size never follows its words. fitSay() sets all its words smaller together (the name is in em), down to 0.78rem, until they fit. tools/fitjump78.cjs measures column moves and cut-off text at both sizes.

## Crew round F7. See what survived (2026-12-25)

The round 122 player saw two nearly identical animals and a target of
"biggest body" with no idea what it bought. Both hid the effect of a build.

- **At the crossing.** Hold the pose and the water still. Wipe from the
  old body to the new one once, then let the player move the seam with the
  mouse. Leaving restores the descendant. Both specimens stay side by side.
  The new trait sits under its animal. Wide colour samples show a change
  even within blue. Unchanged lines keep a single picture.
- **In the water.** Keep showing a specific purchase, its price and the DNA
  left after mating. The ceiling still determines when to suggest a growth
  spurt. It was an estimate of spending capacity, never a price.
- Rejected a zoom alone. The first Deck capture showed why the tail was
  missing. straight() takes the centre, and we had already subtracted half
  a length. Centring once leaves room for the whole animal.

Guardrails in tools/walk.cjs check the 206 DNA case, a half sweep, pointer
exit, pause and selecting the second sea. No changes to survival or prices.

## Crew round F8. Room to fit a spine (2026-12-26)

After round 144 the editor at 844 by 390 had room for two rows of parts.
The instructions covered the memory count and the two panels hid the ends
of the animal. See [before](notes/f8/before.jpg).

- On short landscape screens each side takes at most 26% of the width.
  The parts have page arrows because dragging a card picks it up. A page
  leaves a card height in common so a half-seen choice comes fully into view.
- Compare [three spines](notes/f8/spine.jpg) below the living animal.
  The choices cover the combination hints until the player lets go of the
  selection. The title has its own space between the sides.
- DNA and the price of more sockets stay above the scrolling stats and
  appearance controls. The brood, Hatch and Undo stay below them.
- Rejected shrinking the whole editor. The sockets and the painted parts
  need to stay big enough to hit. Prices, simulation and saves are unchanged.

## Crew round 9, December 27 2026, choosing the next generation

After round 168 the sea announced five combinations after hatching.
In the editor the player could read a long description and still miss
the part that would change the next swim.

- **Find a partner.** A turquoise plus follows the working body. Try a whip
  tail and the panic gland lights up. Hover to see what it does to a dash.
  A loose organ names a matching part and its price if known.
- **See the trade.** Beside the body, compare the draft with the parent.
  A new pair appears in sea green. Breaking an inherited pair leaves a
  rust warning until the player restores it or hatches. The comparison
  uses the same stats as the swim, including parts held on limbs.
- Kept the existing illustrated cards and the player's choice of socket.
  No automatic fitting, change to prices, balance or saves. No art spend.
  [Play notes](notes/2026-12-27-personas-pairs.md).

## Crew round 10, December 28 2026, try the part on

Round 9 marked a partner even when there was no room for it. Buying a
gland could also take the striking muscle off. Both decisions belong
before the click.

- **Try it on.** Hover any known part. The [animal wears it](notes/f10/preview.jpg)
  in its remembered form, a moving dashed ring around the new socket.
  The card shows the DNA left after refunds. Move away to keep the parent.
- **Choose the partner.** See [the alternatives](notes/f10/options.jpg)
  together. A turquoise plus means a purchase fits and completes a pair.
  [Amber dots](notes/f10/short.jpg) mean short of DNA or sockets.
- **Commit once.** Preview and click use the same search on a copy,
  including incompatible parts and the fallback side. Stats, brood
  and the purse only change on purchase. Drag still places by hand.
  No new mode, prices, save fields or changes to the sea.

## Crew round 11, December 28 2026, arm the limb

The editor promised a longer reach but putting a harpoon on the end of
a long arm meant dragging it onto a small target behind the form picker.

- **Choose the arm.** Fit a limb or select one on the body. Its controls
  move to the opposite edge. Choose a long arm and hover a harpoon.
  [The ring follows the tip](notes/f11/aim.jpg) and the card names the
  arm and shows the DNA left. Click once. The arm stays selected for aiming.
- **Use the last space.** Without a selected empty limb the usual body
  sockets come first. When they run out, a spare limb can still carry
  [an eye](notes/f11/stalk.jpg), a mouth or a weapon. A click never evicts
  a part from a tip. Dragging still lets the player replace one deliberately.
- The editor uses the existing limb forms, animations, sounds and DNA
  costs. No changes to combat, saves or balance. No art spend.
  [Play notes](notes/2026-12-28-personas-limbs.md).

## Crew round 12, December 31 2026, trade the limb's tip

After fitting a harpoon, a player who wanted better sight had to drag
an eye onto the moving end of the arm. The parts panel also demanded
the whole price of the eye before it would let the player drag.

- **Pick a job for this arm.** Select a jointed limb. The [bottom row](notes/f12/selected.jpg)
  shows the mouths, senses and weapons the lineage knows. Each picture
  uses the current colors and remembered form. Hover to see the part
  on the living animal, ringed at the point where it will attach.
- **Trade up or take DNA back.** The [harpoon pays for an eye](notes/f12/swap.jpg)
  with ten DNA to spare. The row shows the net change and the card shows
  the balance after the trade. Click to commit. The arm keeps its length,
  angle and position. Ordinary body cards still leave an occupied tip alone.
- Existing small parts, refunds and inherited bodies. No change to swimming,
  balance or saves. Existing art. RFab narration used 208 spoken characters,
  668 tokens for wording and 602 for transcription across two passes.
  [Play notes](notes/2026-12-31-personas-trades.md).

## Crew round 13, January 1 2027, size the part on the limb

Round 12 sold only small tips. A medium weapon needed room on the trunk
to grow before it could move to a limb. A full trunk could rule it out.

- **Compare two sizes.** Select the arm. Each available mouth, weapon
  and sense shows its small and medium prices after credit for the old
  part. Wheel along the row. Hover to see the actual size on the moving
  animal and the DNA left after the exchange.
- **Buy back room in the budget.** The first offer on an occupied arm
  changes its tip's size, keeping the form and aim. Shrinking a medium
  harpoon pays back 23 DNA. Growing it again costs exactly that.
- Existing cost, strength, artwork and inheritance rules. No new assets
  or balance changes. [Comparison](notes/f13/index.html) and
  [play notes](notes/2027-01-01-personas-sizes.md).

## Crew round 14, January 2 2027, find the right limb tip

With both sizes on sale a well-equipped lineage could have dozens of
buttons in a single strip. Scrolling past the heading left no sign of
how many more parts the arm could take.

- **Pick a job.** Click a limb. Mouths, Weapons and Senses count the
  different parts you know. The current tip leads its group, with the
  other size ready to buy. A new arm offers the first available group.
- **Compare four at a time.** [Page two](notes/f14/page.jpg) puts a
  lash, quills and two claws side by side. Each name sits under both
  prices. Click the arrows or wheel between pages. Hover either size
  to see it move on the arm and check the balance before committing.
- Existing animal art, UI sounds, prices, saves and combat rules.
  No art spend. [Comparison](notes/f14/index.html) and
  [play notes](notes/2027-01-02-personas-tips.md).
