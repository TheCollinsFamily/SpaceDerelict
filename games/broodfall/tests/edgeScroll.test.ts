/**
 * Edge scroll is on by default since Dec 2 2026 (a playtester could hardly move the board in a siege). A save of
 * version 1 holds `edgeScroll: false` as the old default, not as a choice, so it goes on once. From version 2 on, the
 * player's own choice stays.
 */
import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, settingsFrom } from '../src/meta/settings';

describe('edge scroll', () => {
  it('is on for a new player', () => {
    expect(DEFAULT_SETTINGS.edgeScroll).toBe(true);
    expect(settingsFrom(null).edgeScroll).toBe(true);
  });

  it('goes on once for a save of version 1, whatever it held', () => {
    expect(settingsFrom({ v: 1, edgeScroll: false }).edgeScroll).toBe(true);
    expect(settingsFrom({ v: 1, edgeScroll: true }).edgeScroll).toBe(true);
    expect(settingsFrom({ v: 1, edgeScroll: false }).v).toBe(2);
  });

  it('keeps the choice of a save of version 2', () => {
    expect(settingsFrom({ v: 2, edgeScroll: false }).edgeScroll).toBe(false);
    expect(settingsFrom({ v: 2, edgeScroll: true }).edgeScroll).toBe(true);
    // Turned off, saved, loaded again: still off.
    expect(settingsFrom(settingsFrom({ v: 2, edgeScroll: false })).edgeScroll).toBe(false);
  });
});
