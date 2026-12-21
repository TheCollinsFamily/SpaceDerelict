# Steam page for this game, ready to fill in

Collins by phone, 2026-12-19: yes to the $100 fee; wants more names, leaning to "Cambrian ... evolution ..."; will come back with one. Eight on
the cover: `C:\Users\Merry\dev\space-derelict\games\arms-race\notes\Names.html`. The Steam login was not covered on the call.

Name: **Evolution: Cambrian Explosion**, chosen by Collins on 2026-12-20. The Steam store search gave no result for `cambrian explosion` or `evolution cambrian` that day.
The art in `promo/covers/` carries the painted logo. Remake it with `python tools/art/capsules.py`.

How the page is filled, reviewed and published, with every trap met so far: `C:\Users\Merry\dev\space-derelict\games\broodfall\promo\STEAM-PAGE.md`.

## Where it stands (2026-12-20)

- Partner account: The Pragmatist Foundation (PartnerID 304682, Steam login `pragmatistfoundation`), the one that owns Broodfall (5509240).
- Its one app credit went to Broodfall, so a new app needs another $100 Steam Direct fee, unless a credit has been bought since. Not checked: the
  browser was signed in as `merrymilkman`, whose own partner sign-up shows "Identity Could Not Be Verified" and cannot create apps.
- Dec 20 2026: Collins asked for the page to be made wishlistable, on the account that published Broodfall. Chrome was still signed in as
  `merrymilkman` (Steamworks has no account switcher), so he has to sign in as `pragmatistfoundation`. Numbers in the text below counted from the
  code that day: 204 species, 25 seas, 43 parts, 60 mutations, 27 starting animals (9 open, 18 to unlock).
- Dec 20 2026 (later): Chrome's Steamworks is now signed in as `pragmatistfoundation`. https://partner.steamgames.com/apps/ says
  "You have no app credits" (Broodfall is the only app), so the $100 fee is owed. "Pay Steam Direct Fee" sends you to the Steam STORE
  checkout, which is a separate sign-in (store.steampowered.com/login; Chrome offers `merrymilkman` there): Collins signs the store in as
  `pragmatistfoundation` and enters the card (Steam Wallet funds cannot pay it). After that the agent creates the app and fills the page.
- Dec 21 2026: Collins paid the fee (the credit showed on /apps/ about two minutes later). **App created: Evolution: Cambrian Explosion,
  App ID 5933860, store item 1545106** (packages 2038136 Developer Comp, 2038137 Beta Testing, 2038138 main), on The Pragmatist Foundation.
  Store page editor: https://partner.steamgames.com/admin/game/edit/1545106 . Landing: https://partner.steamgames.com/apps/landing/5933860 .
  Future wishlist page: https://store.steampowered.com/app/5933860

## Basic info

- Developer / publisher: The Pragmatist Foundation. Type: Game. Not free. Release date: "Coming soon".
- Windows. English: interface only (no voices, no subtitles). Single-player. Mouse and keyboard, or controller (tried with a simulated pad only: try a real one before ticking the box).
- Genres: Action (primary), Indie, Simulation.
- Tags, most important first: Evolution, Action, Character Customization, Underwater,
  Prehistoric, Nature, Science, Education, Exploration, 2D, Singleplayer, Casual, Simulation, Survival, Life Sim, Colorful, Atmospheric, Indie, Gore.
- Minimum (estimates): Windows 10 64-bit, dual-core 2.5 GHz, 4 GB, any GPU from the last ten years, DirectX 11, 1 GB disk.

## Short description (limit 300 characters)

> 545 million years ago, something grew teeth. Start as a real Cambrian animal five millimetres long. Eat, steal body parts from what you kill, rebuild yourself and outgrow everything that hunted you, across 100 million years of real prehistoric seas.

## About this game

Every claim here is in the game today. Nothing planned is mentioned.

