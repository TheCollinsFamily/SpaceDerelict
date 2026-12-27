/**
 * The roguelite half: a line whose eggs are counted. What a run is made of (mutations, pairs of them, conditions of a sea), what opens between
 * runs (more mutations, never more strength) and the ladder of harder rules. Data only: what each thing does is in sim.ts, under its key.
 */
import type { Genome } from './sim';
import type { Deed, DeedKey, PartKey } from './data';

// ── Mutations ────────────────────────────────────────────────────────────────
export type MutKey = 'echoes' | 'crush' | 'dynamo' | 'overgrow' | 'reflex' | 'choir' | 'cannibal' | 'widow' | 'fused' | 'undying' | 'klepto' | 'puppet' | 'alarm' | 'herd' | 'school' | 'molt' | 'hoard' | 'float' | 'echo' | 'slow' | 'glue' | 'stone' | 'mimic' | 'segs' | 'adren' | 'swallow' | 'scar' | 'bubble' | 'split' | 'trophy' | 'yolk' | 'finish' | 'nurse' | 'decor' | 'giant' | 'dwarf' | 'jaw' | 'thick' | 'hot' | 'twin' | 'blood' | 'pack' | 'clutch' | 'throes' | 'spite' | 'drink' | 'tail' | 'sun' | 'toxin' | 'ram' | 'wind' | 'still' | 'dirty' | 'carrion' | 'baleen' | 'fat' | 'eggs' | 'hurry' | 'junk' | 'static' | 'ghost' | 'regrow' | 'slayer' | 'stench' | 'larvae' | 'cornered' | 'frenzy' | 'virgin' | 'cuckoo' | 'warn' | 'current' | 'reach' | 'snap' | 'ink';
/** for: who can use it (bites animals, eats plants, eats meat). rare: what giants leave. look: it shows on the body. */
export interface Mutation { key: MutKey; name: string; gift: string; price: string; science: string; for?: 'bite' | 'plant' | 'meat'; rare?: boolean; feat?: FeatKey; /** Comes with a batch (BATCHES). */ batch?: BatchKey }
const m = (key: MutKey, name: string, gift: string, price: string, science: string, o: Partial<Mutation> = {}): Mutation => ({ key, name, gift, price, science, ...o });
export const MUTS: Mutation[] = [
  m('giant', 'Gigantism', 'You are a fifth bigger, with 3 more health and a bite 15% harder.', 'You turn a quarter slower, and hunters see you from farther.', 'Over 540 million years the average sea animal has grown about 150 times bigger. Nobody who was small for long stayed the rule.'),
  m('dwarf', 'Dwarfism', 'A fifth smaller, 18% faster, and you turn on the spot.', 'You have a quarter less health.', 'After a mass dying the survivors are often small. Paleontologists call it the Lilliput effect.'),
  m('jaw', 'All mouth', 'You bite 60% harder.', 'You have a quarter less health.', 'The gulper eel is a mouth on a string. It can open wide enough to swallow a fish larger than itself.', { for: 'bite' }),
  m('thick', 'Thick hide', 'Every bite does a quarter less.', 'You swim 10% slower.', 'An ocean sunfish wears a layer of gristle up to seven centimeters thick.'),
  m('hot', 'Hot blood', '20% faster, and breath comes back 35% sooner.', 'Above half health you slowly starve unless you eat.', 'Tuna and some sharks run warmer than the water round them. Warm muscle is fast, and has to be fed.'),
  m('snap', 'Trap jaw', 'Your mouths bite 45% more often.', 'They reach 10% less far.', 'A trap-jaw ant shuts its mouth at up to 230 kilometers an hour.', { for: 'bite' }),
  m('reach', 'Long strike', 'Your mouths reach 50% farther.', 'They bite 15% less often.', 'A squid\'s two long tentacles are out at full length in a few hundredths of a second.'),
  m('blood', 'Bloodlust', 'Each kill makes you bite 8% harder and swim 4% faster for 15 seconds. It stacks six times.', 'Without fresh blood you bite 10% softer.', 'Weasels and foxes sometimes kill far more than they can eat. Biologists call it surplus killing.', { for: 'bite' }),
  m('pack', 'Pack hunters', 'Your young hunt with you, and feed you a share of what they eat.', 'You have 2 less health.', 'Trilobites 480 million years old lie buried in single file, each touching the next. They were going somewhere together.', { for: 'bite' }),
  m('clutch', 'Big clutch', 'Three more young hatch with you, every time: 15% more DNA while they all live.', 'You have 1 less health.', 'An ocean sunfish can let go of 300 million eggs. To keep the numbers up, two have to live.'),
  m('spite', 'Broken spines', 'Whatever bites you is stabbed, harder in every new sea.', 'Bites never slip off you, and you never flinch.', 'The crown-of-thorns starfish does not bite back. It does not have to.'),
  m('drink', 'Blood drinker', 'A quarter of the damage you bite out comes back as health.', 'Food no longer heals you.', 'Leeches, lampreys, ticks, vampire bats. Drinking blood has been invented many times over.', { for: 'bite' }),
  m('toxin', 'Poison eater', 'Toxic algae feeds you double, and for 20 seconds after it your bites poison.', 'Clean algae is worth a quarter less.', 'Sea hares take the poisons out of the algae they eat and keep them in their own skin.', { for: 'plant', feat: 'toxic' }),
  m('ram', 'Ramming speed', 'Dashing into an animal hurts and stuns it, harder in every new sea.', 'A dash costs a fifth more breath.', 'A mantis shrimp strikes so fast that the water beside its club boils.'),
  m('wind', 'Second wind', 'Every kill gives you all your breath back.', 'Breath comes back 20% slower by itself.', 'Muscle can run for a while on debt. The heavy breathing afterward is you paying it.', { for: 'bite' }),
  m('still', 'Lie in wait', 'Keep still for a moment and nothing notices you. The bite that ends it does double.', 'You swim 7% slower.', 'A frogfish can sit for hours and then swallow its prey in about six thousandths of a second.'),
  m('dirty', 'Dirty bite', 'Every bite leaves a wound that goes on bleeding.', 'The bite itself is 15% weaker.', 'What a Komodo dragon bites goes on bleeding. Its venom stops the blood from clotting.', { for: 'bite' }),
  m('carrion', 'Corpse finder', 'Meat is worth 40% more, and dead giants sink near you twice as often.', 'You bite 12% softer.', 'One dead whale can feed a whole town of animals on the deep sea floor for decades.', { for: 'meat' }),
  m('baleen', 'Sieve', 'Plankton is worth two and a half times as much.', 'All other food is worth a third less.', 'The biggest animal there has ever been eats some of the smallest.', { for: 'plant' }),
  m('fat', 'Blubber', 'What you eat at full health is kept as up to 6 extra health.', 'You swim 8% slower.', 'Elephant seals live for weeks on end on nothing but stored fat.'),
  m('eggs', 'Resting eggs', 'One more egg now, and room for one more. An egg is a life.', 'You grow 10% slower.', 'Water flea eggs have hatched after lying in the mud for over a century.'),
  m('regrow', 'Regrowth', 'After five seconds without a wound, your body closes itself fast.', 'Food no longer heals you.', 'Cut a flatworm into pieces and each piece grows what it lacks, the head included.'),
  m('warn', 'Warning colors', 'A hunter that bites you once leaves you alone for a good while.', 'Hunters see you from farther.', 'Wasps, poison frogs, sea slugs: bright colors say you will remember me.'),
  m('current', 'Feeding current', 'Food drifts toward your mouth.', 'You swim 7% slower.', 'A sponge pumps thousands of times its own volume of water through itself in a day.'),
  m('junk', 'Junk DNA', 'A quarter more DNA from everything, and your line remembers 8 more kinds of part.', 'You grow 8% slower.', 'About half of your own genome is copies of copies. Most of it does nothing anyone can find. New genes come out of it.'),
  m('school', 'Safety in numbers', 'While two or more of your young live, bites on you do 30% less.', 'Alone, they do 12% more.', 'A minnow in a shoal of a hundred is eaten far less often than a minnow by itself.'),
  m('hoard', 'Hoarder', 'Dying never costs you DNA.', 'You get 10% less of it.', 'A beewolf seals its young in with a supply of food and a coat of antibiotics.'),
  m('float', 'Weightless', 'Parts no longer weigh you down, and you turn 40% tighter.', 'You have 1 less health.', 'A fish fills a bag with gas and weighs nothing. Yours began, most likely, as a lung.'),
  m('echo', 'Echolocation', 'You see nearly half again as far, and feel bodies in the dark.', 'Hunters hear it too, from a little farther.', 'A sperm whale clicks louder than a jet engine. Bats and whales changed some of the same genes to do it.'),
  m('slow', 'Slow blood', 'You have 5 more health, and wounds close by themselves.', 'You swim 12% slower.', 'A Greenland shark can live for centuries. It is in no hurry.'),
  m('glue', 'Glue', 'What you bite is slowed to half for three seconds.', 'You bite 8% softer.', 'Velvet worms still hunt by shooting glue from two nozzles beside the mouth.', { for: 'bite' }),
  m('stone', 'Stone swallower', 'Shells no longer turn your bites.', 'You swim 3% slower.', 'Crocodiles and some birds swallow stones, and long-necked sea reptiles are found with a bellyful.', { for: 'bite' }),
  m('mimic', 'False face', 'One bite in four goes for the wrong end.', 'You swim 6% slower.', 'Some caterpillars have a snake painted on their backside, and it works on birds.'),
  m('adren', 'Adrenaline', 'A wound makes you 35% faster for four seconds.', 'Breath comes back 10% slower.', 'The hormone is older than fish. It does the same to you.'),
  m('swallow', 'Swallowed whole', 'Anything up to a third of your size goes down in one bite.', 'You bite everything else 8% softer.', 'A python can eat an animal heavier than itself, and then nothing for months.', { for: 'bite' }),
  m('scar', 'Scar tissue', 'Every bite you survive gives you DNA, more in later seas.', 'You have 1 less health.', 'Bone that is loaded grows thicker. Bodies learn from damage.'),
  m('bubble', 'Bubble net', 'Your dash stuns small animals round you.', 'A dash costs a tenth more breath.', 'Humpback whales blow a ring of bubbles round a shoal and come up through the middle.'),
  m('yolk', 'Big yolk', 'You enter every new sea a fifth grown.', 'One less of your young hatches.', 'A kiwi egg is about a fifth of its mother, and the chick needs no feeding for days.'),
  m('finish', 'Eye for the weak', 'You bite 70% harder once something is below half its health.', 'And 10% softer before that.', 'Wolves test a herd, and choose.', { for: 'bite' }),
  m('decor', 'Decorator', 'Animals drop their parts twice as often, and a new one gives 10 more DNA.', 'All other food gives 10% less DNA.', 'Decorator crabs dress in living sponges, and take the suit along when they outgrow the shell.'),
  // These have to be found.
  m('slayer', 'Giant killer', 'Giants stay spent a third longer, and you bite them 50% harder.', 'You bite everything else 10% softer.', 'Orcas have been watched bringing down a blue whale, the largest animal there is, by tiring it out.', { for: 'bite', feat: 'giant' }),
  m('stench', 'Dread', 'Hunters your size or smaller run from you.', 'So does your prey, from much farther.', 'Some prey is so afraid of its hunter that it eats less and raises fewer young, without ever being touched.', { feat: 'giants' }),
  m('larvae', 'Parasite', 'What you kill may hatch one more of your young, up to eight.', 'Meat is worth 15% less.', 'Parasitoid wasps lay their eggs inside living caterpillars. There may be more kinds of them than of any other animal.', { for: 'bite', feat: 'killer' }),
  m('cornered', 'Cornered', 'Below a third of your health you bite twice as hard and swim 25% faster.', 'You have 1 less health.', 'Every animal has a distance at which running turns into fighting. Lion tamers live by it.', { for: 'bite', feat: 'brink' }),
  m('frenzy', 'Feeding frenzy', 'Eating without a pause makes every mouthful worth more, up to double.', 'The first mouthfuls are worth a third less.', 'A shark in a feeding frenzy will bite anything in front of it, the boat included.', { feat: 'fast' }),
  m('virgin', 'Virgin birth', 'You need no mate. Call, and the eggs are there.', 'One less of your young hatches.', 'Komodo dragons, hammerhead sharks and turkeys have all hatched young that had no father.', { feat: 'old' }),
  m('throes', 'Death throes', 'When one of your young dies, it bursts into a cloud of poison.', 'Your young have half their health.', 'Some termites, once cornered, tear themselves open and drown the enemy in glue.', { feat: 'extinct' }),
  m('tail', 'Cast-off tail', 'Once in every sea, a deadly bite only gets your tail.', 'You have 1 less health.', 'A lizard drops its tail, a starfish its arm. The hunter gets a meal, and the owner gets away.', { feat: 'deaths' }),
  m('ink', 'Black blood', 'A wound clouds the water, and hunters lose you in it.', 'You have 1 less health.', 'Horned lizards squirt blood from their eyes at coyotes. This is no stranger than that.', { feat: 'relict' }),
  m('hurry', 'Never grow up', 'You need a fifth less food to outgrow a sea.', 'You have 2 less health.', 'An axolotl breeds without ever becoming an adult.', { feat: 'shore' }),
  m('molt', 'Skin change', 'A wound that takes you below half sheds your skin: 4 health back. Ready again after 40 seconds.', 'You swim 6% slower.', 'Everything with jointed legs has to climb out of itself to grow. Some get a lost leg back that way.', { feat: 'blocks' }),
  m('segs', 'Spare segments', 'Two more sockets along the back and two along the belly.', 'You turn 10% slower.', 'A few genes say how many segments to build. Centipedes have up to 191 pairs of legs, and one millipede has 1,306 legs.', { feat: 'kits' }),
  m('nurse', 'Good mother', 'Your young have twice the health, and lost ones are replaced, one every 40 seconds.', 'You grow 7% slower.', 'Some legless amphibians grow an extra layer of skin, so that their young can eat it.', { feat: 'six' }),
  m('split', 'Splitting', 'Once in every sea, dying with young alive costs no egg.', 'You have 2 less health.', 'A sea anemone pulls itself in two and both halves walk away.', { rare: true, feat: 'pairs' }),
  m('trophy', 'Trophies', 'Every giant you kill leaves you 2 more health and a bite 6% harder, for good.', 'You have 1 less health until then.', 'Some sea slugs eat jellyfish and move the stings, unfired, into their own skin.', { for: 'bite', rare: true, feat: 'oldone' }),
  m('sun', 'Living on light', 'In the upper half of the sea you grow without eating.', 'In the lower half you swim 8% slower.', 'A green sea slug keeps the working parts of the algae it eats alive in its skin, and lies in the sun. How much good it does is still argued over.', { rare: true, feat: 'grazer' }),
  m('static', 'Living spark', 'Every seven seconds, the next thing to bite you is answered with a shock.', 'You swim 7% slower.', 'No fossil shows one. An electric eel alive today can put out 860 volts.', { rare: true, feat: 'shock' }),
  m('ghost', 'Glass body', 'Hunters have to come a third closer before they see you.', 'You have a quarter less health.', 'Arrow worms, young eels, glass frogs: being see-through has been invented again and again.', { rare: true, feat: 'clean' }),
  m('cuckoo', 'Cuckoo', 'An egg waits for you in every new sea, and there is room for one more.', 'You never have young of your own around you.', 'A cuckoo builds no nest. There is a catfish that does the same to other fish.', { rare: true, feat: 'alone' }),
  m('twin', 'Doubled genes', 'Every part on your body works as if it were one size bigger.', 'All food gives 30% less DNA.', 'Your own line copied its whole set of genes, probably twice, around this time. The spare copies learned new work.', { rare: true, feat: 'won' }),
  // These come in batches, with new parts.
  m('echoes', 'Double tap', 'Every weapon strikes a second time, half a second later, at half strength.', 'You bite 10% softer.', 'A mantis shrimp hits twice with every blow: once with the club, and once with the bubble that collapses behind it.', { batch: 'arsenal' }),
  m('crush', 'Heavy hands', 'All your weapons hit 45% harder.', 'They strike a fifth less often.', 'One claw of a male fiddler crab can weigh nearly as much as the rest of him.', { batch: 'arsenal' }),
  m('dynamo', 'Dynamo', 'Every dash charges you. The next blow you land does double.', 'Breath comes back 8% slower.', 'An electric eel is four fifths battery, and one fifth fish.', { batch: 'current' }),
  m('overgrow', 'Long body plan', 'Every extra body segment makes all you do 5% stronger.', 'You turn 8% slower.', 'In 2021 somebody finally found a millipede with more than a thousand legs. It was sixty meters down a drill hole in Australia.', { batch: 'deep' }),
  m('reflex', 'Counterstroke', 'Dodge a strike, and your next blow does triple.', 'You have 1 less health.', 'Some trap-jaw ants snap their jaws against the ground and are thrown clear of the fight.', { batch: 'deep' }),
  m('choir', 'Family arms', 'Your young fight with the weapons you gave them.', 'You have 2 less health.', 'A Portuguese man o\' war is not one animal but a colony. Some of its members do nothing but sting.', { batch: 'symbionts' }),
  m('cannibal', 'Cannibal clutch', 'Your brothers and sisters hatch as rivals. Each one you eat is a feast, and adds to your health for good.', 'They are just as hungry, and none of them will ever follow you.', 'Sand tiger sharks do it before they are born. The strongest embryo eats the others, and one pup comes out of each womb.', { for: 'meat',  }),
  m('widow', 'Last supper', 'You eat your mate. Every mating pays a large bonus in DNA and heals you.', 'Two fewer young hatch from each brood.', 'A male redback spider turns a somersault into the jaws of the female while they mate. The ones that are eaten father more young.', { for: 'meat',  }),
  m('fused', 'Fused mates', 'Every mate grows into your side and stays there. Each one adds 2 health, up to five mates.', 'You swim 3% slower for each one.', 'Some male anglerfish bite into the female and never let go. Their skin and blood join, and in time little is left of him but what she needs.', { batch: 'family' }),
  m('undying', 'Start over', 'Instead of dying you shrink back into a youngster, and no egg is lost. Once in every sea.', 'You lose half of what you have grown in that sea.', 'When it is hurt or starving, the jellyfish Turritopsis can turn back into a polyp and grow up again. Nobody has found the end of that.', { batch: 'family' }),
  m('klepto', 'Stolen organs', 'What you kill lends you one of its organs for 45 seconds, working as if you had grown it.', 'You bite 8% softer.', 'Some sea slugs eat stinging animals, keep the stings unfired, and carry them in their own backs.', { batch: 'thieves' }),
  m('puppet', 'Puppeteer', 'Every fourth animal you bite and leave alive turns round and fights for you for 12 seconds.', 'You bite 10% softer.', 'A hairworm living in a cricket makes it jump into water, where the worm needs to be and the cricket does not.', { for: 'bite', batch: 'thieves' }),
  m('alarm', 'Burglar alarm', 'What bites you lights you up, and something much bigger comes for it. Every 30 seconds.', 'Hunters see you from a tenth farther.', 'Plankton that glows when it is touched may be doing this: calling something that eats whatever is eating the plankton.', { batch: 'thieves' }),
  m('herd', 'Thundering herd', 'A stampede lasts twice as long, and fills a third sooner.', 'You see 8% less far.', 'Cape buffalo have been watched turning round, all together, and treeing the lions.', { for: 'plant', batch: 'herd' }),
];
export const MUT = Object.fromEntries(MUTS.map((x) => [x.key, x])) as Record<MutKey, Mutation>;

