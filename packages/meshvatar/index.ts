/** Meshvatar component slots in their stable selection order. */
export const MESHVATAR_SLOT_COUNTS = Object.freeze({
  legs: 11,
  torso: 14,
  arms: 11,
  headShell: 15,
  antennae: 11,
  hairstyle: 15,
  robotEyes: 11,
  nose: 9,
  mouth: 11,
  ears: 11,
} as const);

export type MeshvatarSlot = keyof typeof MESHVATAR_SLOT_COUNTS;
export type Sha256Hex = string & { readonly __sha256Hex: unique symbol };

export type MeshvatarCatalog = {
  slots: { readonly [Slot in MeshvatarSlot]: readonly string[] };
  palettes: readonly string[];
};

function idsFor(prefix: string, count: number): readonly string[] {
  return Object.freeze(Array.from({ length: count }, (_, index) => `${prefix}-${String(index + 1).padStart(2, '0')}`));
}

/** Default bundled component and palette IDs. This lightweight manifest does not import Three.js or geometry. */
export const MESHVATAR_DEFAULT_CATALOG: MeshvatarCatalog = Object.freeze({
  slots: Object.freeze({
    legs: idsFor('legs', MESHVATAR_SLOT_COUNTS.legs),
    torso: idsFor('torso', MESHVATAR_SLOT_COUNTS.torso),
    arms: idsFor('arms', MESHVATAR_SLOT_COUNTS.arms),
    headShell: idsFor('head-shell', MESHVATAR_SLOT_COUNTS.headShell),
    antennae: idsFor('antennae', MESHVATAR_SLOT_COUNTS.antennae),
    hairstyle: idsFor('hairstyle', MESHVATAR_SLOT_COUNTS.hairstyle),
    robotEyes: idsFor('robot-eyes', MESHVATAR_SLOT_COUNTS.robotEyes),
    nose: idsFor('nose', MESHVATAR_SLOT_COUNTS.nose),
    mouth: idsFor('mouth', MESHVATAR_SLOT_COUNTS.mouth),
    ears: idsFor('ears', MESHVATAR_SLOT_COUNTS.ears),
  }),
  palettes: idsFor('palette', 8),
});

export type MeshvatarComponents = { [Slot in MeshvatarSlot]: string };

export interface MeshvatarSelection {
  components: MeshvatarComponents;
  palette: string;
}

const HASH_PATTERN = /^[0-9a-fA-F]{64}$/;

/** Validate a SHA-256 hex digest and normalize it to lowercase. */
export function parseSha256Hex(value: string): Sha256Hex {
  if (typeof value !== 'string') {
    throw new TypeError('Meshvatar input must be a 64-character SHA-256 hexadecimal string.');
  }
  if (!HASH_PATTERN.test(value)) {
    throw new RangeError('Meshvatar input must contain exactly 64 hexadecimal characters (SHA-256).');
  }
  return value.toLowerCase() as Sha256Hex;
}

/**
 * Deterministically select component IDs from a SHA-256 hex digest.
 * This module has no browser APIs, DOM access, Three.js, or runtime dependencies.
 */
export function selectMeshvatar(sha256Hex: string, catalog: MeshvatarCatalog = MESHVATAR_DEFAULT_CATALOG): MeshvatarSelection {
  const canonicalHash = parseSha256Hex(sha256Hex);
  validateCatalog(catalog);
  const components = {} as MeshvatarComponents;

  for (const [slot, expectedCount] of Object.entries(MESHVATAR_SLOT_COUNTS) as [MeshvatarSlot, number][]) {
    const ids = catalog.slots[slot];
    if (!Array.isArray(ids) || ids.length !== expectedCount) {
      throw new TypeError(`Catalog slot "${slot}" must be an array of exactly ${expectedCount} IDs.`);
    }
    validateIds(ids, `slot "${slot}"`);
    const selectedId = ids[selectIndex(canonicalHash, `slot:${slot}`, ids.length)];
    if (selectedId === undefined) {
      throw new TypeError(`Catalog slot "${slot}" does not contain a selectable ID.`);
    }
    components[slot] = selectedId;
  }

  if (!Array.isArray(catalog.palettes) || catalog.palettes.length !== 8) {
    throw new TypeError('Catalog "palettes" must be an array of exactly 8 IDs.');
  }
  validateIds(catalog.palettes, 'palettes');
  const palette = catalog.palettes[selectIndex(canonicalHash, 'palette', 8)];
  if (palette === undefined) {
    throw new TypeError('Catalog "palettes" does not contain a selectable ID.');
  }

  return { components, palette };
}

function validateCatalog(catalog: MeshvatarCatalog): void {
  if (!catalog || typeof catalog !== 'object' || !catalog.slots || typeof catalog.slots !== 'object') {
    throw new TypeError('Catalog must provide "slots" and "palettes" ID arrays.');
  }
}

function validateIds(ids: readonly string[], label: string): void {
  if (ids.some((id) => typeof id !== 'string' || id.length === 0)) {
    throw new TypeError(`Catalog ${label} must contain non-empty string IDs.`);
  }
  if (new Set(ids).size !== ids.length) {
    throw new TypeError(`Catalog ${label} must contain unique IDs.`);
  }
}

// FNV-1a over a domain-tagged canonical digest seeds a slot-local SplitMix32
// stream. Each choice is derived independently, so another slot's catalog
// ordering or count cannot affect this slot's selected index.
function selectIndex(hash: Sha256Hex, domain: string, count: number): number {
  let state = 0x811c9dc5;
  const input = `${domain}\0${hash}`;
  for (let i = 0; i < input.length; i += 1) {
    state ^= input.charCodeAt(i);
    state = Math.imul(state, 0x01000193) >>> 0;
  }
  state = (state + 0x9e3779b9) >>> 0;
  state = Math.imul(state ^ (state >>> 16), 0x85ebca6b) >>> 0;
  state = Math.imul(state ^ (state >>> 13), 0xc2b2ae35) >>> 0;
  state = (state ^ (state >>> 16)) >>> 0;
  return state % count;
}
