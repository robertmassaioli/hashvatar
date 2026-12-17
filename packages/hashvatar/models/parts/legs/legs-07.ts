import asset from '../../generated/legs-07.js';
import { createComponentFromAsset } from '../../runtime.js';
import type { HashvatarMaterials } from '../../types.js';

export const create = (materials: HashvatarMaterials) => createComponentFromAsset(asset, materials, 'legs-07', 6);
