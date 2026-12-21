# Three passes, round 3, 2026-12-19

Played by bots (`tests/`), by scripts with a real mouse and a faked controller (`tools/play.cjs`, `tools/walk.cjs`), and judged from screenshots by an agent. No person has played this round.

## Newcomer
- PASS: cold start to a rebuilt body in 20 to 24 s through both launch paths.
- FIXED: a giant's hint was printed over the player. It sits under the giant's health bar now.
- WATCH: grazers find their first part after 30 to 130 s, now and then later; hunters after a few seconds.

## Genre veteran
- FIXED: every run ended with every part. Now 16 to 22 kinds have passed through, 12 remembered.
- FIXED: both seas on offer could have the same giant.
- WATCH: charging straight in still beats the fading and the sucking giants about as often as patience does. It never beats the big chargers or the diggers.

## Breaker
- FIXED: up close, giants used the small hunters' lunge and never their own moves.
- FIXED: for part of the day the player could not be hurt (a comment swallowed the line). A test covers it now.
- FIXED: the slowest plant eater took over an hour and died 33 times in one run. Now 36 to 54 min and 0 to 9 deaths.
- Esc at the choice of sea pauses and comes back to the choice. Save from round 1: opens.
