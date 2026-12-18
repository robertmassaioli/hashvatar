import type { MeshvatarCatalog } from 'meshvatar';

export type CatalogSlotId = 'legs' | 'torso' | 'arms' | 'head-shell' | 'antennae' | 'hairstyle' | 'robot-eyes' | 'nose' | 'mouth' | 'ears';
export interface CatalogMetadataOption { id: string; name: string }

const labels: Readonly<Record<CatalogSlotId, readonly string[]>> = {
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
};

export const MESHVATAR_CATALOG: Readonly<Record<CatalogSlotId, readonly CatalogMetadataOption[]>> = Object.freeze(
  Object.fromEntries(Object.entries(labels).map(([slot, names]) => [slot, Object.freeze(names.map((name, index) => ({
    id: `${slot}-${String(index + 1).padStart(2, '0')}`,
    name,
  })))])) as Record<CatalogSlotId, readonly CatalogMetadataOption[]>,
);

export const MESHVATAR_PALETTE_IDS = Object.freeze(Array.from({ length: 8 }, (_, index) => `palette-${String(index + 1).padStart(2, '0')}`));

export const MESHVATAR_SELECTION_CATALOG = {
  slots: {
    legs: MESHVATAR_CATALOG.legs.map(({ id }) => id),
    torso: MESHVATAR_CATALOG.torso.map(({ id }) => id),
    arms: MESHVATAR_CATALOG.arms.map(({ id }) => id),
    headShell: MESHVATAR_CATALOG['head-shell'].map(({ id }) => id),
    antennae: MESHVATAR_CATALOG.antennae.map(({ id }) => id),
    hairstyle: MESHVATAR_CATALOG.hairstyle.map(({ id }) => id),
    robotEyes: MESHVATAR_CATALOG['robot-eyes'].map(({ id }) => id),
    nose: MESHVATAR_CATALOG.nose.map(({ id }) => id),
    mouth: MESHVATAR_CATALOG.mouth.map(({ id }) => id),
    ears: MESHVATAR_CATALOG.ears.map(({ id }) => id),
  },
  palettes: [...MESHVATAR_PALETTE_IDS],
} satisfies MeshvatarCatalog;

export function auditMeshvatarCatalog(): { counts: Record<CatalogSlotId | 'palette', number>; recipes: number } {
  const counts = Object.fromEntries(Object.entries(MESHVATAR_CATALOG).map(([slot, items]) => [slot, items.length])) as Record<CatalogSlotId, number>;
  const recipes = Object.values(MESHVATAR_CATALOG).reduce((total, items) => total * items.length, MESHVATAR_PALETTE_IDS.length);
  return { counts: { ...counts, palette: MESHVATAR_PALETTE_IDS.length }, recipes };
}