/** Two mutations that make a third thing. */
export type PairKey = 'swarm' | 'leviathan' | 'nothing' | 'thread' | 'reef' | 'plague' | 'cannon' | 'net' | 'last' | 'storm' | 'butcher' | 'engine' | 'shoal' | 'flytrap' | 'bloodhound' | 'ever' | 'bottomless' | 'nursery' | 'watcher' | 'overdrive' | 'ready' | 'nest';
export interface Pair { key: PairKey; name: string; of: [MutKey, MutKey]; does: string }
export const PAIRS: Pair[] = [
  { key: 'swarm', name: 'The swarm', of: ['pack', 'clutch'], does: 'Your young bite more than twice as hard.' },
  { key: 'leviathan', name: 'Leviathan', of: ['giant', 'thick'], does: 'Only giants and charging hunters can still hurt you much: all other bites do half.' },
  { key: 'nothing', name: 'Nothing there', of: ['still', 'ghost'], does: 'You go unnoticed while swimming slowly too, and the bite from hiding does triple.' },
  { key: 'thread', name: 'The red thread', of: ['dirty', 'drink'], does: 'Every wound you leave open bleeds into you.' },
  { key: 'reef', name: 'Floating reef', of: ['sun', 'current'], does: 'You live on light at any depth.' },
  { key: 'plague', name: 'Walking plague', of: ['toxin', 'warn'], does: 'Your bites are always poisoned, and a dash leaves a poison cloud.' },
  { key: 'cannon', name: 'Cannonball', of: ['ram', 'wind'], does: 'Ramming does double, and gives the breath of the dash back.' },
  { key: 'net', name: 'The living net', of: ['baleen', 'frenzy'], does: 'The frenzy climbs to three times.' },
  { key: 'last', name: 'Last stand', of: ['cornered', 'tail'], does: 'Losing your tail leaves you with a third of your health, and furious.' },
  { key: 'storm', name: 'Thunderhead', of: ['spite', 'static'], does: 'The spark is ready again in three seconds.' },
  { key: 'butcher', name: 'Butcher', of: ['jaw', 'snap'], does: 'Every fourth bite tears out three times as much.' },
  { key: 'engine', name: 'Furnace', of: ['hot', 'blood'], does: 'Killing keeps you warm: bloodlust lasts twice as long, and you no longer starve.' },
  { key: 'shoal', name: 'The wall', of: ['school', 'pack'], does: 'In company, bites on you do half.' },
  { key: 'flytrap', name: 'Flytrap', of: ['glue', 'snap'], does: 'What you glue cannot bite for a moment. Giants can.' },
  { key: 'bloodhound', name: 'Bloodhound', of: ['finish', 'blood'], does: 'The weak take two and a half times your bite.' },
  { key: 'ever', name: 'Never quite dead', of: ['split', 'regrow'], does: 'After splitting, three more young hatch at once.' },
  { key: 'bottomless', name: 'Bottomless', of: ['swallow', 'giant'], does: 'Anything up to half your size goes down whole.' },
  { key: 'nursery', name: 'Nursery', of: ['nurse', 'clutch'], does: 'Lost young are replaced every 15 seconds.' },
  { key: 'watcher', name: 'Unseen watcher', of: ['echo', 'ghost'], does: 'Hunters have to come closer still, and no longer hear you.' },
  { key: 'overdrive', name: 'Overdrive', of: ['adren', 'hot'], does: 'While adrenaline lasts, dashing costs nothing.' },
  { key: 'ready', name: 'Born ready', of: ['yolk', 'hurry'], does: 'You enter every new sea more than a third grown.' },
  { key: 'nest', name: 'Magpie nest', of: ['decor', 'junk'], does: 'Every new part gives 25 more DNA.' },
];
export const pairOf = (a: MutKey, has: Set<string> | MutKey[]) => { const h = has instanceof Set ? has : new Set<string>(has); return PAIRS.filter((p) => (p.of[0] === a && h.has(p.of[1])) || (p.of[1] === a && h.has(p.of[0]))); };

