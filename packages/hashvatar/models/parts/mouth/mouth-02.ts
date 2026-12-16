import asset from '../../generated/mouth-02.js';
import { createComponentFromAsset } from '../../runtime.js';
import type { PocketPalMaterials } from '../../types.js';

export const create = (materials: PocketPalMaterials) => createComponentFromAsset(asset, materials, 'mouth-02', 1);
