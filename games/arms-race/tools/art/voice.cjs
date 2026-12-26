require('../../../../tools/rfab-key.cjs'); // the RFab key as Windows holds it now, not as this process was started with (repo tools/rfab-key.cjs)
/**
 * The narrator: every spoken line in the game, and the tool that turns them into sound through the RFab API.
 *   node tools/art/voice.cjs              make every line whose file is missing or whose words changed (all at once)
 *   node tools/art/voice.cjs origin_rna sea_burgess   make (again) only these
 *   node tools/art/voice.cjs --walk       THE ONE COMMAND after any change to words the game shows: plays the game headless and muted
 *                                         (tools/readwalk.cjs) to hear what it reads, then makes every missing line, words on screen included
 *   node tools/art/voice.cjs --check      list game keys with no line, and lines with no game key, and run tests/readvoice.test.ts; makes nothing
 * The words on screen (src/read.ts, every card and line the game reads aloud, and the tablet's questions) are made on every run too:
 * one file a sentence, public/voice/read_<hash>.webm, from tools/art/read-lines.json (see readLines below). Each made line is heard
 * back by RFab speech to text, and made once more if under 80% of its words are heard.
 *   node tools/art/voice.cjs --encode     turn the kept mp3s into the game files again (free)
 * Files: public/voice/<kind>_<key>.webm (Opus, mono, 32 kbit/s). The API's mp3s are kept in tools/art/raw/voice (not in git).
 * tools/art/voice-made.json remembers the words each file was made from, so editing a line here and running this again remakes it.
 * Kinds: origin (the ten ideas of how life began, over their films), sea (every sea you can enter, said as you arrive),
 * beast (an animal the first time it goes into your species book), plan (the moment "Your body has become ...").
 * One voice, one direction, so it is one narrator. Never an imitation of a real person.
 */
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { spawnSync } = require('child_process');
const G = path.join(__dirname, '..', '..'), OUT = path.join(G, 'public', 'voice'), RAW = path.join(__dirname, 'raw', 'voice'), MADE = path.join(__dirname, 'voice-made.json');
const API = 'https://api.rfab.ai', VOICE = 'gem-charon';
// Dec 23 2026, Collins: "it should sound like a nature documentary think walking with monsters the game". The register of a big BBC-style prehistoric documentary (never an imitation of any real narrator): grave, awed, life-or-death, measured.
const DIRECTION = 'A British nature-documentary narrator in the grand style of the great prehistoric-life television series: a deep, rich, measured voice full of awe and quiet gravity, as if each moment were a life-or-death drama half a billion years ago. Unhurried but never slow; let the danger and the wonder land; a hint of a smile at the small victories. Not cartoonish, not a children\'s voice, not theatrical shouting.';

