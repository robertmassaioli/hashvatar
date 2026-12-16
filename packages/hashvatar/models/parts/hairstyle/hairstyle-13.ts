import asset from '../../generated/hairstyle-13.js';
import { createComponentFromAsset } from '../../runtime.js';
import type { PocketPalMaterials } from '../../types.js';

export const create = (materials: PocketPalMaterials) => createComponentFromAsset(asset, materials, 'hairstyle-13', 12);
