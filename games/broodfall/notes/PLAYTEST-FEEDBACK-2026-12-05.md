# Playtest feedback, Dec 5 2026 (one tester, first day of play)

The tester played the zip from Dec 2, 13:51. We checked each item against the code before we changed anything.
Bruno chose the items to change. The screens of the changes are in `notes/screens/2026-12-05/`.

| # | Report | Verdict | What was done |
|---|---|---|---|
| 1 | One click skips the intro, but the button says Esc | Real: a click, Esc, Enter or Space skips each film | No change (Bruno) |
| 2 | Settings is busy, most games use tabs | Real: 4 columns and a 4-column key list | Five tabs, one page at a time. The keys are in 2 columns. |
| 3 | The organ stage shows too much at first | Real: every organ shows, locked ones too | The stage shows only the organs he can grow now. One button shows every organ. The game keeps the choice. |
| 4 | The mouth of Barnabas does not match his voice | Real: a 3.4 s silent loop over a 32 s voice | No change (Bruno) |
| 5 | First-contact films buffer and stop before the end | Real: the 20 s spare time started when the film opened | A film closes early only when it stops moving for 20 s. YOKE's scene clips use the same guard (4 s). |
| 6 | Atlas says "that was two questions" after one | Real | Her letter asks two questions now. A test keeps it true. |
| 7 | The same letter twice in a row | Real: with no live mind, the last written letter came again | A written letter never comes twice. Atlas has 3 more letters. When none is left, the room says that her next reply needs the live mind. |
| 8 | The Impaler moves off its spot when turned | Real: a turn took new ground from the north-west corner first | A shaped limb turns about its middle. Four turns bring it back to its own cells (`tests/turnInPlace.test.ts`). |
| 9 | The swamp looks wrong in a narrow street | Real: the game drew it on its own cell, as wide as its slow area | The game draws a swamp on the middle of its street, and no wider than the street. |
| 10 | The loss film strobes | Fixed on Dec 2 (`f3785aae`), after the zip build | The new zip has the fix. |

## Not changed, for later

- The pad outro clips also end at a fixed time after they start. The game loads them fully into memory first, so a
  network stall cannot cut them. They keep their caps.
- `tests/letters.test.ts` tests a reply with no written letter left. No real deployment tested that path.
