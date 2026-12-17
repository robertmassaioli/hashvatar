import asset from '../../generated/antennae-11.js';
import { createComponentFromAsset } from '../../runtime.js';
import type { MeshvatarMaterials } from '../../types.js';

export const create = (materials: MeshvatarMaterials) => createComponentFromAsset(asset, materials, 'antennae-11', 10);
