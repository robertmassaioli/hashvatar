import asset from '../../generated/robot-eyes-09.js';
import { createComponentFromAsset } from '../../runtime.js';
import type { MeshvatarMaterials } from '../../types.js';

export const create = (materials: MeshvatarMaterials) => createComponentFromAsset(asset, materials, 'robot-eyes-09', 8);
