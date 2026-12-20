# Arms Race: design

The brief (Collins, Dec 2026): take the kids' "Spore stage one", keep the science and time-period theme, bring the mechanics
back to the original Spore, make it for adults, take out the questions.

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