// ── What opens more of them ──────────────────────────────────────────────────
export type FeatKey = 'toxic' | 'giant' | 'giants' | 'killer' | 'brink' | 'fast' | 'old' | 'extinct' | 'deaths' | 'relict' | 'shore' | 'grazer' | 'shock' | 'clean' | 'alone' | 'won' | 'blocks' | 'kits' | 'six' | 'pairs' | 'oldone';
/** What to do, once, in any counted run, to find the mutation that names it. */
export const FEATS: Record<FeatKey, string> = {
  toxic: 'Be poisoned by red algae five times in a run', giant: 'Kill a giant', giants: 'Kill three giants in one run', killer: 'Kill 60 animals in one run', brink: 'Kill a hunter with less than two health left', fast: 'Outgrow a sea in under 80 seconds',
  old: 'Reach generation 6', extinct: 'Let a line go extinct', deaths: 'Die five times in one run', relict: 'Meet one of your own lost lines, and eat it', shore: 'Reach the end of the Cambrian', grazer: 'Eat 250 worth of plants in one run',
  shock: 'Shock 12 animals with an electric organ in one run', clean: 'Outgrow a sea after the first without being wounded', alone: 'Outgrow two seas in a row without calling a mate', won: 'Outlive the Ordovician', blocks: 'Have 20 bites blocked, slipped or dodged in one run', kits: 'Wear three combinations of parts at once', six: 'Have six living young at once', pairs: 'Make two pairs of mutations in one run', oldone: 'Kill a giant in a year of the old one',
};

