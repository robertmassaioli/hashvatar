import type { ModelSlotId } from './loaders.js';

const counts: Readonly<Record<ModelSlotId, number>> = Object.freeze({
  legs: 11,
  torso: 14,
  arms: 11,
  'head-shell': 15,
  antennae: 11,
  hairstyle: 15,
  'robot-eyes': 11,
  nose: 9,
  mouth: 11,
  ears: 11,
});

/** Lightweight model ID metadata. Importing this manifest does not load Three.js or model geometry. */
export const POCKET_PAL_MODEL_CATALOG: Readonly<Record<ModelSlotId, readonly string[]>> = Object.freeze(
  Object.fromEntries(Object.entries(counts).map(([slot, count]) => [
    slot,
    Object.freeze(Array.from({ length: count }, (_, index) => `${slot}-${String(index + 1).padStart(2, '0')}`)),
  ])) as Record<ModelSlotId, readonly string[]>,
);

export const POCKET_PAL_PALETTE_IDS = Object.freeze(Array.from({ length: 8 }, (_, index) => `palette-${String(index + 1).padStart(2, '0')}`));
