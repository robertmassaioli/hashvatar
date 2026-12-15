/**
 * Deterministically select Hashvatar component IDs from a SHA-256 hex digest.
 * This module is synchronous, dependency-free, and has no DOM or Three.js imports.
 */

export const HASHVATAR_SLOT_COUNTS = Object.freeze({
  legs: 11,
  torso: 11,
  arms: 11,
  headShell: 11,
  antennae: 11,
  hairstyle: 15,
  robotEyes: 11,
  nose: 9,
  mouth: 11,
  ears: 11,
});

const HASH_PATTERN = /^[0-9a-fA-F]{64}$/;

/**
 * Select a complete component set from the supplied catalog.
 *
 * @param {string} sha256Hex Exactly 64 hexadecimal characters. Uppercase is accepted.
 * @param {{ slots: Record<string, readonly string[]>, palettes: readonly string[] }} catalog
 * @returns {{ components: Record<string, string>, palette: string }}
 * @throws {TypeError} If the hash is not a string or the catalog is malformed.
 * @throws {RangeError} If the hash is not exactly 64 hexadecimal characters.
 */
export function selectHashvatar(sha256Hex, catalog) {
  if (typeof sha256Hex !== 'string') {
    throw new TypeError('Hashvatar input must be a 64-character SHA-256 hexadecimal string.');
  }
  if (!HASH_PATTERN.test(sha256Hex)) {
    throw new RangeError('Hashvatar input must contain exactly 64 hexadecimal characters (SHA-256).');
  }

  validateCatalog(catalog);
  const canonicalHash = sha256Hex.toLowerCase();
  const components = {};

  for (const [slot, expectedCount] of Object.entries(HASHVATAR_SLOT_COUNTS)) {
    const ids = catalog.slots[slot];
    if (!Array.isArray(ids) || ids.length !== expectedCount) {
      throw new TypeError(`Catalog slot "${slot}" must be an array of exactly ${expectedCount} IDs.`);
    }
    validateIds(ids, `slot "${slot}"`);
    components[slot] = ids[selectIndex(canonicalHash, `slot:${slot}`, ids.length)];
  }

  if (!Array.isArray(catalog.palettes) || catalog.palettes.length !== 8) {
    throw new TypeError('Catalog "palettes" must be an array of exactly 8 IDs.');
  }
  validateIds(catalog.palettes, 'palettes');

  return { components, palette: catalog.palettes[selectIndex(canonicalHash, 'palette', 8)] };
}

function validateCatalog(catalog) {
  if (!catalog || typeof catalog !== 'object' || !catalog.slots || typeof catalog.slots !== 'object') {
    throw new TypeError('Catalog must provide "slots" and "palettes" ID arrays.');
  }
}

function validateIds(ids, label) {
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
function selectIndex(hash, domain, count) {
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