// ── Batches: one deed opens several new things at once ────────────────────────
export type BatchKey = 'arsenal' | 'symbionts' | 'scorched' | 'herd' | 'current' | 'deep' | 'family' | 'thieves';
/** Parts in a batch that is still shut are carried by nothing; its mutations are never offered. Both open for good, in every kind of game. */
export interface Batch { key: BatchKey; name: string; line: string; deed: Deed; parts: PartKey[] }
export const BATCHES: Batch[] = [
  { key: 'arsenal', name: 'The arsenal', line: 'Claws that hit like bullets.', deed: { k: 'armkill', n: 10, text: 'Kill 10 animals with weapons: horns, spines, clubs, anything but your mouth' }, parts: ['smash', 'popper'] },
  { key: 'symbionts', name: 'Friends inside', line: 'Other animals, living on you and fighting for you.', deed: { k: 'young', n: 8, text: 'Hatch 8 young' }, parts: ['guard', 'leech'] },
  { key: 'scorched', name: 'Scorched water', line: 'For those who are followed.', deed: { k: 'hunter', n: 6, text: 'Kill 6 hunters' }, parts: ['spray', 'mine'] },
  { key: 'herd', name: 'The herd', line: 'What plants can do when they have had enough.', deed: { k: 'trample', n: 5, text: 'Eat only plants, fill the stampede bar by grazing, and trample 5 animals' }, parts: ['boom'] },
  { key: 'current', name: 'Live current', line: 'Nobody has found a fossil of this. Nobody can rule it out.', deed: { k: 'stun', n: 30, text: 'Stun 30 animals' }, parts: ['arc'] },
  { key: 'deep', name: 'Deep memory', line: 'Old tricks for long lines.', deed: { k: 'sea', n: 6, text: 'Reach the sixth sea' }, parts: ['adrenal'] },
  { key: 'family', name: 'Family matters', line: 'What some animals do to stay together, and to stay at all.', deed: { k: 'mate', n: 6, text: 'Mate 6 times' }, parts: [] },
  { key: 'thieves', name: 'Thieves and puppets', line: 'Other animals are tools.', deed: { k: 'scent', n: 6, text: 'Kill 6 scavengers that came to the smell of blood' }, parts: [] },
];
/** Parts nothing may drop yet. */
export const shutParts = (open: BatchKey[]): PartKey[] => BATCHES.filter((b) => !open.includes(b.key)).flatMap((b) => b.parts);
export const inBatch = (k: BatchKey) => MUTS.filter((x) => x.batch === k).map((x) => x.key);

