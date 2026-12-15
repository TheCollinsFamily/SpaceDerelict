/**
 * WHAT A NEW CAMPAIGN KEEPS OF THE TALK (a playtester, Dec 14 2026, after his first full campaign: it was "rather
 * depressing to have all of my conversations erased with no warning upon game completion").
 *
 * The ground, the standing, the lineages and the genes start again. The player can keep the people: the letters, and
 * YOKE's memory of him. Her mind on rfab.ai is kept per campaign id (src/meta/shipAi.ts campaignIdFor), so a campaign
 * that keeps her goes on with the id of the one before it (`CampaignState.mind`). Pure; the question is src/ui/newCampaign.ts.
 */
import { CORRESPONDENTS } from '../../content/letters';
import type { CampaignState } from './campaign';
import type { LettersState } from './letters';
import { isFirstMission, LETTER_BEATS } from './onboarding';
import { campaignIdFor } from './shipAi';

/** The id of YOKE's mind (and of the letters kept beside it) for this campaign: its own, or the one it was kept from. */
export const mindIdOf = (s: Pick<CampaignState, 'seed' | 'mind'>): string => s.mind ?? campaignIdFor(s.seed);

/** He has been aboard, so there is talk to keep: the question offers it. */
export const hasTalk = (s: CampaignState | null): boolean => !!s && !isFirstMission(s);

/**
 * Letters written under another count of deployments, read under this one: none is dated later than now, so a letter of
 * his that waits is answered after the next deployment and not after as many as the last campaign had.
 */
export function redated(letters: LettersState, deployments: number): LettersState {
  const threads: LettersState['threads'] = {};
  let changed = false;
  for (const [id, t] of Object.entries(letters.threads) as Array<[keyof LettersState['threads'], LettersState['threads'][keyof LettersState['threads']]]>) {
    if (!t) continue;
    if (!t.turns.some((x) => x.at > deployments)) { threads[id] = t; continue; }
    changed = true;
    threads[id] = { ...t, turns: t.turns.map((x) => (x.at > deployments ? { ...x, at: deployments } : x)) };
  }
  return changed ? { threads } : letters;
}

/** The greetings that open a thread or speak of one: said once, whatever campaign he is in, while the thread is kept. */
function threadLines(letters: LettersState): Set<string> {
  const open = CORRESPONDENTS.filter((c) => letters.threads[c.id]);
  return new Set([...open.flatMap((c) => [c.unlock, ...(c.unlockAlso ?? [])]), ...LETTER_BEATS.map((b) => b.id)]);
}

/** A new campaign that keeps the letters and YOKE's memory of the one before it. */
export function keepTalk(prev: CampaignState, next: CampaignState): CampaignState {
  const s: CampaignState = { ...next, mind: mindIdOf(prev) };
  if (!prev.letters) return s;
  const lines = threadLines(prev.letters);
  const said = (prev.said ?? []).filter((id) => lines.has(id));
  const greetings = (prev.greetingsSaid ?? []).filter((id) => lines.has(id));
  return {
    ...s,
    letters: redated(structuredClone(prev.letters), s.deployments),
    ...(said.length ? { said: [...new Set([...(s.said ?? []), ...said])] } : {}),
    ...(greetings.length ? { greetingsSaid: [...new Set([...(s.greetingsSaid ?? []), ...greetings])] } : {}),
  };
}
