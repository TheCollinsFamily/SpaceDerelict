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

All nine animals reach the shore in over 10 and under 60 minutes with 14 or more parts; hard kills more than easy; floating still never
leaves the first sea; a body that never changes takes over twice as long and dies about five times as often as one that evolves.