// ── What the sea is like this time ───────────────────────────────────────────
export type CondKey = 'calm' | 'red' | 'two' | 'night' | 'thin' | 'hunted' | 'cold' | 'feast' | 'old' | 'storm' | 'refuge' | 'glass' | 'molting' | 'lean' | 'mating' | 'warm' | 'away' | 'sick';
export interface Cond { key: CondKey; name: string; risk: string; prize: string; easy?: boolean }
export const CONDS: Cond[] = [
  { key: 'calm', name: 'An ordinary year', risk: '', prize: '', easy: true },
  { key: 'refuge', name: 'A quiet corner', risk: 'A third less DNA from food.', prize: 'Half as many hunters.', easy: true },
  { key: 'feast', name: 'The great bloom', risk: 'Three more hunters than usual.', prize: 'Twice as much algae and plankton, and shoals everywhere.', easy: true },
  { key: 'warm', name: 'Warm current', risk: 'Hunters are a little faster too.', prize: 'You swim 12% faster.', easy: true },
  { key: 'away', name: 'The giant is away', risk: 'No giant here: nothing hunts your size.', prize: 'Nothing rules this sea.', easy: true },
  { key: 'glass', name: 'Clear water', risk: 'Hunters notice you from a quarter farther.', prize: 'You see half again as far.' },
  { key: 'molting', name: 'Moulting season', risk: 'The hunters are hungry after it: bites do 20% more.', prize: 'Every shell is soft. Your bites always go in.' },
  { key: 'lean', name: 'A lean year', risk: 'Half as much algae and plankton.', prize: 'Everything you eat is worth 40% more.' },
  { key: 'mating', name: 'Mating season', risk: 'Two more hunters than usual.', prize: 'Two more of your young hatch, every time.' },
  { key: 'sick', name: 'Sick water', risk: 'Food heals you only half as much.', prize: 'It is worse for the hunters: a third less health.' },
  { key: 'red', name: 'Red tide', risk: 'Much of the algae is toxic.', prize: '40% more DNA from everything.' },
  { key: 'two', name: 'Two giants', risk: 'Two of them hunt here at once.', prize: 'The next mutation you choose is a rare one.' },
  { key: 'night', name: 'Volcanic winter', risk: 'Ash has put out the light. You see a third less far.', prize: 'Animals drop their parts twice as often.' },
  { key: 'thin', name: 'Bad air', risk: 'Breath comes back half as fast.', prize: 'You need a quarter less food to outgrow this sea.' },
  { key: 'hunted', name: 'Hunting ground', risk: 'Four more hunters than usual.', prize: 'An extra egg when you leave.' },
  { key: 'cold', name: 'Cold snap', risk: 'You swim 12% slower.', prize: 'The hunters slow down more than you.' },
  { key: 'old', name: 'The old one', risk: 'The giant here has outlived everything: half again the health.', prize: 'Kill it and choose a mutation twice.' },
  { key: 'storm', name: 'Storm season', risk: 'A current throws you back and forth.', prize: 'It brings carcasses down twice as often.' },
];
export const COND = Object.fromEntries(CONDS.map((x) => [x.key, x])) as Record<CondKey, Cond>;

