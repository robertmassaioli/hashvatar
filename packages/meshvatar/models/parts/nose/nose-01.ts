import asset from '../../generated/nose-01.js';
import { createComponentFromAsset } from '../../runtime.js';
import type { MeshvatarMaterials } from '../../types.js';

export const create = (materials: MeshvatarMaterials) => createComponentFromAsset(asset, materials, 'nose-01', 0);
