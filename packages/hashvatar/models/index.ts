import * as THREE from 'three';
import type { HashvatarSelection } from '../index.js';
import { SHARED_GEOMETRIES, type ComponentGroup, type PocketPalMaterials } from './designs/types.js';
import { POCKET_PAL_PALETTE_IDS } from './catalog.js';
import { loadHashvatarModels } from './loaders.js';

export { POCKET_PAL_MODEL_CATALOG, POCKET_PAL_PALETTE_IDS } from './catalog.js';
export { loadHashvatarModels } from './loaders.js';
export type { HashvatarModelFactory, LoadedHashvatarModels, ModelSlotId } from './loaders.js';
export type { ComponentGroup, PocketPalMaterials } from './designs/types.js';

const palettes = [
  ['#f36e18', '#2faaa1', '#f0dfbf', '#292c2c', '#c89b52', '#172b31', '#6eece2', '#aebbb6'],
  ['#ed6a55', '#287f9b', '#f6e5c8', '#26343b', '#e0b65e', '#152b3b', '#86e8d7', '#b7c8c4'],
  ['#d84f83', '#72a84a', '#f4e2c5', '#343139', '#dca74b', '#292439', '#a9ec9f', '#c4cbc2'],
  ['#e8a928', '#4c9b6b', '#fff0cf', '#39413a', '#cf8b43', '#203a37', '#b7f278', '#c3c9b7'],
  ['#ec7560', '#69aeca', '#f1f1e5', '#293840', '#bd9c72', '#182e3b', '#a1f2ed', '#bccbd1'],
  ['#e78345', '#8670bd', '#f1dfc9', '#302b3c', '#d1a451', '#211b38', '#c6aaff', '#b7bac8'],
  ['#d78642', '#6f8f57', '#ead8b7', '#343831', '#b99555', '#23302c', '#c3d77c', '#b2b7a7'],
  ['#d9d9d2', '#7d9999', '#f4f3e9', '#303638', '#b8a47c', '#1c292e', '#a5e7df', '#b9c4c2'],
] as const;

const MATERIAL_SLOTS = ['orange', 'teal', 'cream', 'charcoal', 'brass', 'glass', 'cyan', 'silver'] as const;

export function createPaletteMaterials(baseMaterials: PocketPalMaterials, paletteId: string): PocketPalMaterials {
  const paletteIndex = POCKET_PAL_PALETTE_IDS.indexOf(paletteId);
  if (paletteIndex < 0) throw new RangeError(`Unknown bundled Hashvatar palette: ${paletteId}`);
  const colors = palettes[paletteIndex]!;
  return Object.fromEntries(MATERIAL_SLOTS.map((slot, index) => {
    const color = colors[index]!;
    const material = baseMaterials[slot].clone();
    material.color.set(color);
    if (slot === 'cyan') material.emissive.set(color);
    material.name = `${paletteId} · ${slot}`;
    return [slot, material];
  })) as PocketPalMaterials;
}

export interface HashvatarAvatarInstance {
  /** Root object containing all selected components in canonical avatar coordinates. */
  group: THREE.Group;
  /** Dispose instance-owned geometry and palette materials; shared module geometry remains cached. */
  dispose(): void;
}

/** Dispose component-owned geometries while keeping shared module geometries alive. */
export function disposeHashvatarGroup(group: THREE.Object3D): void {
  group.traverse((object) => {
    if (object instanceof THREE.Mesh && !SHARED_GEOMETRIES.has(object.geometry)) object.geometry.dispose();
  });
}

/** Load the selected models and assemble them using the selected bundled palette. */
export async function createHashvatarAvatar(selection: HashvatarSelection): Promise<HashvatarAvatarInstance> {
  const loaded = await loadHashvatarModels(selection);
  const baseMaterials = Object.fromEntries(MATERIAL_SLOTS.map((slot) => [slot, new THREE.MeshStandardMaterial({
    color: '#ffffff', roughness: 0.3, metalness: 0.2,
    ...(slot === 'cyan' ? { emissive: '#ffffff', emissiveIntensity: 0.42 } : {}),
  })])) as PocketPalMaterials;
  const materials = createPaletteMaterials(baseMaterials, selection.palette);
  for (const material of Object.values(baseMaterials)) material.dispose();
  const group = new THREE.Group();
  group.name = 'Hashvatar avatar';
  const components: ComponentGroup[] = [];
  try {
    for (const [slot, factory] of Object.entries(loaded)) {
      const part = factory(materials);
      part.position.fromArray(part.userData.rootAnchor);
      group.add(part);
      components.push(part);
      group.userData[slot] = part.userData.componentId;
    }
  } catch (error) {
    for (const material of Object.values(materials)) material.dispose();
    throw error;
  }
  return {
    group,
    dispose() {
      for (const component of components) disposeHashvatarGroup(component);
      for (const material of Object.values(materials)) material.dispose();
    },
  };
}
