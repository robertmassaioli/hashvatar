import asset from '../../generated/antennae-08.js';
import { createComponentFromAsset } from '../../runtime.js';
import type { PocketPalMaterials } from '../../types.js';

export const create = (materials: PocketPalMaterials) => createComponentFromAsset(asset, materials, 'antennae-08', 7);
