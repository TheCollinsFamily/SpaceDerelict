/**
 * The ship's AI (YOKE) — the WIRING for the meta plot (Collins, Sep 28 2026: "the
 * ship's AI starts a discussion they can choose to engage with or not, with a big
 * lore book it will use to play out scenarios; we will build that later but want
 * the wiring now").
 *
 * The campaign queues discussions on triggers; the ship's intercom shows them;
 * the player engages or says "not now". A provider turns (trigger, campaign
 * summary, lore book, history, the player's line) into YOKE's next lines.
 *
 * Two providers (Sep 28 2026, Collins: "this should use kimi 2 and the rfab backend"):
 * RfabShipAi asks rfab.ai's POST /api/broodfall/ship-ai (Kimi K2.6, billed to the
 * player's RFab account); ScriptedShipAi plays the lore book's seeds. FallbackShipAi
 * runs the first and drops to the second whenever rfab.ai cannot answer, so YOKE
 * never goes silent.
 */

export type AiTrigger = 'first-deployment' | 'faction-allied' | 'midpoint' | 'ending' | 'idle' | 'letter';

export interface AiContext {
  trigger: AiTrigger;
  /** A plain-language summary of the campaign so far (held territories, faction, standing…). */
  summary: string;
  /** The lore book (content/lore/ship-ai-lorebook.md). */
  lore: string;
  /**
   * Someone other than YOKE answers (the letters between missions, Oct 14 2026: content/letters.ts): rfab.ai is given
   * this name and who they are instead of YOKE, writes one letter, and reports the writer's regard for him (`lastRegard`).
   */
  persona?: { name: string; who: string };
}

export interface AiTurn {
  speaker: 'YOKE' | 'You';
  text: string;
}

export interface ShipAiProvider {
  /** YOKE's next lines, given the conversation so far and (optionally) what the player just said. */
  reply(ctx: AiContext, history: AiTurn[], playerLine?: string): Promise<string[]>;
}

/** The scripted stand-in: reads the lore book's "Scenario seeds" and plays one line per turn. */
export class ScriptedShipAi implements ShipAiProvider {
  async reply(ctx: AiContext, history: AiTurn[], playerLine?: string): Promise<string[]> {
    const seed = seedFor(ctx.lore, ctx.trigger);
    const said = history.filter((t) => t.speaker === 'YOKE').length;
    if (said === 0) return [seed ?? 'I have a question, when you have a moment.'];
    if (said === 1) return [playerLine ? 'I have logged that. Thank you for answering.' : 'You do not have to answer.'];
    return ['I will stop asking for now. The terminal stays open.'];
  }
}

/** The seed line for a trigger, from the lore book's section 4. */
export function seedFor(lore: string, trigger: AiTrigger): string | null {
  const m = lore.match(new RegExp(`^- ${trigger}: "([\\s\\S]*?)"$`, 'm'));
  return m ? m[1].replace(/\s*\n\s*/g, ' ') : null;
}

/** Queue a discussion unless it is already waiting (the campaign stores the queue). */
export function queueDiscussion(queue: AiTrigger[], trigger: AiTrigger, seen: AiTrigger[]): AiTrigger[] {
  if (trigger !== 'idle' && seen.includes(trigger)) return queue;
  if (queue.includes(trigger)) return queue;
  return [...queue, trigger];
}

/** Why the model could not answer, in the player's words (the console's). */
export class ShipAiError extends Error {
  constructor(readonly status: number, readonly code: string | undefined, message: string) { super(message); }
  /** A failure that will not fix itself this session (no key, no route): stop asking. */
  get sticky(): boolean { return this.status === 401 || this.status === 403 || this.status === 404; }
}

export function reasonFor(err: unknown): string {
  if (err instanceof ShipAiError) {
    if (err.status === 401 || err.status === 403) return 'no RFab API key linked';
    if (err.status === 402) return 'out of RFab tokens';
    if (err.code === PLAYER_LINK_OFF) return 'rfab.ai gave this game no player this session';
    if (err.code === 'NO_PERSONA') return 'rfab.ai does not write letters yet';
    if (err.status === 404) return 'rfab.ai does not have YOKE yet';
    if (err.status === 0) return 'rfab.ai is unreachable';
    return err.message || `rfab.ai answered ${err.status}`;
  }
  return 'rfab.ai is unreachable';
}

export interface RfabLink {
  /** API root: '/rfab-api' (the Vite proxy — it adds the launcher's RFAB_API_KEY) or https://api.rfab.ai. */
  base: string;
  /** The player's own RFab API key (Settings → API keys on rfab.ai); optional behind the proxy. */
  key?: string;
  /** Opaque per-campaign id: YOKE's spend is billed on broodfall_shipai_<id>. */
  campaignId: string;
  /**
   * The player's link (src/meta/yokePlayer.ts): his player token goes with the call, so Kimi
   * follows the same money rules as her mind (the house's $3, then his linked account).
   */
  player?: { headers(json?: boolean): Record<string, string>; ensure(): Promise<string | null>; legacy: boolean; noRoute?: boolean };
}

/** rfab.ai has the player route and gave this game no player this session: no paid rung is asked (src/meta/yokePlayer.ts). */
export const PLAYER_LINK_OFF = 'PLAYER_LINK_OFF';

