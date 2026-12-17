import asset from '../../generated/hairstyle-03.js';
import { createComponentFromAsset } from '../../runtime.js';
import type { HashvatarMaterials } from '../../types.js';

export const create = (materials: HashvatarMaterials) => createComponentFromAsset(asset, materials, 'hairstyle-03', 2);
