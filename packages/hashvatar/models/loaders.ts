import type { HashvatarSelection } from '../index.js';
import type { ComponentGroup, PocketPalMaterials } from './designs/types.js';

export type ModelSlotId = 'legs' | 'torso' | 'arms' | 'head-shell' | 'antennae' | 'hairstyle' | 'robot-eyes' | 'nose' | 'mouth' | 'ears';
export type HashvatarModelFactory = (materials: PocketPalMaterials) => ComponentGroup;
export type LoadedHashvatarModels = Readonly<Record<ModelSlotId, HashvatarModelFactory>>;
type Loader = () => Promise<{ create: HashvatarModelFactory }>;

const loaders: Readonly<Record<string, Loader>> = {
  'legs-01': () => import('./parts/legs/legs-01.js'),
  'legs-02': () => import('./parts/legs/legs-02.js'),
  'legs-03': () => import('./parts/legs/legs-03.js'),
  'legs-04': () => import('./parts/legs/legs-04.js'),
  'legs-05': () => import('./parts/legs/legs-05.js'),
  'legs-06': () => import('./parts/legs/legs-06.js'),
  'legs-07': () => import('./parts/legs/legs-07.js'),
  'legs-08': () => import('./parts/legs/legs-08.js'),
  'legs-09': () => import('./parts/legs/legs-09.js'),
  'legs-10': () => import('./parts/legs/legs-10.js'),
  'legs-11': () => import('./parts/legs/legs-11.js'),
  'torso-01': () => import('./parts/torso/torso-01.js'),
  'torso-02': () => import('./parts/torso/torso-02.js'),
  'torso-03': () => import('./parts/torso/torso-03.js'),
  'torso-04': () => import('./parts/torso/torso-04.js'),
  'torso-05': () => import('./parts/torso/torso-05.js'),
  'torso-06': () => import('./parts/torso/torso-06.js'),
  'torso-07': () => import('./parts/torso/torso-07.js'),
  'torso-08': () => import('./parts/torso/torso-08.js'),
  'torso-09': () => import('./parts/torso/torso-09.js'),
  'torso-10': () => import('./parts/torso/torso-10.js'),
  'torso-11': () => import('./parts/torso/torso-11.js'),
  'torso-12': () => import('./parts/torso/torso-12.js'),
  'torso-13': () => import('./parts/torso/torso-13.js'),
  'torso-14': () => import('./parts/torso/torso-14.js'),
  'arms-01': () => import('./parts/arms/arms-01.js'),
  'arms-02': () => import('./parts/arms/arms-02.js'),
  'arms-03': () => import('./parts/arms/arms-03.js'),
  'arms-04': () => import('./parts/arms/arms-04.js'),
  'arms-05': () => import('./parts/arms/arms-05.js'),
  'arms-06': () => import('./parts/arms/arms-06.js'),
  'arms-07': () => import('./parts/arms/arms-07.js'),
  'arms-08': () => import('./parts/arms/arms-08.js'),
  'arms-09': () => import('./parts/arms/arms-09.js'),
  'arms-10': () => import('./parts/arms/arms-10.js'),
  'arms-11': () => import('./parts/arms/arms-11.js'),
  'head-shell-01': () => import('./parts/head-shell/head-shell-01.js'),
  'head-shell-02': () => import('./parts/head-shell/head-shell-02.js'),
  'head-shell-03': () => import('./parts/head-shell/head-shell-03.js'),
  'head-shell-04': () => import('./parts/head-shell/head-shell-04.js'),
  'head-shell-05': () => import('./parts/head-shell/head-shell-05.js'),
  'head-shell-06': () => import('./parts/head-shell/head-shell-06.js'),
  'head-shell-07': () => import('./parts/head-shell/head-shell-07.js'),
  'head-shell-08': () => import('./parts/head-shell/head-shell-08.js'),
  'head-shell-09': () => import('./parts/head-shell/head-shell-09.js'),
  'head-shell-10': () => import('./parts/head-shell/head-shell-10.js'),
  'head-shell-11': () => import('./parts/head-shell/head-shell-11.js'),
  'head-shell-12': () => import('./parts/head-shell/head-shell-12.js'),
  'head-shell-13': () => import('./parts/head-shell/head-shell-13.js'),
  'head-shell-14': () => import('./parts/head-shell/head-shell-14.js'),
  'head-shell-15': () => import('./parts/head-shell/head-shell-15.js'),
  'antennae-01': () => import('./parts/antennae/antennae-01.js'),
  'antennae-02': () => import('./parts/antennae/antennae-02.js'),
  'antennae-03': () => import('./parts/antennae/antennae-03.js'),
  'antennae-04': () => import('./parts/antennae/antennae-04.js'),
  'antennae-05': () => import('./parts/antennae/antennae-05.js'),
  'antennae-06': () => import('./parts/antennae/antennae-06.js'),
  'antennae-07': () => import('./parts/antennae/antennae-07.js'),
  'antennae-08': () => import('./parts/antennae/antennae-08.js'),
  'antennae-09': () => import('./parts/antennae/antennae-09.js'),
  'antennae-10': () => import('./parts/antennae/antennae-10.js'),
  'antennae-11': () => import('./parts/antennae/antennae-11.js'),
  'hairstyle-01': () => import('./parts/hairstyle/hairstyle-01.js'),
  'hairstyle-02': () => import('./parts/hairstyle/hairstyle-02.js'),
  'hairstyle-03': () => import('./parts/hairstyle/hairstyle-03.js'),
  'hairstyle-04': () => import('./parts/hairstyle/hairstyle-04.js'),
  'hairstyle-05': () => import('./parts/hairstyle/hairstyle-05.js'),
  'hairstyle-06': () => import('./parts/hairstyle/hairstyle-06.js'),
  'hairstyle-07': () => import('./parts/hairstyle/hairstyle-07.js'),
  'hairstyle-08': () => import('./parts/hairstyle/hairstyle-08.js'),
  'hairstyle-09': () => import('./parts/hairstyle/hairstyle-09.js'),
  'hairstyle-10': () => import('./parts/hairstyle/hairstyle-10.js'),
  'hairstyle-11': () => import('./parts/hairstyle/hairstyle-11.js'),
  'hairstyle-12': () => import('./parts/hairstyle/hairstyle-12.js'),
  'hairstyle-13': () => import('./parts/hairstyle/hairstyle-13.js'),
  'hairstyle-14': () => import('./parts/hairstyle/hairstyle-14.js'),
  'hairstyle-15': () => import('./parts/hairstyle/hairstyle-15.js'),
  'robot-eyes-01': () => import('./parts/robot-eyes/robot-eyes-01.js'),
  'robot-eyes-02': () => import('./parts/robot-eyes/robot-eyes-02.js'),
  'robot-eyes-03': () => import('./parts/robot-eyes/robot-eyes-03.js'),
  'robot-eyes-04': () => import('./parts/robot-eyes/robot-eyes-04.js'),
  'robot-eyes-05': () => import('./parts/robot-eyes/robot-eyes-05.js'),
  'robot-eyes-06': () => import('./parts/robot-eyes/robot-eyes-06.js'),
  'robot-eyes-07': () => import('./parts/robot-eyes/robot-eyes-07.js'),
  'robot-eyes-08': () => import('./parts/robot-eyes/robot-eyes-08.js'),
  'robot-eyes-09': () => import('./parts/robot-eyes/robot-eyes-09.js'),
  'robot-eyes-10': () => import('./parts/robot-eyes/robot-eyes-10.js'),
  'robot-eyes-11': () => import('./parts/robot-eyes/robot-eyes-11.js'),
  'nose-01': () => import('./parts/nose/nose-01.js'),
  'nose-02': () => import('./parts/nose/nose-02.js'),
  'nose-03': () => import('./parts/nose/nose-03.js'),
  'nose-04': () => import('./parts/nose/nose-04.js'),
  'nose-05': () => import('./parts/nose/nose-05.js'),
  'nose-06': () => import('./parts/nose/nose-06.js'),
  'nose-07': () => import('./parts/nose/nose-07.js'),
  'nose-08': () => import('./parts/nose/nose-08.js'),
  'nose-09': () => import('./parts/nose/nose-09.js'),
  'mouth-01': () => import('./parts/mouth/mouth-01.js'),
  'mouth-02': () => import('./parts/mouth/mouth-02.js'),
  'mouth-03': () => import('./parts/mouth/mouth-03.js'),
  'mouth-04': () => import('./parts/mouth/mouth-04.js'),
  'mouth-05': () => import('./parts/mouth/mouth-05.js'),
  'mouth-06': () => import('./parts/mouth/mouth-06.js'),
  'mouth-07': () => import('./parts/mouth/mouth-07.js'),
  'mouth-08': () => import('./parts/mouth/mouth-08.js'),
  'mouth-09': () => import('./parts/mouth/mouth-09.js'),
  'mouth-10': () => import('./parts/mouth/mouth-10.js'),
  'mouth-11': () => import('./parts/mouth/mouth-11.js'),
  'ears-01': () => import('./parts/ears/ears-01.js'),
  'ears-02': () => import('./parts/ears/ears-02.js'),
  'ears-03': () => import('./parts/ears/ears-03.js'),
  'ears-04': () => import('./parts/ears/ears-04.js'),
  'ears-05': () => import('./parts/ears/ears-05.js'),
  'ears-06': () => import('./parts/ears/ears-06.js'),
  'ears-07': () => import('./parts/ears/ears-07.js'),
  'ears-08': () => import('./parts/ears/ears-08.js'),
  'ears-09': () => import('./parts/ears/ears-09.js'),
  'ears-10': () => import('./parts/ears/ears-10.js'),
  'ears-11': () => import('./parts/ears/ears-11.js'),
};

