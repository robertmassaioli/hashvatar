import asset from '../../generated/robot-eyes-01.js';
import { createComponentFromAsset } from '../../runtime.js';
import type { MeshvatarMaterials } from '../../types.js';

export const create = (materials: MeshvatarMaterials) => createComponentFromAsset(asset, materials, 'robot-eyes-01', 0);
