/** How many threads one counted run may use: at most half the computer (Jan 2 2027: a tune run took 48 threads on 32 cores while
 *  emulators, builds and 75 AI sessions shared the PC; it sat at 60-80% all night and the RFab Station's terminals all ended).
 *  TRIP_THREADS sets it by hand. */
import { cpus } from 'node:os';
export const share = (): number => Math.max(2, +(process.env.TRIP_THREADS ?? 0) || Math.floor(cpus().length / 2));
/** n jobs, at most share() running at once, results in order. */
export const pooled = async <T>(n: number, job: (i: number) => Promise<T>): Promise<T[]> => {
  const out: T[] = new Array(n); let next = 0;
  const lane = async (): Promise<void> => { while (next < n) { const i = next++; out[i] = await job(i); } };
  await Promise.all(Array.from({ length: Math.min(n, share()) }, lane));
  return out;
};
