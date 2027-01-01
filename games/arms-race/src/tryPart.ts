import { PART, PartKey } from './data';
import { addPart, clearFor, Genome, holds } from './sim';

const HOME: Partial<Record<PartKey, [number, -1 | 0 | 1]>> = { lure: [0.12, -1], shovel: [0.9, 1], web: [0.88, 1], tail: [0, 0], flagellum: [0, 0], eye: [0.85, -1], lens: [0.85, -1], spot: [0.85, -1], ram: [0.95, -1], club: [0, 0], lash: [0.6, -1], dart: [0.9, -1], quills: [0.45, -1], smash: [0.85, 1], popper: [0.85, 1], blade: [0.5, -1], spray: [0.1, -1], leech: [0.75, 1], boom: [0.8, -1], mine: [0.15, 1], guard: [0.5, -1], arc: [0.55, -1], muscle: [0.5, 1], adrenal: [0.6, 1], valve: [0.5, -1], nose: [0.95, -1], feeler: [0.95, -1], leg: [0.5, 1], bristle: [0.5, 1], gnath: [0.8, 1], flaps: [0.5, 1], siphon: [0.25, 1], gill: [0.65, 1], gut: [0.5, 1], heart: [0.6, 1], cilia: [0.4, 1], rasp: [0.95, 1], ribbon: [0.4, -1], stalk: [0.85, -1], lateral: [0.5, -1], glow: [0.8, -1], paddle: [0.3, 1], chamber: [0.4, -1], enroll: [0.45, -1], helmet: [0.85, -1], ink: [0.2, 1], pouch: [0.45, 1] };

/** Same socket search for the preview and the purchase. */
export function tryPart(body: Genome, tier: number, k: PartKey, size = 1, f = 0) {
  const g = clearFor(body, k);
  const [s, side] = HOME[k] ?? (PART[k].group === 'Mouths' ? [1, 0] : [0.5, -1]) as [number, -1 | 0 | 1];
  const fallback = PART[k].belly ? 1 : -1;
  for (const face of new Set([side, side || fallback, (side ? -side : 1) as -1 | 1])) {
    if (addPart(g, tier, k, size, s, face)) {
      g.parts[g.parts.length - 1].f = f;
      return g;
    }
  }
  return null;
}

/** Prefer the selected empty tip. Other tips are a last resort when the trunk is full. */
export function fitPart(body: Genome, tier: number, k: PartKey, size = 1, f = 0, selected = -1) {
  const canHold = size <= 2 && holds(k);
  const chosen = body.parts[selected];
  const preferTip = canHold && chosen?.k === 'limb' && !chosen.hold && !chosen.loan;
  if (!preferTip) {
    const g = tryPart(body, tier, k, size, f);
    if (g) return { g, index: g.parts.length - 1, tip: false };
    if (!canHold) return null;
  }

  // Clearing a rival may shift the socket indices. The order of limbs stays the same.
  const g = clearFor(body, k);
  const arms = g.parts.filter(p => p.k === 'limb');
  const arm = preferTip
    ? arms[body.parts.filter(p => p.k === 'limb').indexOf(chosen)]
    : arms.find(p => !p.hold && !p.loan);
  if (!arm) return null;
  arm.hold = { k, size, f };
  return { g, index: g.parts.indexOf(arm), tip: true };
}

/** The dedicated tip picker is the only click that can trade in an occupied tip. */
export function tradeTip(body: Genome, index: number, k: PartKey, f = 0, size = 1) {
  const arm = body.parts[index];
  if (arm?.k !== 'limb' || arm.loan || !holds(k) || (size !== 1 && size !== 2)) return null;
  const mounted = arm.hold?.k === k ? arm.hold : null;
  if (mounted?.size === size) return null;
  const rank = body.parts.slice(0, index).filter(p => p.k === 'limb').length;
  const g = clearFor(body, k);
  const next = g.parts.filter(p => p.k === 'limb')[rank];
  if (!next) return null;
  next.hold = mounted ? { ...mounted, size } : { k, size, f };
  return { g, index: g.parts.indexOf(next) };
}
