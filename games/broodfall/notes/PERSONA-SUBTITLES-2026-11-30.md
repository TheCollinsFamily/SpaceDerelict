# Subtitles: three persona passes (Nov 30 2026)

What changed: a question at the first start (SUBTITLES? ON / OFF), subtitles on the newsreels and the opening film,
and long cut scene lines shown in timed parts. Checklist: `references/CONVENTIONS.md` items 34 to 40.

How I played it: the dev server (`npm run dev`) in the browser pane of the app, by hand, as a new player with nothing
stored. Then `BROODFALL_BROWSER=chrome node tools/shot-onboarding.mjs D` did the same walk with screenshots.

## Newcomer

- The first screen is the question. It has two buttons and one sentence. I knew what to do in less than 5 seconds.
- The pointer over ON showed a white line at the bottom of the screen. That told me where the words go and how big
  they are. PASS.
- I clicked ON. The film started at once, with sound, and the narrator's first line was in type. No second card. PASS.
- Finding: the card does not say that the film has speech in English only. Not changed: the game has one language.

## Genre veteran (against the checklist)

- 34 YES, 35 YES: see the screenshots.
- 36 YES: the opening film showed all five of its lines at the right moments (0.45 s, 6.35 s, 23.2 s, 41.55 s,
  44.55 s). The newsreel "reel-sector9" showed the announcer's line with his voice and took it off at the next shot.
  The cut scene "rk-briefing" showed each line with the speaker's name.
- 37 YES, 38 YES: in "rk-briefing" the Roach King's line about the endless wave of troops showed in two parts.
  The second part ("that appears to grow ...") came on at 21.19 s. The speaker says "that" at 21.30 s.
- 39 YES. 40 NO: a scream and the siren in the opening film have no caption.
- Finding, fixed: in a window 1024 px wide the end of a long line went under the SKIP button. The words now keep
  150 px clear on each side.
- Finding, fixed: the first split rule ended a part on "you" ("... pretty obvious you / are not here ..."). A part
  now does not end on an article, a preposition, a pronoun or a helper verb.

## Breaker

- Esc on the question: subtitles stay off, the film starts, the question does not come back. PASS.
- Page closed in the middle of the film and opened again: the film plays again, the question does not. PASS.
- A film skipped while a subtitle is up: the subtitle leaves with the film. PASS.
- A cut scene baked again without `tools/media/subtitles.ts`: the game does not use the old word times (the words
  or the start no longer agree), the parts go by their share of the letters, and `tests/subtitles.test.ts` fails
  until the tool runs. PASS (by test, not by play).

## Closed captions (the second pass of the same day)

Bruno asked for the sound captions under an option of their own, "closed captioning".

- Newcomer: the card now has three answers. The pointer over WITH SOUNDS shows "[A siren wails]" over the sample
  line, so the difference from ON is clear without a click. PASS.
- Genre veteran: checklist items 40 and 41. The opening film names its music over the narrator's first line. PASS.
  Item 40 is PARTLY: a sound inside a shot with speech has no caption.
- Breaker: closed captions on and subtitles off in Settings: the words still show (closed captions carry the words).
  PASS (by test).
- Not verified: no caption was checked by ear. Each caption says what the sound was asked to be when the film was
  made. A person must listen one time with closed captions on.

## Not verified

- The desktop start (`Play Broodfall.bat`, the Electron window): not run in this pass.
- I started a newsreel and a cut scene with the hooks of the page (`__bfMedia.start`, `__bfRoach.scene`). I did
  not reach them through a played campaign.
- Headless Chrome on Linux draws without a graphics card. There the page's main thread stops for 1 to 2 seconds at a
  time while the board loads behind the film, and a subtitle then changes that much late. In the app's browser pane
  (with a graphics card) a part changed 0.01 s from its time. A far seek in the film sometimes does not finish
  there: the check then prints NOT CHECKED for the two lines that need it. In the last run both passed.