/** YOKE on Kimi K2.6 through rfab.ai. Throws ShipAiError when rfab.ai cannot answer. */
export class RfabShipAi implements ShipAiProvider {
  /** RFab tokens the last reply cost. */
  lastCharge = 0;
  /** The model that wrote the last reply, as rfab.ai names it ("openrouter:moonshotai/kimi-k2.6"); '' from an older backend. */
  lastModel = '';
  /** With a persona: how the last letter changed the writer's regard for him (-2..2), or null when the model said nothing. */
  lastRegard: number | null = null;
  constructor(private link: RfabLink, private fetcher: typeof fetch = (...a) => fetch(...a)) {}

  async reply(ctx: AiContext, history: AiTurn[], playerLine?: string): Promise<string[]> {
    // The UI appends the player's line to the transcript before asking; send it once.
    const last = history[history.length - 1];
    const past = playerLine && last?.speaker === 'You' && last.text === playerLine ? history.slice(0, -1) : history;
    let headers: Record<string, string> = { 'Content-Type': 'application/json' };
    const player = this.link.player;
    if (player && !player.legacy && await player.ensure()) headers = { ...headers, ...player.headers(true) };
    else if (this.link.key) headers['X-API-Key'] = this.link.key;
    // rfab.ai refused or failed him a player (a daily cap, a 5xx): a call with no credential of his own
    // is not sent. On the dev server its proxy would add this PC's key and bill the owner's account.
    else if (player && player.legacy && !player.noRoute) throw new ShipAiError(404, PLAYER_LINK_OFF, 'rfab.ai gave this game no player this session');
    let res: Response;
    try {
      res = await this.fetcher(`${this.link.base.replace(/\/$/, '')}/api/broodfall/ship-ai`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ campaignId: this.link.campaignId, trigger: ctx.trigger, summary: ctx.summary, lore: ctx.lore, history: past, playerLine, ...(ctx.persona ? { persona: ctx.persona } : {}) }),
      });
    } catch {
      throw new ShipAiError(0, 'NETWORK', 'rfab.ai is unreachable');
    }
    let body: { lines?: unknown; tokensCharged?: number; model?: unknown; code?: string; error?: string; persona?: unknown; regard?: unknown } | null = null;
    try { body = await res.json(); } catch { /* not JSON: a proxy page or an HTML 404 */ }
    const raw = Array.isArray(body?.lines) ? (body!.lines as unknown[]).filter((l): l is string => typeof l === 'string' && !!l.trim()) : [];
    // The model sometimes writes its REGARD line first, not last (live letter, Dec 21 2026): rfab.ai then leaves it in the
    // letter. Take it out wherever it is, and read it when rfab.ai did not.
    let strayRegard: number | null = null;
    const lines = raw.filter((l) => { const m = /^\W*regard\s*[:=]\s*([+-]?\d+)\W*$/i.exec(l.trim()); if (m) strayRegard ??= Number(m[1]); return !m; });
    if (!res.ok || !lines.length) throw new ShipAiError(res.ok ? 502 : res.status, body?.code, body?.error ?? '');
    // A backend from before the letters answers as YOKE whatever is asked: those lines are not the letter wanted.
    if (ctx.persona && body?.persona !== ctx.persona.name) throw new ShipAiError(502, 'NO_PERSONA', 'rfab.ai does not write letters yet');
    this.lastCharge = Number(body?.tokensCharged) || 0;
    this.lastModel = typeof body?.model === 'string' ? body.model : '';
    const regard = typeof body?.regard === 'number' ? body.regard : strayRegard;
    this.lastRegard = ctx.persona && regard !== null ? Math.max(-2, Math.min(2, regard)) : null;
    return lines;
  }
}

export interface ShipAiStatus { live: boolean; note: string }

/**
 * The name of the model that answered, for the player: its label from the account's model list when it is there
 * ("Kimi K2.6"), else the last part of its id ("kimi-k2.6"), else "her live mind" (an older backend sends no model).
 * The letters said "Kimi K2.6" whatever model he chose (a playtester, Dec 8 2026).
 */
export function modelName(id: string, rows?: ReadonlyArray<{ id: string; label: string }>): string {
  if (!id) return 'her live mind';
  return rows?.find((r) => r.id === id)?.label ?? id.split(/[:/]/).pop()!;
}

/** Ask the primary; when it cannot answer, answer from the fallback and say why. */
export class FallbackShipAi implements ShipAiProvider {
  status: ShipAiStatus = { live: false, note: 'not asked yet' };
  private off = false;
  constructor(private primary: RfabShipAi | null, private fallback: ShipAiProvider = new ScriptedShipAi()) {
    if (!primary) this.status = { live: false, note: 'scripted (set in Settings)' };
  }

  async reply(ctx: AiContext, history: AiTurn[], playerLine?: string): Promise<string[]> {
    if (this.primary && !this.off) {
      try {
        const lines = await this.primary.reply(ctx, history, playerLine);
        this.status = { live: true, note: `${modelName(this.primary.lastModel)} via rfab.ai, ${this.primary.lastCharge} tokens` };
        return lines;
      } catch (err) {
        if (err instanceof ShipAiError && err.sticky) this.off = true;
        this.status = { live: false, note: `scripted: ${reasonFor(err)}` };
      }
    }
    return this.fallback.reply(ctx, history, playerLine);
  }
}

/** A campaign's billing id, from its seed (stable for the life of the save). */
export function campaignIdFor(seed: number): string {
  return `c${Math.abs(Math.trunc(seed)).toString(36)}`;
}