// ── The ladder ───────────────────────────────────────────────────────────────
/** Each step adds its rule to all those below it. Reaching the shore at the end of the Cambrian on one opens the next (round 151: the Cambrian is a game of its own; before, only outliving the Ordovician did). 0 is the gentle one, 1 the ordinary one. */
export const LADDER: { name: string; rule: string }[] = [
  { name: 'Gentle', rule: 'Half damage, slower hunters, and five eggs. An egg is a life.' },
  { name: 'Fair', rule: 'Three eggs, and a sea that means it. An egg is a life.' },
  { name: 'Hard 1', rule: 'Hunters are faster, and strike with less warning. Your skin splits later in each sea: the moult comes three quarters of the way, not halfway.' },
  { name: 'Hard 2', rule: 'The sea has already answered you: hunters aim better, from the first sea to the last. Stings, spines, toxic algae and bad water hurt a fifth more.' },
  { name: 'Hard 3', rule: 'Dying costs all the DNA you have not passed on. No quiet seas on offer, bites go 15% deeper, and stings, spines, toxic algae and bad water hurt nearly half again as much as on Fair.' },
  { name: 'Hard 4', rule: 'Bites go 30% deeper than on Fair, giants hit harder, and the warning before a strike is shorter.' },
  { name: 'Hard 5', rule: 'One egg fewer, and room for one fewer. Bites go 40% deeper than on Fair. Two giants in every sea, each with a third more health. Two more hunters, faster still, and striking with even less warning.' },
];

