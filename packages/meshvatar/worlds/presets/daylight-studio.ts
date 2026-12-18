import { createWorldEnvironment, WORLD_PALETTES } from '../runtime.js';
import type { MeshvatarWorldOptions } from '../types.js';
import { addBackdropPanel, addBox, addContactShadow, addCylinder, addGround, addTorus } from '../geometry.js';

export function createMeshvatarWorld(options: MeshvatarWorldOptions = {}) {
  return createWorldEnvironment('daylight-studio', options, WORLD_PALETTES['daylight-studio'], (world) => {
    addGround(world);
    world.addHemisphereLight(1.8);
    world.addDirectionalLight('keyLight', 2.7, [-2.4, 3.8, 3]);
    world.addDirectionalLight('fillLight', 1.1, [2.8, 2.2, 1]);
    world.addDirectionalLight('rimLight', 1.2, [0.2, 2.6, -2.8]);

    addBackdropPanel(world, [3.8, 2.8, 0.12], 'panel', [0, 1.05, -1.85]);
    addBackdropPanel(world, [0.18, 1.6, 0.2], 'trim', [-1.15, 0.72, -1.67]);
    addBackdropPanel(world, [0.18, 1.6, 0.2], 'trim', [1.15, 0.72, -1.67]);
    addCylinder(world, 0.82, 0.86, 0.1, 64, 'platform', [0, -0.055, 0]);
    addTorus(world, 0.82, 0.012, 'trim', [0, -0.023, 0], [Math.PI / 2, 0, 0]);
    addBox(world, [0.08, 0.08, 0.08], 'accent', [-0.7, 0.02, 0.36]);
    addBox(world, [0.08, 0.08, 0.08], 'accent', [0.7, 0.02, 0.36]);
    addContactShadow(world, 0.76, 0.3);
  });
}
