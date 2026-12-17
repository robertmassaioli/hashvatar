import asset from '../../generated/nose-08.js';
import { createComponentFromAsset } from '../../runtime.js';
import type { MeshvatarMaterials } from '../../types.js';

export const create = (materials: MeshvatarMaterials) => createComponentFromAsset(asset, materials, 'nose-08', 7);