/** Round 43: the eight Hard rungs became five. A level saved on the old ladder (no `ladder` mark) moves to the rung that now holds its rules: old 0..9 become 0, 1, 2, 3, 3, 4, 4, 4, 5, 6. */
export const LADDER_V = 2;
const OLD_LEVEL = [0, 1, 2, 3, 3, 4, 4, 4, 5, 6];
export const newLevel = (l: number) => OLD_LEVEL[Math.max(0, Math.min(9, Math.round(+l || 0)))];
/** Moves a stored record onto the five-rung ladder, once: the chosen rung, the highest opened, and the level of every kept line. */
export function ladderMeta(m: Meta): Meta { if (m.ladder === LADDER_V) return m; m.level = newLevel(m.level ?? 1); m.top = Math.max(1, newLevel(m.top ?? 1)); for (const l of m.lines ?? []) l.level = newLevel(l.level ?? 1); m.ladder = LADDER_V; return m; }
/** The same for a run in progress, and the lost line it may carry. */
export function ladderRun(r: Run): Run { if (r.ladder === LADDER_V) return r; r.level = newLevel(r.level); if (r.relict) r.relict.level = newLevel(r.relict.level); r.ladder = LADDER_V; return r; }

/** A line of the player's that died out, kept as a body. It can turn up again, gone wild. */
export interface Relict { g: Genome; tier: number; muts: MutKey[]; name: string; by: string; at?: string; gens: number; won?: boolean; level: number; min: number }
export interface Run { /** Round 152: the run's route map (src/route.ts), the stop whose card is still to show, the moult's rare card owed by a danger stop, and what the map's events changed (src/routeev.ts EvK). */ map?: import('./route').Route; arrive?: number; rareShed?: boolean; evK?: { hp: number; sp: number; dna: number };
  /** Round 158: the heat modifiers on (src/heat.ts), and the body plan the line began with (SEA_PLANS). */ heat?: string[]; plan?: string; /** Round 160: the part the fluke you carry grew on you (it takes it when it gets off) */ fluke?: string; /** Round 161: a campaign's family line (src/lineage.ts), and the traits its cell handed on (Sim.stat reads them). */ line161?: import('./lineage').Lineage; legacy?: string[];
  /** Round 149: fossils the shore paid for the Cambrian (once a run; the end pays only the rest). */ shore?: number;
  /** Waves of the ice lived through, and the frost boon this run carries. */ ice?: number; frost?: boolean;
  /** Which ladder the level counts on (round 43): missing on a run saved before the eight Hard rungs became five. */ ladder?: number;
  level: number; eggs: number; muts: MutKey[]; open: MutKey[]; conds: CondKey[];
  /** The choice in front of the player, if any: the sea waits. owed: choices still to come. */
  draft: { from: From; picks: MutKey[] } | null; owed: From[]; seen: MutKey[];
  /** The sea whose first brood has laid its egg, whose tail has been dropped, and counters for the feats. */
  laid: number; tail: number; n: Record<string, number>; feats: FeatKey[]; relict: Relict | null; met: boolean; /** Choices dealt again in this sea. */ again?: number; over: '' | 'lost' | 'won'; by: string;
}
export type From = 'birth' | 'sea' | 'giant' | 'relict' | 'rare';
export const newRun = (level: number, open: MutKey[], relict: Relict | null = null): Run => ({ ladder: LADDER_V, level, eggs: level === 0 ? 5 : level >= 6 ? 2 : 3, muts: [], open, conds: ['calm'], draft: null, owed: ['birth'], seen: [], laid: -1, tail: -1, n: {}, feats: [], relict, met: false, over: '', by: '' });
/** Food needed to outgrow a sea in a counted run, as a share of the endless game's: a run has to fit in an evening. */
export const PACE = [0.7, 0.8, 0.85, 0.9, 0.95, 1, 1, 1, 1, 1, 1];
export const KIN_NAMES = ['of the long teeth', 'the patient', 'the unlucky', 'of the mud', 'the hungry', 'of the warm shelf', 'the thorned', 'the quick', 'the last', 'of the black water', 'the stubborn', 'the many'];