const LINES = {
  origin: {
    rna: 'The RNA world. In your cells, DNA keeps the recipes and proteins do the work, and each is needed to make the other. So which came first? In the 1960s, Carl Woese, Francis Crick and Leslie Orgel pointed to RNA, which can carry a recipe and also fold into a working tool. The heart of every ribosome is still made of RNA. You begin as a strand that copies strands.',
    metab: 'Metabolism first. Maybe life began not with a gene, but with a wheel: a loop of chemical reactions that keeps making more of its own parts. Harold Morowitz, Eric Smith and others pointed to a cycle some bacteria still run, building food out of carbon dioxide. Labs have since run big parts of it with nothing but metals and minerals. You begin as a wheel of chemistry that feeds itself.',
    lipid: 'Membranes first. Pour fatty acids into water and they make hollow bubbles all by themselves. Bubbles like these can grow, and split in two. In 2004, Irene Chen and Jack Szostak showed that bubbles holding more RNA grow by stealing fat from their neighbours. Maybe the container came first, and the genes moved in later. You begin as a bubble that wants to grow.',
    vent: 'Alkaline vents. On the sea floor, warm water full of hydrogen seeps up through the rock and builds white stone chimneys, like the Lost City field in the Atlantic. Their walls are full of tiny pores, with alkaline water on one side and the more acid sea on the other. Every living cell still makes its energy from a difference like that. Michael Russell, William Martin and Nick Lane think life began there.',
    clay: 'Life from clay. Clay is made of tiny crystals that grow in layers, and a flaw in one layer is copied into the next. In 1966, Graham Cairns-Smith suggested that the first genes were clay, and that our own molecules took over later, like an arch built on scaffolding. Clay does help: James Ferris found that one kind strings RNA letters into chains fifty long. You begin on a grain of clay.',
    pyrite: 'The iron-sulfur world. Fool\'s gold, called pyrite, forms where iron meets sulfur, and gives off energy as it forms. In 1988, Günter Wächtershäuser, a chemist and patent lawyer, proposed that life began as a thin film of chemistry on its surface. Clusters of iron and sulfur still sit at the heart of many of your oldest enzymes. You begin as a film on a face of pyrite.',
    pond: 'A warm little pond. In a letter in 1871, Charles Darwin wondered whether life began in some warm little pond. Today David Deamer and Bruce Damer argue for hot springs on land. As a pool dries out, building blocks are pushed together into chains, and when the water comes back they float free. Wet, dry, wet, dry. Nobody knows which idea is right. You begin in a drying pool.',
    soup: 'The primordial soup. In the 1920s, Alexander Oparin and J. B. S. Haldane imagined a young sea slowly filling with the molecules of life. In 1953, Stanley Miller sealed water and gases in glass and sent sparks through them, like lightning. Within a week the water turned brown, and in it were amino acids, the building blocks of proteins. You begin in the soup, with food all around you.',
    tide: 'Tidal pools. Long ago the Moon was much closer to the Earth, so the tides were bigger. In 2004, Richard Lathe suggested that pools flooded and dried by the tides could pull paired strands apart, so that each could be copied, over and over, like a machine in a laboratory. Apart, copy, apart again. You begin as the tide goes out.',
    space: 'Seeds from space. In 1969, the Murchison meteorite fell in Australia. Inside it were amino acids, and some of the letters of RNA, made in space. So the building blocks really do fall from the sky. Some, like Svante Arrhenius and Fred Hoyle, went further: life itself came here on a rock from another world. Most scientists doubt it, and it only moves the question somewhere else. You begin as a seed in a falling stone.',
  },
  sea: {
    garden: 'The Quiet Garden. Soft, quilted animals lie on a carpet of slime on the sea floor. Almost nothing here has ever been hunted. You are about to change that.',
    whitesea: 'The White Sea, in what is now Arctic Russia, 555 million years ago. Flat animals lie on the slime and dissolve it beneath them. Nobody has thought of eating anybody yet.',
    mud: 'The Substrate War, 535 million years ago. Worms have started to burrow, and they are tearing up the old carpets of slime. The ground itself is being eaten, and the quiet animals that lived on it are disappearing.',
    phosphate: 'The Phosphate Shallows of China, 535 million years ago. Warm water over phosphate mud, which turns what dies here into stone so finely that tiny embryos survive. Swarms of small animals, and few hunters.',
    china: 'Chengjiang, in southern China, 518 million years ago. Animals now have eyes, shells, armour and grasping claws, and here swim some of the first fish. Everyone is armed now.',
    qingjiang: 'Qingjiang, in China. The same age as Chengjiang, but farther out to sea and a little deeper, with almost none of the same animals. This is the kingdom of jellies: drifting, stinging, in thick plankton.',
    greenland: 'Sirius Passet, in the far north of Greenland. A cold slope at the edge of deep water with almost no oxygen. Eyes count for less here, and the hunters have learned to work in the dark.',
    reef: 'The First Reefs. Sponges with stony cups have learned to build reefs, the first ever made by animals. For about fifteen million years there will be reefs like these, and then they will be gone. Half of everything here wears a shell.',
    emu: 'Emu Bay, on Kangaroo Island in Australia, 514 million years ago. The water is clear and bright, and the hunters here have some of the sharpest eyes of their time. Nothing you do goes unseen.',
    xiaoshiba: 'Xiaoshiba, in southern China. Thick green water, where spiny worms on legs stand in rows and comb food from the current. You see less here, and so do the things looking for you.',
    guanshan: 'Guanshan, on the same Chinese coast as Chengjiang, four million years later. Storms bury the sea floor again and again, and every time, the same families come back. Rich grazing, and more hunters than usual.',
    burgess: 'The Burgess Shale, in the mountains of Canada, 508 million years ago. Animals live at the foot of an underwater cliff, and mudslides come down without warning. The mud keeps whatever it buries, legs, guts and all. That is why we know them so well.',
    kaili: 'Kaili, in southern China, 508 million years ago. A slope planted with early cousins of the starfish, under a sky of soft drifting discs. A tide runs along it, one way, and then the other.',
    spence: 'The Spence Shale, in Utah and Idaho. A dim sea shelf from the same age as the Burgess Shale, home to many of the same kinds of animal. Few hunters, but they spot you from far off.',
    marble: 'Marble Canyon, in Canada, 506 million years ago. Here giant hunters with helmets rake the sea floor for food. Now you are big too: the shadow that other things look up at.',
    utah: 'The House Range of Utah, 504 million years ago. Deep, stale water beside a drowned wall of limestone, where trilobites lie by the million. There is little oxygen here, so your breath comes back slowly.',
    linyi: 'Linyi, in northern China, 504 million years ago. Warm, pale shallows over cushions of living stone, built by microbes, on the far side of the world from the Burgess Shale. Most of the prey here wears a shell.',
    last: 'The Last Cambrian Sea, about 490 million years ago. The deep water has run out of oxygen, and that dead water is rising. Whole families of trilobites are dying out. Stay up where you can breathe.',
    alum: 'The black sea of Sweden, about 495 million years ago. Black mud that smells of rotten eggs, and foul water with little oxygen. Yet some trilobites live here happily.',
    fezouata: 'Fezouata, in Morocco, 478 million years ago, near the South Pole of its day. This is the Ordovician. The sea is full again, fuller than ever, and some old Cambrian families are still here, grown into giants.',
    baltic: 'The Baltic Shelf, about 465 million years ago. A pink limestone floor, trilobites with eyes on tall stalks, and long, straight-shelled nautiloids hunting overhead.',
    crater: 'The Drowned Crater, in Iowa, 467 million years ago. A rock from space blasted a hole about five kilometres wide, and the sea flooded in. In its dark, still water lived the oldest sea scorpions we know.',
    cincinnati: 'Cincinnati, about 450 million years ago: a warm, shallow sea over Ohio, Indiana and Kentucky. The floor is paved with shells and planted with sea lilies, like stone flowers. It is crowded as a city, and so are the hunters.',
    ice: 'The Ice, 445 million years ago, at the end of the Ordovician. Glaciers cover the south, and the ice is drinking the sea. In a million years or so, about 85 of every hundred kinds of animal will be gone: one of the five great mass extinctions.',
    hudson: 'The Draining Sea, in what is now Manitoba, then on the equator. It is hot here, but at the other end of the world the water is being locked up as ice, so the sea is draining away.',
  },
  plan: {
    trilobite: 'A trilobite: a hard, jointed shell and many legs. Trilobites were among the most successful animals ever, and lasted about 270 million years.',
    radiodont: 'A radiodont: big grasping arms in front of a round mouth. Radiodonts were the first giant hunters.',
    opabinia: 'The body plan of Opabinia: five eyes, and a long nozzle with a claw for grabbing food. When it was first shown to scientists, they laughed.',
    wiwaxiid: 'The body plan of Wiwaxia: a soft body covered in scales, with two rows of tall spines to keep hunters off.',
    halkieriid: 'The body plan of Halkieria: a slug in chain mail, with a small shell at each end.',
    lobopodian: 'An armoured lobopodian, like Hallucigenia: a worm on soft legs with spines on its back. Its living cousins are the velvet worms.',
    bivalved: 'A bivalved arthropod: a folded shell over a jointed body, like a little shrimp inside a clam.',
    rangeomorph: 'A rangeomorph: a frond whose every branch is made of smaller copies of itself. They were among the first large living things.',
    combjelly: 'A comb jelly. Rows of beating hairs, like tiny combs, carry it through the water. Some scientists think comb jellies split off before every other kind of animal.',
    snail: 'A sea snail: a coiled shell to hide in, and a tongue like a file for scraping up food.',
    nautiloid: 'A nautiloid: a long shell full of air chambers to float with, and tentacles to grab prey. A relative of squid and octopus.',
    sealily: 'A sea lily: a cousin of the starfish on a long stalk, holding its arms up to catch food from the water.',
  },
  beast: {
    dickinsonia: 'Dickinsonia. A flat, quilted animal up to the size of a doormat. Traces of cholesterol in its fossils finally proved it was an animal.',
    charnia: 'Charnia. It looks like a fern, but it lived in deep water where no light reached. A schoolgirl found the first one, and was told there were no fossils in rocks that old.',
    funisia: 'Funisia. Ropes of tubes growing in crowds, all of the same age and size. It may be the earliest sign of animals spawning together, as corals do.',
    tribrachidium: 'Tribrachidium. A little disc with three curled arms. No animal alive today is built in threes like this.',
    kimberella: 'Kimberella. It scraped the slime with its mouth and left fan-shaped scratches behind. It may be an early relative of snails and clams.',
    spriggina: 'Spriggina. It seems to have a head, and a body made of segments. Scientists still do not agree on what it was.',
    cloudina: 'Cloudina. A tube of stacked cones: one of the first animal skeletons. Some have holes drilled in them, perhaps by the first hunters.',
    saccorhytus: 'Saccorhytus. A tiny bag with a mouth, one millimetre long. It was once called our oldest ancestor, but better scans moved it to the animals that shed their skin, like insects.',
    aldanella: 'Aldanella. A coiled shell the size of a pinhead, from the first wave of tiny shelled animals.',
    anabarites: 'Anabarites. Little three-sided tubes from the very start of the Cambrian. Probably a distant relative of the jellyfish.',
    treptichnus: 'Treptichnus is known only from its burrows, not its body. The first of these zigzag burrows marks the start of the Cambrian.',
    protohertzina: 'Protohertzina. We know it from its grasping hooks, shaped like those of living arrow worms. One of the first hunters of the open water.',
    eccentrotheca: 'Eccentrotheca. A tube built from rings of mineral, stacked unevenly. An early relative of the lamp shells.',
    archaeocyathus: 'Archaeocyathus. A sponge with a stony cup, one of the builders of the first animal reefs. Within about fifteen million years, nearly all of them were gone.',
    fallotaspis: 'Fallotaspis, one of the earliest trilobites. Trilobites appear in the rocks with complex eyes already finished.',
    haikouichthys: 'Haikouichthys. A fish the length of a paperclip, with gills, eyes, and a skull of soft cartilage. It sits close to the line that leads to you.',
    myllokunmingia: 'Myllokunmingia, the other contender for the oldest fish. No jaws, no bones and no teeth, but a fish all the same.',
    vetulicola: 'Vetulicola. A box with a mouth at one end and a tail at the other. It may be a distant cousin of ours.',
    yunnanozoon: 'Yunnanozoon. It has been called a worm, a chordate and an early backboned animal. Scientists still argue, mostly about its gill bars.',
    fuxianhuia: 'Fuxianhuia. An early arthropod kept so well that its brain and blood vessels have been mapped, though not everyone agrees on what was kept.',
    microdictyon: 'Microdictyon. For years only its net-shaped plates were known. They turned out to be shoulder pads on a worm with legs.',
    eoredlichia: 'Eoredlichia. A common early trilobite, sometimes found with its feelers and its gut still in place.',
    naraoia: 'Naraoia. A cousin of the trilobites that never hardened its shell. Its family lived on long after the Cambrian.',
    maotianshania: 'Maotianshania. A hooked mud worm found by the thousand, named after Maotian Hill, where the Chengjiang fossils were found.',
    kylinxia: 'Kylinxia, named after a creature of Chinese legend made from many animals. It had five eyes like Opabinia, grasping arms like Anomalocaris, and the body of an arthropod.',
    houcaris: 'Houcaris. A big radiodont known mostly from its spiny arms, built for holding prey that struggles.',
    omnidens: 'Omnidens, which means all teeth. We know it from a mouth as wide as a saucer. If the rest of it matched, it was the largest animal of the Cambrian.',
    luolishania: 'Luolishania. A tiny worm with legs. It stood on its back legs and sieved food from the water with its feathery front ones.',
    halkieria: 'Halkieria. A slug in chain mail, covered in about two thousand little armour plates, with a small shell at each end.',
    kerygmachela: 'Kerygmachela. Part legged worm, part Anomalocaris, it swam with flaps along its sides.',
    pambdelurion: 'Pambdelurion. Half a metre of flaps and bristly arms around a round mouth: a giant swimming cousin of the velvet worms.',
    tamisiocaris: 'Tamisiocaris. A giant from a family of hunters that switched to eating plankton: a whale, long before whales.',
    timorebestia: 'Timorebestia, the terror beast. A swimming arrow worm as long as your forearm, with swimming arthropods still in its gut.',
    kiisortoqia: 'Kiisortoqia. An arthropod whose feelers had turned into spiny, grabbing weapons.',
    redlichia: 'Redlichia rex. A trilobite that ate other trilobites. Fossil droppings near it are full of crushed shell.',
    daleyae: 'Anomalocaris daleyae. A hunter with thousands of lenses in each eye, among the sharpest eyes of its time.',
    echidnacaris: 'Echidnacaris. A radiodont with eyes set flat against its head for dim water, and arms built for sieving food.',
    isoxys: 'Isoxys. A little swimmer in a folded shell with a spike at each end, and huge eyes. It lived in almost every Cambrian ocean.',
    tuzoia: 'Tuzoia. A spiny, net-patterned shell as big as your hand. For decades, only empty shells were found.',
    wronascolex: 'Wronascolex. A ringed worm with a spiny throat, armoured in rows of tiny plates.',
    emucaris: 'Emucaris. A soft-shelled cousin of the trilobites, found only on Kangaroo Island.',
    nesonektris: 'Nesonektris. A swimmer with a stiff rod in its tail. If that rod is the start of a backbone, it is a distant relative of ours.',
    estaingia: 'Estaingia, the most common fossil at Emu Bay. Many are found in the middle of shedding their shell.',
    anomalocaris: 'Anomalocaris, the strange shrimp. Its parts were first named as a shrimp, a jellyfish and a sea cucumber, before anyone saw they were one big hunter.',
    opabinia: 'Opabinia. Five eyes, and a long nozzle with a claw at the end. When it was first shown at a scientific meeting, people laughed.',
    hallucigenia: 'Hallucigenia. It was first drawn upside down and back to front. The spines go on its back, and the blob at one end was not its head.',
    wiwaxia: 'Wiwaxia. A scaly slug with two rows of tall blades. Many of the blades are broken, so something tried to eat it.',
    pikaia: 'Pikaia. Long held up as an early relative of ours, with blocks of muscle along its body, like a fish.',
    marrella: 'Marrella, the most common arthropod of the Burgess Shale. Tiny ridges on its horns split light into colours, so it probably shimmered.',
    ottoia: 'Ottoia. A burrowing worm with a spiny throat. Its gut holds its neighbours, and sometimes its own kind.',
    sidneyia: 'Sidneyia. It crushed trilobites and shells between its spiny legs. It is named after the discoverer\'s teenage son, who found the first one.',
    peytoia: 'Peytoia. A round mouth ringed with teeth, first thought to be a jellyfish. It turned out to belong to a hunter.',
    hurdia: 'Hurdia. A radiodont with a long, hollow helmet sticking out from its head. Nobody is sure what the helmet was for.',
    aysheaia: 'Aysheaia. A walking worm with stubby legs, found among sponges, which it probably ate.',
    olenoides: 'Olenoides. A trilobite whose legs had spines to shred food on its way to the mouth. Some carry healed bite wounds.',
    canadaspis: 'Canadaspis. A little shrimp-like animal in a folded shell, found by the thousand, stirring the mud for scraps.',
    waptia: 'Waptia. It carried its eggs under its shell: one of the oldest known cases of a parent caring for its young.',
    leanchoilia: 'Leanchoilia. Its great front arms ended in long whips, for catching, for feeling, or both.',
    nectocaris: 'Nectocaris. It has been called the first squid, and a relative of arrow worms. Scientists still argue, mostly about the funnel under its head.',
    odontogriphus: 'Odontogriphus, the toothed riddle. A flat grazer that scraped up food with a rasping tongue, like a snail with no shell.',
    dinomischus: 'Dinomischus. A little goblet on a stalk, fixed to the sea floor. It may be an early relative of the comb jellies.',
    vauxia: 'Vauxia. A branching sponge, with a skeleton made of a tough material a bit like the shell of an insect.',
    burgessomedusa: 'Burgessomedusa, the oldest clear swimming jellyfish. A bell with more than ninety stinging tentacles.',
    titanokorys: 'Titanokorys. Half a metre long and mostly helmet. It raked the sea floor and ate whatever came up.',
    cambroraster: 'Cambroraster. Its wide helmet reminded scientists of a starship from a famous space film. Its arms were rakes for combing the mud.',
    tokummia: 'Tokummia. Claws like can openers, and true jaws called mandibles. It sits near the root of the line that led to insects and crabs.',
    balhuticaris: 'Balhuticaris. More than a hundred body segments and around two hundred legs. It probably swam on its back.',
    metaspriggina: 'Metaspriggina. An early fish whose first gill bars are thicker than the rest. Over a hundred million years, bars like those became jaws.',
    yawunik: 'Yawunik. Its front claws carried teeth and long whips at once, for catching and for feeling.',
    stanleycaris: 'Stanleycaris. A small radiodont with a third, large eye in the middle of its face.',
    kootenayscolex: 'Kootenayscolex. A bristle worm, a relative of the earthworm, with a pair of feelers on its head.',
    mollisonia: 'Mollisonia. Tiny pincers in front of its mouth: an early hint of spiders and scorpions.',
    elrathia: 'Elrathia, the trilobite sold in museum shops all over the world. It lived in water with very little oxygen.',
    agnostus: 'Agnostus. A tiny, blind trilobite with only two body segments, that could fold shut like a locket. Some scientists doubt it was a true trilobite at all.',
    plectronoceras: 'Plectronoceras, the first certain cephalopod. A shell the size of a thumbnail, and behind it, every squid and octopus that ever lived.',
    skara: 'Skara. A crustacean as small as a grain of sand, kept in three dimensions down to its hairs.',
    mosineia: 'Mosineia. It lived on a tidal flat, and animals like it may have made the oldest footprints on land.',
    cambropachycope: 'Cambropachycope. One and a half millimetres long, and mostly one big compound eye.',
    conodont: 'A conodont. For 130 years, only its teeth were known. They were among the first teeth in our own family line.',
    aglaspis: 'Aglaspis. It looks like a horseshoe crab, with a shell made of phosphate, the same mineral as your bones.',
    yorgia: 'Yorgia. It left a trail of its own outlines in the slime: each one a place where it lay still and dissolved its dinner.',
    parvancorina: 'Parvancorina. A little shield with an anchor shape on its back. The fossils tend to face into the current, so it could probably turn itself.',
    ikaria: 'Ikaria. The size of a grain of rice, with a front and a back. It may be the oldest animal we know that is built like you.',
    eoandromeda: 'Eoandromeda. Eight arms in a spiral, like a tiny galaxy. It may be an early comb jelly.',
    swartpuntia: 'Swartpuntia. Three quilted sails on a stalk: one of the last of the old soft animals, still standing just before the Cambrian.',
    namacalathus: 'Namacalathus. A stony goblet with windows, on a stem. It grew a skeleton millions of years before skeletons were common.',
    rangea: 'Rangea, the first fossil from before the Cambrian ever described. Every branch is made of smaller copies of itself.',
    auroralumina: 'Auroralumina. Two cups full of tentacles, related to jellyfish, and maybe the first animal that hunted other animals. It is named after David Attenborough, who hunted fossils nearby as a boy.',
    quaestio: 'Quaestio. It has a mark like a question mark on its back. It is the oldest animal we know whose left and right sides do not match.',
    olivooides: 'Olivooides. We have its eggs, its embryos and its hatchlings, all smaller than a millimetre. Few animals have a childhood this well recorded.',
    latouchella: 'Latouchella. A curled cap a few millimetres across, from the first crowd of small shells. Probably a mollusc.',
    eokinorhynchus: 'Eokinorhynchus, a mud dragon. An armoured, spiny worm as long as a sesame seed. Its relatives still live between grains of sea mud.',
    haplophrentis: 'Haplophrentis, a hyolith. An ice cream cone with a lid, and two curved stilts to hold it off the mud. It took about 175 years to work out what it was related to.',
    lingulella: 'Lingulella. A lamp shell on a stalk. It looks so like the living Lingula that half a billion years seem to vanish.',
    xianguangia: 'Xianguangia. It was filed as a sea anemone, until someone looked hard at its combs. Now it is thought to be a comb jelly that had not yet let go of the floor.',
    maotianoascus: 'Maotianoascus. A comb jelly with eight plump lobes. Comb jellies are the largest animals that swim by beating tiny hairs, then and now.',
    collinsium: 'Collinsium, the Hairy Collins\' Monster, named after Desmond Collins, who found something like it decades before. Up to 72 spikes, and it strained food from the water.',
    diania: 'Diania, the walking cactus. Its thick, thorny legs were briefly hailed as the missing step between worms and crabs. Then scientists looked again.',
    jianfengia: 'Jianfengia. A thin swimmer with many pairs of legs, and one pair of clawed arms held out in front.',
    haikoucaris: 'Haikoucaris. A small hunter whose clawed front arms look a lot like a spider\'s fangs, long before there were spiders.',
    amplectobelua: 'Amplectobelua, the embracing beast. One spine on each arm is so long that the arm closes on it like pliers.',
    lyrarapax: 'Lyrarapax. A small radiodont whose brain is preserved, laid out much like the brain of a living velvet worm.',
    retifacies: 'Retifacies. Named for the net pattern stamped all over its shield. A flat, quiet thing the size of a hand.',
    cindarella: 'Cindarella. A soft cousin of the trilobites with more than two thousand lenses in each stalked eye. Enough to live by daylight in clear water.',
    cricocosmia: 'Cricocosmia. A worm with two rows of studs down its sides, living in a burrow among crowded neighbours, and eating mud.',
    kunmingella: 'Kunmingella. A double shell the size of a lentil. Some still carry their eggs on their back legs.',
    yohoia: 'Yohoia. An elbowed arm with four spines, folded under its head like a mantis shrimp\'s. It may have struck the same way.',
    buenellus: 'Buenellus, the trilobite of Sirius Passet, in a sea crowded with things that were not trilobites.',
    sirilorica: 'Sirilorica. A worm in a case of long plates. Its living relatives are microscopic, and one kind may live without any oxygen at all.',
    arthroaspis: 'Arthroaspis. One of the big, common animals of its cold sea: a broad shield and a body of fourteen smooth plates.',
    phragmochaeta: 'Phragmochaeta. One of the oldest known bristle worms, already wearing a coat of bristles, and walking on them too.',
    kangacaris: 'Kangacaris. A soft cousin of the trilobites from Kangaroo Island, and named after it.',
    balcoracania: 'Balcoracania. Up to 103 body segments, in an animal the length of a fingernail: the record for a trilobite.',
    wisangocaris: 'Wisangocaris. Its stomach is full of broken trilobite. It is an early cousin of scorpions and horseshoe crabs.',
    amiskwia: 'Amiskwia. It was called an arrow worm, then a ribbon worm, then nothing in particular. In 2019, jaws were found inside its head.',
    eldonia: 'Eldonia. A soft disc with a coiled gut. It looks like a jellyfish, but it is probably closer to the starfish.',
    thaumaptilon: 'Thaumaptilon. A leaf-shaped animal that looks as if it belongs in the older, quieter seas. Some scientists think it is a survivor of those times.',
    emeraldella: 'Emeraldella. Long sweeping feelers at one end, a long spine at the other. Only about twenty have ever been found.',
    habelia: 'Habelia. A spider cousin with a bite like a nutcracker. It crushed shells with the bases of its legs.',
    helmetia: 'Helmetia. Broad as a plate and thin as a leaf, with two spikes at the front.',
    odaraia: 'Odaraia. It swam inside its own shell like the filling in a taco, probably upside down, steering with a three-bladed tail.',
    canadia: 'Canadia. A bristle worm whose bristles split light like a compact disc. It glittered as it moved.',
    selkirkia: 'Selkirkia. A hunting worm that lived in a tube it built itself. One tube in five still has its owner inside.',
    oesia: 'Oesia. For a century its tall tube full of holes was thought to be seaweed. Then the animal was found inside: a distant relative of ours.',
    siphusauctum: 'Siphusauctum, the tulip animal. It pumped water through its bulb to feed. One slab of rock holds more than sixty of them.',
    gogia: 'Gogia. A plated vase with a crown of thin arms: an early member of the family of sea urchins and starfish.',
    choia: 'Choia. A sponge shaped like a sunburst, propped up off the mud on its own glassy needles.',
    chancelloria: 'Chancelloria. A bag covered in star-shaped spines. Too simple for an animal with organs, too well armed for a sponge. Nobody is sure what it was.',
    tegopelte: 'Tegopelte. One of the largest animals of the Burgess Shale. Only two bodies are known, and some footprints, made at speed, that may be its own.',
    herpetogaster: 'Herpetogaster. A curled body on a stalk, with two branching arms for catching food. Its name means creeping stomach.',
    capinatator: 'Capinatator. An arrow worm with about fifty grasping spines around its head. Its living relatives are smaller, and make do with fewer.',
    mosura: 'Mosura, the sea moth. Three eyes, clawed arms, and a back end packed with gills. It was described only in 2025.',
    sanctacaris: 'Sanctacaris, nicknamed Santa Claws, for the bundle of grabbing limbs under its head. It sits near the root of the spiders\' family tree.',
    bredocaris: 'Bredocaris. An adult less than a millimetre long that kept the look of a larva, preserved down to its hairs.',
    olenus: 'Olenus. A trilobite that thrived in foul mud with almost no oxygen. One idea is that it farmed sulfur bacteria on its gills.',
    paradoxides: 'Paradoxides. A trilobite as long as your forearm. The same kinds are found in Wales and in Newfoundland, which were neighbours back then.',
    climactichnites: 'The Climactichnites animal is known only from its trails, like tyre tracks across a Cambrian beach. It was probably a very large slug-like animal. Its body is a guess.',
    dikelocephalus: 'Dikelocephalus. A trilobite up to half a metre long, from the last few million years of the Cambrian.',
    utaurora: 'Utaurora. For a century, Opabinia had no certain relatives. In 2022 it got one: this fossil, which had been filed as a radiodont.',
    pahvantia: 'Pahvantia. It was first thought to strain food with an amazingly fine mesh. Looked at again, the mesh turned out to be part of its body.',
    buccaspinea: 'Buccaspinea, the spiny mouth. The best fossil has lost its head but kept its mouth, which is the part that would worry you.',
    charniodiscus: 'Charniodiscus. A quilted feather on a stalk, held down by a disc. For a long time only the discs were found, and they were taken for jellyfish.',
    fractofusus: 'Fractofusus. A spindle made of branches made of branches. The way they lie on the rock suggests they spread by runners, like strawberry plants.',
    bradgatia: 'Bradgatia. A lettuce of fronds from water too deep for light. It was not a plant: there was no light down there for a plant to use.',
    haootia: 'Haootia. Bundles of fibres run through its body, and they look like muscle. If they are, it is the oldest muscle anyone has found.',
    uncus: 'Uncus. A little worm bent like a fish hook, described in 2024. It may be the oldest of the animals that grow by shedding their skin, like insects do today.',
    attenborites: 'Attenborites. A wrinkled bag the size of a raisin, named after David Attenborough. It may have drifted in open water, when almost nothing else did.',
    yilingia: 'Yilingia. One was found at the end of the trail it was making when it died. Finding an animal with its own track is very rare.',
    wufengella: 'Wufengella. A bristly worm in a coat of little caps. It sits near the point where the lamp shells and their kin went their own way.',
    youti: 'Youti. A larva no bigger than a poppy seed, with its brain, gut and blood vessels still inside. Scientists scanned it, instead of cutting it open.',
    facivermis: 'Facivermis. A legged worm that moved into a tube and lost its back legs. One of the first animals known to have become simpler.',
    cotyledion: 'Cotyledion. A goblet on a stalk, covered in little scales. Better fossils showed a U-shaped gut, and moved it to the goblet worms, which still live today.',
    bushizheia: 'Bushizheia. Two front limbs a third as long as its body, with at least a dozen joints each, as if borrowed from something bigger.',
    guangweicaris: 'Guangweicaris. A late cousin of Fuxianhuia, from a shelf where storms kept burying everyone.',
    guanshancaris: 'Guanshancaris. Its arms are found beside broken trilobites and bitten lamp shells. That is not proof, but it is a poor alibi.',
    shaihuludia: 'Shaihuludia. A bristle worm whose bristles were fused into blades. Only one fossil is known, and it is named after the giant sandworms of the book Dune.',
    ctenocystis: 'Ctenocystis. A plated box with a comb across its mouth: a cousin of the starfish, from before their family settled on having five of everything.',
    amecephalus: 'Amecephalus. A broad, flat trilobite with a wide brim, like a hat that walks.',
    ctenorhabdotus: 'Ctenorhabdotus. A comb jelly with 24 rows of combs. The ones alive today make do with eight.',
    cordaticaris: 'Cordaticaris. Known from its arms and a striped, heart-shaped shield. Its length is an estimate from its cousins.',
    damesella: 'Damesella. A warty trilobite with a fringe of spines around its tail.',
    neodrepanura: 'Neodrepanura. Its tails weather out of the rock by the thousand. In China, people took them for little stone bats, and carved inkstones from the slabs.',
    ctenopyge: 'Ctenopyge. A trilobite the size of a thumbnail, with spines longer than itself. It seems to have hovered over mud that nothing else could live on.',
    rehbachiella: 'Rehbachiella. Thirty stages of its childhood are known, each smaller than a full stop, all kept in three dimensions.',
    aegirocassis: 'Aegirocassis. Two metres long, and it ate plankton. The family of the great hunters ended with a gentle giant, something like a whale.',
    falciscaris: 'Falciscaris. Known from its front arms, with blades like sickles eleven centimetres long. It combed the mud for hidden prey. It was described in 2025.',
    furca: 'Furca. A cousin of Marrella, thirty million years later, with more spikes.',
    setapedites: 'Setapedites. A tiny early relative of the horseshoe crabs. Hundreds have been found, which is how scientists could work out its legs.',
    ampyx: 'Ampyx. A blind trilobite with a long spike on its nose. Some are found in single file, spines touching, as if they were marching in a line when the mud came down.',
    plumulites: 'Plumulites. A worm covered in plates like the tiles of a roof. For 150 years only the separate plates were known, and they were blamed on barnacles, starfish and molluscs.',
    cantabrigiaster: 'Cantabrigiaster. One of the oldest starfish-like animals. Its arms have no edges yet, only rows of struts.',
    megistaspis: 'Megistaspis. A broad, smooth trilobite as long as your forearm. A few kept their legs, and some of the legs had spikes.',
    didymograptus: 'Didymograptus, the tuning-fork graptolite. A whole colony of tiny animals, each in its own cup. Geologists use graptolites like this one to tell the age of rocks.',
    pricyclopyge: 'Pricyclopyge. Almost all eyes. It swam in dim water, maybe upside down, and two round spots on its back may have made light.',
    neoasaphus: 'Neoasaphus. A trilobite with its eyes on tall stalks, many times higher than its head. It may have lain hidden in the mud and watched.',
    lituites: 'Lituites. Its shell started out coiled, then grew straight, ending in a little curl like a walking stick. In China such fossils are called pagoda stones.',
    orthoceras: 'Orthoceras. A straight-shelled cousin of the squid. Whole floors of Swedish limestone are paved with it, and so are many hotel lobbies.',
    endoceras: 'Endoceras. Its best shell is three metres long, with both ends missing. Whole, it may have reached nearly six metres: bigger than any animal before it.',
    cameroceras: 'Cameroceras. Books say nine metres long, but that number goes back to one shell nobody can find. It was probably a more modest giant.',
    hoplolichas: 'Hoplolichas. A trilobite that dealt with anyone who might bite it by growing horns in every direction.',
    echinosphaerites: 'Echinosphaerites. A stone ball with a few thin arms, a cousin of sea urchins. They are called crystal apples, for the crystals that fill them as fossils.',
    pentecopterus: 'Pentecopterus, the oldest known sea scorpion: 1.7 metres long, from a flooded meteorite crater. It is named after an ancient Greek warship.',
    iowagnathus: 'Iowagnathus. A conodont whose teeth alone are more than three centimetres long. The rest was probably half a metre of eel-like body, but nobody has found it.',
    ceratiocaris: 'Ceratiocaris. A shrimp-like animal in a folded shell, with a three-pointed tail. That design lasted well over a hundred million years.',
    astraspis: 'Astraspis. A jawless fish in armour studded with tiny stars. Break a piece and it is like a tooth inside, because it is made of the same stuff.',
    sacabambaspis: 'Sacabambaspis. A jawless fish with two eyes at the very front, like headlights. Dozens were found in one layer, killed by a flood of fresh water.',
    isotelus: 'Isotelus. The largest complete trilobite ever found was one of these: seventy centimetres long, from the shore of Hudson Bay.',
    flexicalymene: 'Flexicalymene. Found rolled up into balls by the thousand. Children around Cincinnati keep them in jars.',
    triarthrus: 'Triarthrus. Some of its fossils have turned to fool\'s gold, down to their feelers. In 2017, two were found with their eggs, tucked under the head.',
    cryptolithus: 'Cryptolithus. A blind trilobite behind a collar of pits like lace. People have argued about what the lace was for since the 1800s.',
    megalograptus: 'Megalograptus. A sea scorpion whose spiny arms made a catching basket. Its first scrap was mistaken for a graptolite, so its name means great writing.',
    promopalaeaster: 'Promopalaeaster. An early starfish, found still hunched over a clam. Starfish have been eating clams ever since.',
    grewingkia: 'Grewingkia, a horn coral. One animal in one stone horn, adding a ridge as it grew. It is no close relative of the corals alive today.',
    glyptocrinus: 'Glyptocrinus, a sea lily. A starfish cousin on a stalk of stone beads, its arms raised to catch food. Their broken stems make whole beds of limestone.',
    platystrophia: 'Platystrophia. A lamp shell with a zigzag edge, so it could open wide but let only small things in.',
    cyclonema: 'Cyclonema. A sea snail of the Cincinnati seas. Some snails of its time lived on sea lilies, sitting by the exit and eating what came out.',
    constellaria: 'Constellaria, a moss animal. Thousands of tiny animals building one stony bush, marked all over with stars.',
    promissum: 'Promissum. A big conodont, with its eyes and swimming muscles preserved. It was first described as an early land plant.',
    onychopterella: 'Onychopterella. A small sea scorpion from cold water. Its gut, and even its gills, are there in the rock.',
    soomaspis: 'Soomaspis. A cousin of Naraoia, still without a hard shell, living in the mud under the melting ice.',
    mucronaspis: 'Mucronaspis. While the warm-water trilobites died, this one followed the cold around the world. Then the ice melted.',
    lunataspis: 'Lunataspis, the oldest known horseshoe crab. Its family has lived through every great extinction since.',
    hirnantia: 'Hirnantia, the lamp shell of the great dying. Wherever rocks from those years are found, it is there, because most others were gone.',
    normalograptus: 'Normalograptus. Nearly all the graptolites died in the cold. The ones that came after are thought to come from a few survivors like this.',
  },
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const hash = (t) => crypto.createHash('sha1').update(VOICE + '|' + DIRECTION + '|' + t).digest('hex').slice(0, 12);
const all = () => Object.entries(LINES).flatMap(([kind, o]) => Object.entries(o).map(([key, text]) => ({ name: kind + '_' + key, text })));

/** The game's own keys, read from its source, to find lines that are missing or left over. */
function check() {
  const esbuild = require(path.join(G, 'node_modules', 'esbuild')), tmp = path.join(RAW, '_keys.cjs');
  fs.mkdirSync(RAW, { recursive: true });
  esbuild.buildSync({ stdin: { contents: "export { BEASTS, SITES } from './src/data'; export { BODY_PLANS } from './src/bodies'; export { ORIGINS } from './src/origins';", resolveDir: G, loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', outfile: tmp, loader: { '.json': 'json' }, logLevel: 'error' });
  const d = require(tmp), want = { origin: d.ORIGINS.map((o) => o.key), sea: d.SITES.flat().map((t) => t.key), plan: d.BODY_PLANS.map((p) => p.key), beast: d.BEASTS.map((b) => b.id) };
  let bad = 0;
  for (const k in want) {
    const miss = want[k].filter((x) => !LINES[k][x]), extra = Object.keys(LINES[k]).filter((x) => !want[k].includes(x));
    console.log(`${k}: ${want[k].length} in the game, ${Object.keys(LINES[k]).length} lines${miss.length ? '; NO LINE: ' + miss.join(' ') : ''}${extra.length ? '; NOT IN THE GAME: ' + extra.join(' ') : ''}`);
    bad += miss.length + extra.length;
  }
  return bad;
}

async function speak(l) {
  const key = (process.env.RFAB_API_KEY || '').trim();
  // The voice's provider takes 1,000 lines a minute (its own limit, said in its 429): a line turned away waits as long as it is told
  // (plus a random few seconds, so the waiting ones do not all come back at once) and tries again, up to 12 times.
  for (let i = 0; i < 12; i++) {
    let wait = 4000 * Math.min(i + 1, 4);
    try {
      const r = await fetch(API + '/api/audio/synthesize', { method: 'POST', headers: { 'X-API-Key': key, 'Content-Type': 'application/json' }, body: JSON.stringify({ text: l.text, voice: VOICE, format: 'mp3', direction: DIRECTION }) });
      const b = Buffer.from(await r.arrayBuffer());
      if (r.ok && b.length > 2000) return b;
      const said = b.toString(), m = /retry in (\d+)s|Rate limit/i.exec(said);
      if (m) wait = (Number(m[1]) || 10) * 1000 + Math.random() * 6000; else console.log(`${l.name}: HTTP ${r.status} ${said.slice(0, 200)}`);
      if (r.status === 402 || r.status === 401) throw new Error('stop');
    } catch (e) { if (e.message === 'stop') throw e; console.log(`${l.name}: ${e.message}`); }
    await sleep(wait);
  }
  throw new Error(l.name + ': no sound after 12 tries');
}

/** mp3 → Opus in WebM: mono, 32 kbit/s, the silence at both ends trimmed. */
function encode(mp3, out) {
  // The API's voice leaves most of a second between sentences: pauses over 0.35 s are cut to 0.35 s, and it is played 8% quicker.
  const trim = 'silenceremove=start_periods=1:start_threshold=-50dB,silenceremove=stop_periods=-1:stop_duration=0.35:stop_threshold=-36dB:stop_silence=0.35,atempo=1.08,apad=pad_dur=0.15';
  const r = spawnSync('ffmpeg', ['-y', '-v', 'error', '-i', mp3, '-af', trim, '-ac', '1', '-c:a', 'libopus', '-b:a', '32k', out]);
  if (r.status) throw new Error('ffmpeg: ' + r.stderr);
}

// ── The words on screen (src/read.ts): read sentence by sentence by this same narrator ─────────────────────────────────────────────
// tools/art/read-collect.cjs finds every sentence; tools/art/read-lines.json keeps, for each, what the narrator SAYS ("spoken"): the
// sentence itself, or, for one the code fills in (a number, a name: "So far 3 of 8"), the same thing said without the part that changes
// (written by a model once, then kept; edit it there by hand and run this again to remake that file; "" = silent on purpose).
// The game's bank, src/readvoice.ts, is written from it. Files: public/voice/read_<hash>.webm.
const READ = path.join(__dirname, 'read-lines.json'), BANK = path.join(G, 'src', 'readvoice.ts'), CHAT = 'claude:claude-opus-5-6';
const REWRITE = `You write what a calm nature-documentary narrator SAYS for a line of words shown in a video game about early life (cells, the Cambrian sea).
Each line below has parts the game fills in while playing: * is a word or name, # is a number. The screen still shows the line with them filled in; the narrator's file is made once, so the spoken version must NOT contain *, #, or any guessed number or name. Say the same thing naturally without them, short, in plain words a ten-year-old follows, as one person talking ("So far * of #" -> "Not there yet."; "You ate # of them!" -> "You ate them!"; "Two * are coming up, one on each side of you!" -> "Two of them are coming up, one on each side of you!"). Keep fixed facts that are written out in words. If nothing worth saying is left without the filled-in parts (a bare score, a counter, a menu label, a list of stats), answer "" (silent).
Answer ONLY a JSON object mapping each line's number to its spoken text.`;

async function chat(prompt) {
  const key = (process.env.RFAB_API_KEY || '').trim();
  for (let i = 0; i < 4; i++) {
    try {
      const r = await fetch(API + '/api/chat/completions', { method: 'POST', headers: { 'X-API-Key': key, 'Content-Type': 'application/json' }, body: JSON.stringify({ model: CHAT, messages: [{ role: 'user', content: prompt }], maxTokens: 8000, temperature: 0.2 }) });
      const j = await r.json(); if (r.ok && j.content) { spent.chat += j.tokensBilled ?? 0; return j.content; }
      console.log('chat: HTTP ' + r.status + ' ' + JSON.stringify(j).slice(0, 200)); if (r.status === 402 || r.status === 401) throw new Error('stop');
    } catch (e) { if (e.message === 'stop') throw e; console.log('chat: ' + e.message); }
    await sleep(4000 * (i + 1));
  }
  throw new Error('chat: no answer after 4 tries');
}
const spent = { chat: 0, tts: 0, stt: 0 };

/** Every sentence, with what is said for it; asks the model for the lines the code fills in that have no spoken form yet (all at once). */
async function readLines() {
  const { R, all } = require('./read-collect.cjs').collect(), old = fs.existsSync(READ) ? JSON.parse(fs.readFileSync(READ, 'utf8')) : {}, out = {}, ask = [];
  for (const [k, v] of all) {
    const o = old[k], fills = k.includes('*') || v.from === 'walk#';
    /* Dec 25 2026: a template the code fills with a number at play time ("hits % harder", "slows for N s", the mate screen's lines) is not a sentence: said as written, the narrator read the placeholder ("poisons for en-ess"). Silent, like a fill with no spoken form. */
    if (!fills && /(^|\s)%(\s|$)|(^|\s)N(\s|$)/.test(v.say)) out[k] = { say: v.say, from: v.from, spoken: '' };
    else if (o && (o.fixed || o.say === v.say || fills && o.spoken !== undefined && o.say.replace(/\d[\d,]*/g, '#') === v.say.replace(/\d[\d,]*/g, '#'))) out[k] = { ...o, say: o.fixed ? o.say : v.say, from: v.from };
    else if (!fills) out[k] = { say: v.say, from: v.from, spoken: v.say.replace(/^\(\s*(.*?)\s*\)([.!?]?)$/, '$1$2') };
    else { out[k] = { say: v.say, from: v.from }; ask.push(k); }
  }
  // Chunks of 40, every chunk at once.
  const chunks = []; for (let i = 0; i < ask.length; i += 40) chunks.push(ask.slice(i, i + 40));
  if (chunks.length) console.log(`${ask.length} lines the code fills in: asking ${CHAT} how to say them (${chunks.length} requests at once)`);
  await Promise.all(chunks.map(async (c) => {
    const masked = c.map((k, i) => `${i + 1}. ${out[k].from === 'walk#' ? out[k].say.replace(/\d[\d,]*(\.\d+)?/g, '#') : out[k].say}`).join('\n');
    const txt = await chat(REWRITE + '\n\n' + masked), j = JSON.parse(txt.slice(txt.indexOf('{'), txt.lastIndexOf('}') + 1));
    c.forEach((k, i) => { const s = String(j[i + 1] ?? j[String(i + 1)] ?? '').trim(); out[k].spoken = /[*#]|\d/.test(s) ? '' : s; });
  }));
  fs.writeFileSync(READ, JSON.stringify(Object.fromEntries(Object.entries(out).sort()), null, 1) + '\n');
  // The game's bank.
  const exact = [], silent = [], patterns = [];
  for (const [k, v] of Object.entries(out)) {
    const h = R.hashOf(k);
    if (!v.spoken) silent.push(h);
    if (k.includes('*')) patterns.push([R.patternRe(k).source, h, k.replace(/\*/g, '').length]); else if (v.spoken) exact.push(h);
  }
  patterns.sort((a, b) => b[2] - a[2]);
  fs.writeFileSync(BANK, `// Made by tools/art/voice.cjs --read from tools/art/read-lines.json: never edit by hand.\nimport type { Bank } from './readkey';\nexport const READ_BANK: Bank = ${JSON.stringify({ exact: exact.sort(), silent: silent.sort(), patterns: patterns.map(([s, h]) => [s, h]) })};\n`);
  console.log(`read: ${Object.keys(out).length} sentences, ${exact.length} exact, ${patterns.length} patterns, ${silent.length} silent on purpose`);
  return Object.entries(out).filter(([, v]) => v.spoken).map(([k, v]) => ({ name: 'read_' + R.hashOf(k), text: v.spoken }));
}

/** Speech to text on a made file (RFab transcription): how many of the words asked for were heard. */
async function hear(l) {
  const key = (process.env.RFAB_API_KEY || '').trim(), mp3 = path.join(RAW, l.name + '.mp3');
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(API + '/api/audio/transcribe', { method: 'POST', headers: { 'X-API-Key': key, 'Content-Type': 'application/json' }, body: JSON.stringify({ audioBase64: fs.readFileSync(mp3).toString('base64'), language: 'en' }) });
      const j = await r.json(); if (r.ok) { spent.stt += j.tokensBilled ?? 0; const w = (s) => (s.toLowerCase().match(/[a-z']+/g) ?? []).map((x) => x.replace(/'/g, '')); const want = w(l.text), got = new Set(w(j.text ?? '')); const heardN = w(j.text ?? '').length; /* the voice sometimes talks on about something else when given a few odd words: that is a miss */ return { text: j.text ?? '', runaway: heardN > want.length * 2 + 6, score: heardN > want.length * 2 + 6 ? 0 : want.length ? want.filter((x) => got.has(x)).length / want.length : 1 }; }
      console.log(`${l.name}: transcribe HTTP ${r.status}`);
    } catch (e) { console.log(`${l.name}: transcribe ${e.message}`); }
    await sleep(3000 * (i + 1));
  }
  return { text: '', score: -1 };
}

/** Files in public/voice/read_* that no sentence uses any more: removed, so the folder holds only what the game can play. */
function prune(lines) { const keep = new Set(lines.map((l) => l.name + '.webm')); let n = 0; for (const f of fs.readdirSync(OUT)) if (/^read_/.test(f) && !keep.has(f)) { fs.unlinkSync(path.join(OUT, f)); n++; } if (n) console.log(`removed ${n} read files no sentence uses`); }

module.exports = { LINES, VOICE, DIRECTION };
if (require.main === module) (async () => {
  const args = process.argv.slice(2);
  if (args.includes('--walk')) { const w = spawnSync(process.execPath, [path.join(G, 'tools', 'readwalk.cjs')], { stdio: 'inherit', cwd: G }); if (w.status) { console.log('the walk failed'); process.exit(1); } }
  if (args.includes('--check')) { const bad = check(); const r = spawnSync(process.execPath, [path.join(G, 'tools', 'test-one.cjs'), 'readvoice'], { stdio: 'inherit', cwd: G }); process.exit(bad || r.status ? 1 : 0); }
  fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(RAW, { recursive: true });
  // --encode: only turn the kept mp3s into the game's files again (after a change to encode()); nothing is paid for.
  if (args.includes('--encode')) { const ls = all().filter((l) => fs.existsSync(path.join(RAW, l.name + '.mp3'))); for (const l of ls) encode(path.join(RAW, l.name + '.mp3'), path.join(OUT, l.name + '.webm')); console.log(`encoded ${ls.length}`); return; }
  const made = fs.existsSync(MADE) ? JSON.parse(fs.readFileSync(MADE, 'utf8')) : {};
  // The words on screen come with every run (they are the lines most often added to): collected, spoken forms asked for, bank written.
  const reads = await readLines(); prune(reads);
  for (const k of Object.keys(made)) if (/^read_/.test(k) && !reads.some((l) => l.name === k)) delete made[k];
  const every = [...all(), ...reads], named = args.filter((a) => !a.startsWith('--'));
  const todo = every.filter((l) => named.length ? named.includes(l.name) : made[l.name] !== hash(l.text) || !fs.existsSync(path.join(OUT, l.name + '.webm')));
  console.log(`${todo.length} of ${every.length} lines to make, all at once`);
  const t0 = Date.now(); let ok = 0, bad = [], deaf = [];
  // Every line needs no other's result, so every request goes out together (no pool, no waves). Each made line is then heard by
  // speech to text; one with under 80% of its words heard is made once more, and kept only if it is heard better.
  await Promise.all(todo.map(async (l) => {
    try {
      const mp3 = path.join(RAW, l.name + '.mp3');
      fs.writeFileSync(mp3, await speak(l)); spent.tts += l.text.length;
      let h = await hear(l);
      // Up to two more takes while under 80% is heard; the best is kept. A take where the voice talked on about something else is never kept.
      for (let take = 2; take <= 3 && h.score >= 0 && h.score < 0.8; take++) { const two = mp3.replace(/\.mp3$/, '.take.mp3'); fs.writeFileSync(two, await speak(l)); spent.tts += l.text.length; const h2 = await hear(l, two); if (h2.score > h.score || h.runaway && !h2.runaway) { h = h2; fs.renameSync(two, mp3); } else fs.unlinkSync(two); }
      if (h.runaway) throw new Error(l.name + ': the voice said something else in every take: "' + l.text + '"');
      if (h.score >= 0 && h.score < 0.8) deaf.push(`${l.name} (${Math.round(h.score * 100)}%): asked "${l.text}" heard "${h.text}"`);
      encode(mp3, path.join(OUT, l.name + '.webm'));
      made[l.name] = hash(l.text); ok++;
    } catch (e) { bad.push(l.name); console.log('FAILED ' + e.message); }
  }));
  fs.writeFileSync(MADE, JSON.stringify(Object.fromEntries(Object.entries(made).sort()), null, 1) + '\n');
  console.log(`made ${ok}, failed ${bad.length}${bad.length ? ': ' + bad.join(' ') : ''}, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  console.log(`spent: ${spent.tts} characters spoken, ${spent.chat} tokens on spoken forms, ${spent.stt} tokens on hearing`);
  if (deaf.length) console.log(`${deaf.length} heard badly (kept the better take):\n  ` + deaf.join('\n  '));
  if (bad.length) process.exit(1);
})();