const SLOT_KEYS = [
  ['legs', 'legs'], ['torso', 'torso'], ['arms', 'arms'], ['headShell', 'head-shell'],
  ['antennae', 'antennae'], ['hairstyle', 'hairstyle'], ['robotEyes', 'robot-eyes'],
  ['nose', 'nose'], ['mouth', 'mouth'], ['ears', 'ears'],
] as const satisfies readonly (readonly [keyof HashvatarSelection['components'], ModelSlotId])[];

/** Load only the built-in component factories selected by this recipe. */
export async function loadHashvatarModels(selection: HashvatarSelection): Promise<LoadedHashvatarModels> {
  const entries = await Promise.all(SLOT_KEYS.map(async ([selectionKey, slot]) => {
    const id = selection.components[selectionKey];
    if (!id.startsWith(`${slot}-`)) throw new RangeError(`Model ID ${id} does not belong to slot ${slot}.`);
    const load = loaders[id];
    if (!load) throw new RangeError(`Unknown bundled Hashvatar model ID: ${id}`);
    const variantIndex = Number(id.slice(id.lastIndexOf('-') + 1)) - 1;
    const module = await load();
    return [slot, Object.assign((materials: PocketPalMaterials) => {
      const group = module.create(materials);
      group.userData.componentId = id;
      group.userData.variantIndex = variantIndex;
      return group;
    }, { componentId: id })] as const;
  }));
  return Object.freeze(Object.fromEntries(entries)) as unknown as LoadedHashvatarModels;
}
