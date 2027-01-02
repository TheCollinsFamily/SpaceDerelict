/** Plays the same bot many times at once, one thread a run, so that an average takes as long as its slowest run and no longer. */
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { pooled } from './threads';
import { Difficulty } from '../src/sim';
import { play, Run } from './bots';

interface Job { diff: Difficulty; max: number; evolve: boolean }
if (!isMainThread && workerData?.many) { const j = workerData.many as Job; parentPort!.postMessage(play('radio', j.diff, 1, j.max, undefined, j.evolve)); }
export const helper = !isMainThread;
export const many = (n: number, diff: Difficulty, max = 110, evolve = true): Promise<Run[]> => pooled(n, () => new Promise<Run>((ok, no) => { const w = new Worker(__filename, { workerData: { many: { diff, max, evolve } } }); w.once('message', ok); w.once('error', no); }));
