/** The new systems have to turn up in an ordinary run, not only when a test sets them up. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PlanKey } from '../src/data';
import { Bot, newGenome, Sim } from '../src/sim';

test('an ordinary run meets giants, is answered, builds kits and chooses seas', () => {
  const tot = { met: 0, slain: 0, up: 0, kits: 0, forks: 0 }; const plans: PlanKey[] = ['radio', 'trilo', 'chord'];
  for (const p of plans) {
    const s = new Sim(newGenome(p), 'normal'), bot = new Bot(), r = { met: 0, slain: 0, up: 0, kits: new Set<string>(), forks: 0 }, seas = new Set<string>();
    s.populateFood(true); while (s.time < 6600 && !s.done) { if (bot.wants(s) && !s.mate) s.call();
      s.step(1 / 30, bot.input(s)); for (const e of s.evs) { if (e.k === 'giant') { r.met++; seas.add(s.T.key); } if (e.k === 'answer' && e.up) r.up++; if (e.k === 'kill' && e.mine && e.b.id === s.giant) r.slain++; if (e.k === 'mate') { s.hatch(bot.design(s)); s.me.st.kits.forEach((k) => r.kits.add(k)); } } s.evs = []; s.onward();
      if (s.fork) { r.forks++; s.go(s.fork[Math.floor(Math.random() * s.fork.length)]); }
    }
    console.log(p.padEnd(8), `${(s.time / 60).toFixed(0)} min, giants noticed it ${r.met} times in ${seas.size} seas, killed ${r.slain}, answers ${r.up}, kits ${[...r.kits].join(' ') || 'none'}, forks ${r.forks}`);
    tot.met += seas.size; tot.slain += r.slain; tot.up += r.up; tot.kits += r.kits.size; tot.forks += r.forks;
  }
  assert.ok(tot.met >= 9, 'giants hardly turn up'); assert.ok(tot.up >= 12, 'the sea hardly answers'); assert.ok(tot.kits >= 3, 'no kits'); assert.equal(tot.forks, 30);
});