```
Before dinosaurs, before fish with bones, before anything had walked on land, animals invented eyes, jaws, armor and the chase. You are one of them.

[h2]EAT, KILL, STEAL[/h2]
Begin as one of nine real animals, 5 millimetres long: a carnivore, a herbivore or an omnivore. Eighteen more open as you eat them. Swim with the mouse, dash to strike or escape. Kill something with spines and spines are yours to grow.

[h2]BUILD YOUR BODY[/h2]
[list]
[*][b]43 body parts in four sizes, most of them in three forms.[/b] Mandibles, grasping arms, crushing cones, compound eyes, fins, legs, gills, slime, tentacles, ink, stinging cells.
[*][b]Sockets.[/b] Crowd the body with small parts or spend the room on one enormous spine.
[*][b]Shape.[/b] Stretch it, fatten it, thin it, recolor it. Where a part sits changes what it does.
[*][b]Real physics.[/b] At a few millimetres water is like syrup: beating hairs work and fins do not. Grow, and that turns around.
[/list]

[h2]THE SEA EVOLVES BACK[/h2]
Bite soft things and the next generation grows shells. Outrun everything and the hunters learn to aim. Every time you rebuild yourself, so does everyone else.

[h2]OUTGROW YOUR HUNTERS[/h2]
Hunters draw back, lunge, then tire. Time it, or come back bigger. Animals see ahead and poorly behind, so come up slowly from the back, pounce, and the first bite counts double. Each time you outgrow a sea the view pulls back, and the giant that was a shadow in the distance becomes lunch.

[h2]GIANTS[/h2]
Every sea has one. Some charge, some drink the water you are swimming in, some come up through the sand, and some reach out and reel you in. Make one miss, and it is yours.

[h2]25 REAL SEAS[/h2]
Each time you outgrow one, choose between two or three real fossil sites.
From the soft-bodied gardens of the Ediacaran to Chengjiang, Sirius Passet, Emu Bay, the Burgess Shale and the last Cambrian sea, running out of oxygen; then the Ordovician, its six-metre hunters, and the ice that ended it. Mudslides, algae blooms and sinking carcasses included.

[h2]204 REAL SPECIES[/h2]
Every animal is known from fossils. Your first kill of each opens a card on what it was, where it was found and what nobody can agree on, and adds it to your species book. No quizzes.

[h2]LENGTH AND DIFFICULTY[/h2]
One lineage, from hatching to the ice, is a single sitting. Play it as Extinction, a roguelite with three eggs, sixty mutations that each give and take, and a ladder of ten steps; or as Endless, where death never ends it. Twenty-seven starting animals, and an ending that depends on what you ate and what you were.
```

Two liberties are labelled in the game itself: venom on anything but a jellyfish, and the electric organ.

## Images

All in `C:\Users\Merry\dev\space-derelict\games\arms-race\promo\covers\`, named by slot and size. Screenshots, 1920 x 1080, real frames:
`C:\Users\Merry\dev\space-derelict\games\arms-race\promo\screenshots\`. Remake them with `node tools/build.cjs && node tools/store-shots.cjs` (16 s; last made Dec 20 2026 from commit 56e632b2).
Upload order: 07-emu, 08-editor, 13-mutation, 06-last-sea, 04-burgess, 05-marble, 03-chengjiang, 10-fezouata, 01-choose, 09-species-card, 12-ice. All ages: 08, 04, 05, 01, 09 (no blood in them). Trailer: none (the intro film, `public/film/intro.webm`, could open one). Not required for Coming Soon.

## Content survey (proposed answers; Collins confirms)

- Violence: yes, some. Animals bite and eat each other; blood clouds in blue, violet and red (can be turned off in Settings). No people.
- Nudity, sexual content, drugs, language, gambling: no. Mating is two animals touching and a nest. Adult only: no.
- Generative AI: yes, pre-generated only: the pictures of animals, body parts, seas and the store art, and three short films with their sound; the code and text were written with AI help. Live-generated: no.
  Name no outside website in these answers: Valve failed Broodfall's page for a link.
