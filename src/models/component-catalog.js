import { createLegs, createTorso, createArms } from './body-components.js';
import {
  createHairstyle,
  createRobotEyes,
  createNose,
  createMouth,
  createEars,
} from './face-components.js';

// The original models define the interface contract. Catalog variation is
// applied only to mesh geometry, leaving roots, socket frames, and datums intact.
const paletteSpecs = [
  { id: 'palette-01', name: 'Foundry', colors: ['#f36e18', '#2faaa1', '#f0dfbf', '#292c2c', '#c89b52', '#172b31', '#6eece2', '#aebbb6'] },
  { id: 'palette-02', name: 'Lagoon', colors: ['#ed6a55', '#287f9b', '#f6e5c8', '#26343b', '#e0b65e', '#152b3b', '#86e8d7', '#b7c8c4'] },
  { id: 'palette-03', name: 'Orchard', colors: ['#d84f83', '#72a84a', '#f4e2c5', '#343139', '#dca74b', '#292439', '#a9ec9f', '#c4cbc2'] },
  { id: 'palette-04', name: 'Citrus', colors: ['#e8a928', '#4c9b6b', '#fff0cf', '#39413a', '#cf8b43', '#203a37', '#b7f278', '#c3c9b7'] },
  { id: 'palette-05', name: 'Glacier', colors: ['#ec7560', '#69aeca', '#f1f1e5', '#293840', '#bd9c72', '#182e3b', '#a1f2ed', '#bccbd1'] },
  { id: 'palette-06', name: 'Violet Circuit', colors: ['#e78345', '#8670bd', '#f1dfc9', '#302b3c', '#d1a451', '#211b38', '#c6aaff', '#b7bac8'] },
  { id: 'palette-07', name: 'Moss', colors: ['#d78642', '#6f8f57', '#ead8b7', '#343831', '#b99555', '#23302c', '#c3d77c', '#b2b7a7'] },
  { id: 'palette-08', name: 'Monochrome', colors: ['#d9d9d2', '#7d9999', '#f4f3e9', '#303638', '#b8a47c', '#1c292e', '#a5e7df', '#b9c4c2'] },
];

const paletteKeys = ['orange', 'teal', 'cream', 'charcoal', 'brass', 'glass', 'cyan', 'silver'];

export const POCKET_PAL_PALETTE_IDS = Object.freeze(paletteSpecs.map(({ id }) => id));

/** Build one shared material-slot map for a palette; slots are reused by every part. */
export function createPaletteMaterials(baseMaterials, paletteId) {
  const spec = paletteSpecs.find(item => item.id === paletteId);
  if (!spec) throw new Error(`Unknown Pocket Pal palette: ${paletteId}`);
  return Object.fromEntries(paletteKeys.map((key, index) => {
    const source = baseMaterials[key];
    if (!source) throw new Error(`Missing base material slot: ${key}`);
    const material = source.clone();
    material.color.set(spec.colors[index]);
    if (key === 'cyan') material.emissive?.set(spec.colors[index]);
    material.name = `${spec.name} · ${key}`;
    return [key, material];
  }));
}

function shapeVariation(group, variantIndex, slotId) {
  const sign = variantIndex % 2 === 0 ? 1 : -1;
  let meshIndex = 0;
  group.traverse(object => {
    if (!object.isMesh) return;
    // Keep tiny hardware and faceplate proportions stable. Larger shells and
    // expressive details get restrained, deterministic profile changes.
    const eligible = !/rivet|fastener|indicator|status light|arc end|rib|sensor light|faceplate|glass faceplate/i.test(object.name);
    if (eligible) {
      const phase = (variantIndex + meshIndex * 3) % 7;
      const bodySlot = ['legs', 'torso', 'arms'].includes(slotId);
      const detailScale = slotId === 'hairstyle' ? 0.045 : bodySlot ? 0.025 : 0.016;
      const amount = 1 + (phase - 3) * detailScale;
      const x = 1 + sign * (phase % 3) * (slotId === 'hairstyle' ? 0.035 : bodySlot ? 0.014 : 0.008);
      const y = amount;
      const z = 1 - sign * ((phase + 1) % 3) * (slotId === 'hairstyle' ? 0.025 : bodySlot ? 0.010 : 0.008);
      object.geometry = object.geometry.clone();
      object.geometry.scale(x, y, z);
    }
    meshIndex += 1;
  });
  group.userData.componentId = `${slotId}-${String(variantIndex + 1).padStart(2, '0')}`;
  group.userData.variantIndex = variantIndex;
  return group;
}

const variationCatalog = {
  legs: { count: 8, create: createLegs },
  torso: { count: 8, create: createTorso },
  arms: { count: 8, create: createArms },
  hairstyle: { count: 12, create: createHairstyle },
  'robot-eyes': { count: 8, create: createRobotEyes },
  nose: { count: 6, create: createNose },
  mouth: { count: 8, create: createMouth },
  ears: { count: 6, create: createEars },
};

const labels = {
  legs: ['Scout', 'Stride', 'Trail', 'Dash', 'Harbor', 'Orbit', 'Pioneer', 'Comet'],
  torso: ['Utility', 'Courier', 'Fieldwork', 'Navigator', 'Workshop', 'Signal', 'Ranger', 'Voyager'],
  arms: ['Gripper', 'Helper', 'Builder', 'Pilot', 'Waver', 'Rescue', 'Maker', 'Explorer'],
  hairstyle: ['Crest', 'Quiff', 'Swept', 'Twin fins', 'Wave', 'Spikes', 'Side part', 'Halo', 'Bun', 'Fringe', 'Mohawk', 'Antenna'],
  'robot-eyes': ['Arc', 'Twin glow', 'Wide lens', 'Kindly', 'Focus', 'Night watch', 'Curious', 'Starfield'],
  nose: ['Sensor', 'Beacon', 'Button', 'Optic', 'Snout', 'Prism'],
  mouth: ['Speaker', 'Smile', 'Grille', 'Chirp', 'Laugh', 'Radio', 'Pout', 'Whistle'],
  ears: ['Speaker', 'Dish', 'Comms', 'Round', 'Fin', 'Radar'],
};

export const POCKET_PAL_CATALOG = Object.freeze(Object.fromEntries(
  Object.entries(variationCatalog).map(([slotId, definition]) => [slotId, Object.freeze(
    Array.from({ length: definition.count }, (_, index) => Object.freeze({
      id: `${slotId}-${String(index + 1).padStart(2, '0')}`,
      slotId,
      name: labels[slotId][index],
      interfaceVersion: 'pocket-pal-v1',
      variantIndex: index,
      create(materials) {
        return shapeVariation(definition.create(materials), index, slotId);
      },
    })),
  )]),
));

export function getPocketPalComponent(slotId, componentId) {
  const option = POCKET_PAL_CATALOG[slotId]?.find(item => item.id === componentId);
  if (!option) throw new Error(`Unknown Pocket Pal component: ${slotId}/${componentId}`);
  return option;
}

export function auditPocketPalCatalog() {
  const counts = Object.fromEntries(Object.entries(POCKET_PAL_CATALOG).map(([slot, items]) => [slot, items.length]));
  counts.palette = paletteSpecs.length;
  const recipes = Object.values(POCKET_PAL_CATALOG).reduce((total, items) => total * items.length, counts.palette);
  return { counts, recipes };
}
