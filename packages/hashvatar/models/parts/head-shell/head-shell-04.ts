import asset from '../../generated/head-shell-04.js';
import { createComponentFromAsset } from '../../runtime.js';
import type { HashvatarMaterials } from '../../types.js';

export const create = (materials: HashvatarMaterials) => createComponentFromAsset(asset, materials, 'head-shell-04', 3);
