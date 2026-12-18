import { createWorldEnvironment, WORLD_PALETTES } from '../runtime.js';
import type { MeshvatarWorldOptions } from '../types.js';
import { addBackdropPanel, addBox, addContactShadow, addCylinder, addGround, addSphere } from '../geometry.js';

export function createMeshvatarWorld(options: MeshvatarWorldOptions = {}) {
  return createWorldEnvironment('salt-flats', options, WORLD_PALETTES['salt-flats'], (world) => {
    addGround(world);
    world.addHemisphereLight(1.9);
    world.addDirectionalLight('keyLight', 2.8, [-2.8, 3.7, 2.7]);
    world.addDirectionalLight('fillLight', 0.9, [2.6, 2, 1.2]);
    world.addDirectionalLight('rimLight', 1.6, [0.4, 2.7, -2.2]);

    addBackdropPanel(world, [4, 2.8, 0.12], 'panel', [0, 1.03, -2]);
    addSphere(world, 0.27, 'glow', [-1.38, 1.5, -2.45]);
    addCylinder(world, 0.37, 0.52, 1.1, 7, 'accent', [-1.22, 0.52, -1.45]);
    addCylinder(world, 0.3, 0.44, 0.82, 6, 'trim', [-1.65, 0.39, -1.6]);
    addCylinder(world, 0.3, 0.49, 0.96, 7, 'accent', [1.31, 0.45, -1.55]);
    addCylinder(world, 0.24, 0.38, 0.7, 6, 'trim', [1.7, 0.32, -1.62]);
    addCylinder(world, 0.82, 0.85, 0.075, 8, 'platform', [0, -0.05, 0]);
    addCylinder(world, 0.75, 0.75, 0.016, 8, 'trim', [0, -0.004, 0]);
    addBox(world, [0.32, 0.035, 0.18], 'panel', [-0.92, -0.09, 0.75]);
    addBox(world, [0.24, 0.025, 0.15], 'panel', [0.93, -0.095, 0.66]);
    addContactShadow(world, 0.78, 0.31);
  });
}
