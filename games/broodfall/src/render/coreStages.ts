/**
 * THE CORE'S STAGES, LOADED ONE STAGE AHEAD (Dec 6 2026; Bruno: "make the loading of the game itself more efficient to
 * save up on RAM and allow it to be played on low-power PCs", and no loss of picture quality).
 *
 * The core has four stages (src/render/coreStage.ts). Each has an idle clip, and each stage after the first has the
 * clip of the core growing into it. The page loaded all seven clips at its start: 961 MB of decoded pictures, on the
 * main menu and in the ship too. A deployment shows one stage at a time, and most runs never reach stage 4, whose
 * growth clip alone is 279 MB.
 *
 * So the board holds the stage it shows and the next one: the idle of stage k, and the growth clip and the idle of
 * stage k + 1, loaded while stage k is on the screen. When the core is at stage k + 1, the art of stage k is freed. If
 * the next stage is not in when the core is due to grow, the core waits at its stage until it is: it never shows a
 * stage without its own pictures.
 */
import type { CoreEvoArt } from './art';

type Part = 'idle' | 'grow';

export class CoreStages<T> {
  /** By stage index (stage 1 is 0). `undefined`: not asked for or freed. `null`: its file failed. */
  private readonly idle: Array<T | null | undefined> = [];
  private readonly grow: Array<T | null | undefined> = [];
  private readonly going = new Map<string, Promise<void>>();

  /**
   * `load`: the clip of a stage (an idle or a growth), null when a file of it failed. `free`: lets go of a clip that
   * was in, and of its files.
   */
  constructor(
    readonly art: CoreEvoArt,
    private readonly load: (index: number, part: Part) => Promise<T | null>,
    private readonly free: (index: number, part: Part, clip: T) => void = () => {},
  ) {}

  get count(): number { return this.art.stages.length; }

  /** The idle clip of stage `stage` (1-based), when it is in. */
  idleOf(stage: number): T | undefined { return this.idle[stage - 1] ?? undefined; }

  /** The clip of the core growing into stage `stage` (1-based), when it is in. */
  growInto(stage: number): T | undefined { return this.grow[stage - 1] ?? undefined; }

  /** Whether the core can show stage `stage`: its idle is in, and the clip into it is in if it has one. */
  ready(stage: number, withGrowth: boolean): boolean {
    const s = this.art.stages[stage - 1];
    if (!s || !this.idleOf(stage)) return false;
    return !withGrowth || !s.grow || !!this.growInto(stage);
  }

  /** Whether a file of stage `stage` failed: the core cannot go to it. */
  failed(stage: number): boolean { return this.idle[stage - 1] === null || this.grow[stage - 1] === null; }

  /**
   * Starts loading stage `stage`: its idle, and the clip into it when `withGrowth`. Ends when they are in or failed.
   * What is asked for is held until the next `hold`.
   */
  want(stage: number, withGrowth = true): Promise<void> {
    const s = this.art.stages[stage - 1];
    if (!s) return Promise.resolve();
    const parts: Part[] = withGrowth && s.grow ? ['idle', 'grow'] : ['idle'];
    for (const p of parts) this.keep?.[p].add(stage - 1);
    return Promise.all(parts.map((p) => this.part(stage - 1, p))).then(() => undefined);
  }

  private part(i: number, part: Part): Promise<void> {
    const list = part === 'idle' ? this.idle : this.grow;
    if (list[i] !== undefined) return Promise.resolve();
    const key = `${part}${i}`;
    const going = this.going.get(key);
    if (going) return going;
    const job = this.load(i, part).then((clip) => clip, () => null).then((clip) => {
      this.going.delete(key);
      // Freed while it loaded (the core moved on): let it go at once.
      if (!this.wanted(i, part)) { if (clip) this.free(i, part, clip); return; }
      list[i] = clip;
    });
    this.going.set(key, job);
    return job;
  }

  private keep: { idle: Set<number>; grow: Set<number> } | null = null;
  private wanted(i: number, part: Part): boolean { return !this.keep || this.keep[part].has(i); }

  /**
   * The core shows stage `shown` (1-based): keep its idle, and the idle and the growth clip of the next stage (and
   * start loading them). Every other clip is freed.
   */
  hold(shown: number): void {
    const next = shown + 1 <= this.count ? [shown] : [];
    this.keep = { idle: new Set([shown - 1, ...next]), grow: new Set(next) };
    for (const [list, part] of [[this.idle, 'idle'], [this.grow, 'grow']] as const) {
      list.forEach((clip, i) => {
        if (this.keep![part].has(i) || clip === undefined) return;
        if (clip) this.free(i, part, clip);
        list[i] = undefined;
      });
    }
    void this.want(shown, false);
    if (next.length) void this.want(shown + 1);
  }

  /** What is in now, for the beats and the tests: the stages (1-based) whose idle and growth clips are held. */
  held(): { idle: number[]; grow: number[] } {
    const of = (list: Array<T | null | undefined>) => list.flatMap((c, i) => (c ? [i + 1] : []));
    return { idle: of(this.idle), grow: of(this.grow) };
  }
}
