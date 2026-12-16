import asset from '../../generated/mouth-09.js';
import { createComponentFromAsset } from '../../runtime.js';
import type { PocketPalMaterials } from '../../types.js';

export const create = (materials: PocketPalMaterials) => createComponentFromAsset(asset, materials, 'mouth-09', 8);