// ── Between runs ─────────────────────────────────────────────────────────────
/** What getting through the ice gives every later run: waves lived through, at best, in any run. */
export const ICE_BOONS = [
  { n: 1, name: 'Cold blood', does: 'Every run starts with one more egg.' },
  { n: 2, name: 'Glacial memory', does: 'Every run starts with 40 DNA.' },
  { n: 3, name: 'Frost-hardened', does: 'Every animal of every run has 15% more health.' },
  { n: 5, name: 'Last of the Ordovician', does: 'Every run starts with a trophy part, as if a terror had been beaten.' },
] as const;
export interface Meta { /** Round 168: the Cambrian's synergies found (families.ts SEA_SYNERGIES), for the Codex; and the sea giants beaten at a sea's end. */ syn168?: string[]; bouts168?: string[]; /** Round 158: heat, the body plan last chosen, and every part a line has grown (the codex). */ heat158?: import('./heat').HeatMeta; plan158?: string; seen158?: string[]; /** Round 144: fossils, and what they bought (src/fossils.ts). */ purse?: import('./fossils').Purse; /** Round 80: how many times the whole "what happened in this sea" lesson was shown at a crossing (after 3, one short line). */ toldSel?: number; /** Round 56: the cell stage's own runs (src/cellrun.ts). */ cell?: import('./cellrun').CellMeta; /** Which ladder level, top and the lines' levels count on (round 43). */ ladder?: number; runs: number; wins: number; top: number; feats: FeatKey[]; lines: Relict[]; far: number; level: number; /** What has been counted toward the deeds so far, the batches opened, and the animals opened to begin as. */ deeds?: Partial<Record<DeedKey, number>>; /** Body plans built at least once. */ plans?: string[]; batches?: BatchKey[]; starts?: string[]; /** Times through the deep past, and the origins of life tried. */ deep?: number; /** Round 38: this player has had the campaign's taste of the Cambrian once; later campaigns start in the past. */ tasted?: 1; origins?: string[]; /** The most waves of the ice lived through in one run. */ ice?: number }
/** Cards in a choice. */
export const DEAL = 4;
export const newMeta = (): Meta => ({ runs: 0, wins: 0, top: 1, feats: [], lines: [], far: 0, level: 1 });
export const opened = (feats: FeatKey[], batches: BatchKey[] = []) => MUTS.filter((x) => (!x.feat || feats.includes(x.feat)) && (!x.batch || batches.includes(x.batch))).map((x) => x.key);
