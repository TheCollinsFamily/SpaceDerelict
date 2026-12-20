# What Spore's cell stage does, and whether this does it

Sources. **S** = seen in Spore's own cell-stage screenshots on its Steam page, opened 2026-12-19:
`0000006443`, `0000006448`, `0000006449` at `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/17390/<id>.1920x1080.jpg`
(not kept in the repo: they are EA's). **W** = Wikipedia's Spore article. **M** = from memory; SporeWiki and StrategyWiki refused to open.
Only three pictures of the cell stage exist there and none shows its editor, so the editor rows are unchecked against a picture.

| Convention | Source | Here | Evidence |
|---|---|---|---|
| The creature fills about a fifth of the screen's width | S | CLOSE: about a tenth | first build was smaller; camera moved in 30% |
| Your own kind swim beside you, identical to you | S | YES | `notes/screens/14-emu.jpg` |
| Larger animals hang out of focus in the water behind and ahead | S | BEHIND; plants and rocks out of focus in front | blurred giants of the next stretch |
| Plants and floating green food bits | S | YES | `notes/screens/11-mud.jpg` |
| Toxic trail behind a fleeing cell | S | YES | dash with stinging cells |
| Parts found inside drifting debris | S, W | YES | carcass and moults |
| A progress bar along the bottom | S | YES | eleven stretches with the current one above |
| Choose plants or meat at the start | W | YES, and both | `notes/screens/02-start.jpg` |
| Eating gives DNA, spent in the editor | W | YES | `notes/screens/07-editor-built.jpg` |
| Calling a mate opens the editor | W | YES | `tools/play.cjs` does it by hand |
| Choices carry into an ending | W | YES | `notes/screens/40-end.jpg` |
| Steering by mouse | M | YES | walk |
| Part placement matters; full refund | M | YES | test "where a part sits, how big it is" |
| View zooms out as you grow; old giants become food | M | YES | `notes/screens/21-growing.jpg` |
| Death is cheap, you hatch again | M | YES, with a cost set by difficulty | |
| Seen from directly above | S | NO, on purpose | side view keeps the sea floor, the surface and the existing art |

## Roguelites (round 5)

| Convention | Kind | Ours | Where |
|---|---|---|---|
| Pick one of three, told in a line each, with the synergy named | M | YES, with a price on every one | `notes/screens/53-draft-pair.jpg` |
| Choose the road by its risk and its prize | M | YES | `notes/screens/54-ways.jpg` |
| Death ends the run, and the next starts in one click | M | YES, after the last egg | `notes/screens/62-extinct.jpg` |
| A lost run still gives something | M | YES: new mutations to find, and the line itself as an enemy | `notes/screens/58-lost-line.jpg` |
| Rising difficulty steps, opened by winning | M | YES, ten | start screen |
| Permanent power bought between runs | M | NO, on purpose: it makes early runs a chore | |
| A collection to complete, showing how | M | YES | `notes/screens/63-collection.jpg` |
