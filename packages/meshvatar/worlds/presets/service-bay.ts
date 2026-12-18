import { createWorldEnvironment, WORLD_PALETTES } from '../runtime.js';
import type { MeshvatarWorldOptions } from '../types.js';
import { addBackdropPanel, addBox, addContactShadow, addGround, addTorus } from '../geometry.js';

export function createMeshvatarWorld(options: MeshvatarWorldOptions = {}) {
  return createWorldEnvironment('service-bay', options, WORLD_PALETTES['service-bay'], (world) => {
    addGround(world);
    world.addHemisphereLight(1.45);
    world.addDirectionalLight('keyLight', 2.6, [-2.5, 3.5, 3]);
    world.addDirectionalLight('fillLight', 1.35, [2.5, 2.2, 1.4]);
    world.addPointLight('rimLight', 3.5, [0, 2.1, -1.45], 4);

    addBackdropPanel(world, [3.9, 2.6, 0.15], 'panel', [0, 1, -1.75]);
    addBackdropPanel(world, [0.1, 1.45, 0.07], 'glow', [-1.38, 0.9, -1.63]);
    addBackdropPanel(world, [0.1, 1.45, 0.07], 'glow', [1.38, 0.9, -1.63]);
    addBox(world, [0.16, 1.35, 0.18], 'trim', [-1.57, 0.65, -1.52]);
    addBox(world, [0.16, 1.35, 0.18], 'trim', [1.57, 0.65, -1.52]);
    addBox(world, [3.35, 0.16, 0.18], 'trim', [0, 1.36, -1.52]);

    addBox(world, [1.9, 0.09, 1.16], 'platform', [0, -0.05, 0]);
    addBox(world, [1.62, 0.015, 0.025], 'glow', [0, 0.004, 0.59]);
    addBox(world, [0.025, 0.015, 0.78], 'glow', [-0.96, 0.004, 0.06]);
    addBox(world, [0.025, 0.015, 0.78], 'glow', [0.96, 0.004, 0.06]);
    addTorus(world, 0.42, 0.018, 'trim', [0, 0.012, 0.2], [Math.PI / 2, 0, 0]);
    addContactShadow(world, 0.78, 0.31);
  });
}
