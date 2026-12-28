# Plan, round 181: the narrator reacts to how the player played a whole sea

Asked by the RFab Station stand-in (not Collins's words), after round 180: "the next job is making the narration react to what the player just did across a whole sea, not only at single moments." Collins's own direction (17:31): "be creative and think about our goals with this the feel of playing a documentary".

A nature documentary does not only call the moment ("it strikes"); it sums a stretch of a life up ("This one has learned to live by running"). Today the narrator speaks at moments (a kill, a hurt, a cutaway, a replay) and at a sea's arrival (its rule). Nothing it says shows that it watched the whole sea.

## 1. A journal of the sea (`src/journal.ts`, new)

Filled in `happen()` (`src/main.ts`) from events the game already raises, reset when a sea begins:
- **Hunting:** kills by kind (`kill` with `mine`), first kills, prey that got away (a lunge with no kill in 3 s), carrion eaten.
- **Being hunted:** bites taken and from whom (`hurt`), health lost, narrow escapes (the round 180 replay rule: 35% in 8 s and alive), times a hunter was shaken off (`runs`, `block`), close calls with the giant.
- **Way of living:** time near the seabed, time hidden (`me.st.hide` in use), time in open water, dashes, parts used (`use` slots), time still.
- **Growth:** sizes grown, organs gained or dropped in the sea.

## 2. A reading of it, at the crossing

When the sea ends (the `fork` event, `sim.crossT = 2.6`, the moment the body glows and the choice waits), the journal is read as one of a few ways of living. Each has a test on the journal:
- **The hunter:** the most kills, few bites taken.
- **The survivor:** two or more narrow escapes.
- **The ghost:** most of the sea hidden or on the floor, few fights.
- **The forager:** grazing and carrion, no hunts.
- **The fighter:** many bites both given and taken.
- **The newcomer:** a first kill of three or more kinds.

The narrator says one line for the reading at the crossing, before the choice. For example:
- "In this sea it lived by running. Three times something caught it, and three times it got away."
- "It took nothing it had to fight for. It lived on what others left."

**Lines:** fixed sentences, two or three for each reading, voiced like every other line (`node tools/art/voice.cjs`). A count goes in only where the voiced patterns (`read-collect.cjs`) already handle a number. Otherwise the wording carries it: "three times" is a fixed sentence for that count, up to five.

## 3. Mid-sea turns

Once a sea, at most, when the journal crosses a line: the third escape ("It is learning that running works"), the fifth kill of one kind ("It has a favourite prey now"), the first time it beats a hunter its own size. These are held to the same rules as a replay: never with a hunter on you, never over a card, never inside 60 s of another narrator line of this kind.

## 4. Across seas, into the epilogue

The readings of each sea are kept on the run (`sim.run.lives`) and become the epilogue's middle take. The epilogue already films takes (`first`, `giant`, `sea`, `fall`, `end`); a "how it lived" take picks the sea whose reading changed the most ("It began as a forager. By the Burgess Shale, it was a hunter.").

## Proof

- A seeded tool (`tools/journal.cjs`) plays each sea three ways: the pilot as hunter, as hider, and staged escapes. It shows that each run reads differently, with the line heard at the crossing, phone first.
- Tests: each reading's test on a hand-made journal; the line held while a hunter is on you; and the line never in the same sea twice.

## Not decided here

- Whether the reading shapes anything besides words (a title on the sea card, a note on the map): Collins's call.
