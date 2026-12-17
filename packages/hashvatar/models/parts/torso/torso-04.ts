import asset from '../../generated/torso-04.js';
import { createComponentFromAsset } from '../../runtime.js';
import type { HashvatarMaterials } from '../../types.js';

export const create = (materials: HashvatarMaterials) => createComponentFromAsset(asset, materials, 'torso-04', 3);
