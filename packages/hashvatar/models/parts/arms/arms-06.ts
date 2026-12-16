import asset from '../../generated/arms-06.js';
import { createComponentFromAsset } from '../../runtime.js';
import type { PocketPalMaterials } from '../../types.js';

export const create = (materials: PocketPalMaterials) => createComponentFromAsset(asset, materials, 'arms-06', 5);
