import { createTorsoDesign } from './torso-designs';
import { createArmDesign, createLegDesign } from './limb-designs';
import { createFaceDesign } from './face-designs';
import { createHeadShellDesign } from './head-shell-designs';
import { createAntennaDesign, createEarDesign } from './antenna-ear-designs';
import type * as THREE from 'three';
import type { ComponentGroup, MaterialSlot, PocketPalMaterials } from './types';

export type CatalogSlotId = 'legs' | 'torso' | 'arms' | 'head-shell' | 'antennae' | 'hairstyle' | 'robot-eyes' | 'nose' | 'mouth' | 'ears';

export interface CatalogOption {
  id: string;
  slotId: CatalogSlotId;
  name: string;
  interfaceVersion: 'pocket-pal-v1';
  variantIndex: number;
  create(materials: PocketPalMaterials): ComponentGroup;
}

export type PocketPalCatalog = Readonly<Record<CatalogSlotId, readonly CatalogOption[]>>;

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

const paletteKeys: readonly MaterialSlot[] = ['orange', 'teal', 'cream', 'charcoal', 'brass', 'glass', 'cyan', 'silver'];

export const POCKET_PAL_PALETTE_IDS = Object.freeze(paletteSpecs.map(({ id }) => id));

/** Build one shared material-slot map for a palette; slots are reused by every part. */
export function createPaletteMaterials(baseMaterials: PocketPalMaterials, paletteId: string): PocketPalMaterials {
  const spec = paletteSpecs.find(item => item.id === paletteId);
  if (!spec) throw new Error(`Unknown Pocket Pal palette: ${paletteId}`);
  return Object.fromEntries(paletteKeys.map((key, index) => {
    const source = baseMaterials[key];
    if (!source) throw new Error(`Missing base material slot: ${key}`);
    const material = source.clone();
    material.color.set(spec.colors[index]!);
    if (key === 'cyan') material.emissive?.set(spec.colors[index]!);
    material.name = `${spec.name} · ${key}`;
    return [key, material];
  })) as PocketPalMaterials;
}

interface VariationDefinition {
  count: number;
  create(materials: PocketPalMaterials, index: number): ComponentGroup;
}

const variationCatalog = {
  legs: { count: 11, create: createLegDesign },
  torso: { count: 14, create: createTorsoDesign },
  arms: { count: 11, create: createArmDesign },
  'head-shell': { count: 15, create: createHeadShellDesign },
  antennae: { count: 11, create: createAntennaDesign },
  hairstyle: { count: 15, create: (materials, index) => createFaceDesign('hairstyle', materials, index) },
  'robot-eyes': { count: 11, create: (materials, index) => createFaceDesign('robot-eyes', materials, index) },
  nose: { count: 9, create: (materials, index) => createFaceDesign('nose', materials, index) },
  mouth: { count: 11, create: (materials, index) => createFaceDesign('mouth', materials, index) },
  ears: { count: 11, create: createEarDesign },
} satisfies Record<CatalogSlotId, VariationDefinition>;

const labels = {
  legs: ['Magnet walker', 'Crawler tread', 'Tripod talons', 'Split rail', 'Harbor boot', 'Spring suspension', 'Stabilizer', 'Digitigrade', 'Flexure runner', 'Tandem rollers', 'Crankstep'],
  torso: ['Bulwark', 'Courier', 'Reactor', 'Split armor', 'Packframe', 'Open frame', 'Shield', 'Twin module', 'Bellows', 'Crossbrace', 'Gyroscope', 'Mantle', 'Keel', 'Conduit'],
  arms: ['Beacon lantern', 'Telescoping pincer', 'Slim fork', 'Sweeper brush', 'Rescue jaws', 'Articulated hand', 'Shielded paddle', 'Explorer fork', 'Gimbal scanner', 'Vacuum bell', 'Cargo basket'],
  'head-shell': ['Helmet', 'Bucket', 'Dome', 'Split armor', 'Crescent', 'Cheek guards', 'Radio', 'Slant roof', 'Keystone', 'Ridgeback', 'Spool', 'Porthole', 'Anvil', 'Gantry', 'Hexagon'],
  antennae: ['Whip', 'Roller relay', 'Dish', 'Halo', 'Prongs', 'Beacon', 'Radar', 'Asymmetric', 'Crescent aerial', 'Spiral aerial', 'Louver array'],
  hairstyle: ['Ribbon barrette', 'Twin fins', 'Coil', 'Halo', 'Antenna', 'Crown', 'Mohawk', 'Bun', 'Fringe', 'Folding fan', 'Tufts', 'Pilot cap', 'Braided crown', 'Rosette', 'Crown goggles'],
  'robot-eyes': ['Arc', 'Crescent eyes', 'Wide lens', 'Kindly', 'Focus', 'Night watch', 'Curious', 'Starfield', 'Hourglass eyes', 'Infinity eyes', 'Pixel wink'],
  nose: ['Pull handle', 'Beacon', 'Button', 'Optic', 'Snout', 'Toggle', 'Split intake', 'Roller sensor', 'Bellows'],
  mouth: ['Moustache', 'Smile', 'Speech bubble', 'Chirp', 'Laugh', 'Radio', 'Pout', 'Whistle', 'Twin resonators', 'Zipper', 'Frown'],
  ears: ['Clamp receivers', 'Fins', 'Satellite dishes', 'Sensor stalks', 'Speaker pods', 'Comms horns', 'Flared plates', 'Piston receivers', 'Bellows', 'Pendulums', 'Kite frames'],
} satisfies Record<CatalogSlotId, readonly string[]>;

const generatedCatalog = Object.fromEntries(
  (Object.entries(variationCatalog) as [CatalogSlotId, VariationDefinition][]).map(([slotId, definition]) => [
    slotId,
    Object.freeze(Array.from({ length: definition.count }, (_, index) => Object.freeze({
      id: `${slotId}-${String(index + 1).padStart(2, '0')}`,
      slotId,
      name: labels[slotId][index],
      interfaceVersion: 'pocket-pal-v1' as const,
      variantIndex: index,
      create(materials: PocketPalMaterials): ComponentGroup {
        const group = definition.create(materials, index);
        group.userData.componentId = `${slotId}-${String(index + 1).padStart(2, '0')}`;
        group.userData.variantIndex = index;
        return group;
      },
    }))),
  ]),
);

export const POCKET_PAL_CATALOG: PocketPalCatalog = Object.freeze(generatedCatalog) as PocketPalCatalog;

export function getPocketPalComponent(slotId: CatalogSlotId, componentId: string): CatalogOption {
  const option = POCKET_PAL_CATALOG[slotId]?.find(item => item.id === componentId);
  if (!option) throw new Error(`Unknown Pocket Pal component: ${slotId}/${componentId}`);
  return option;
}

export function auditPocketPalCatalog(): { counts: Record<CatalogSlotId | 'palette', number>; recipes: number } {
  const counts = Object.fromEntries(Object.entries(POCKET_PAL_CATALOG).map(([slot, items]) => [slot, items.length])) as Record<CatalogSlotId, number>;
  const recipes = Object.values(POCKET_PAL_CATALOG).reduce((total, items) => total * items.length, paletteSpecs.length);
  return { counts: { ...counts, palette: paletteSpecs.length }, recipes };
}
