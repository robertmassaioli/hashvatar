import { createTorsoDesign } from '../../designs/torso-designs.js';
export const create = (materials: import('../../designs/types.js').PocketPalMaterials) => createTorsoDesign(materials, 10);
