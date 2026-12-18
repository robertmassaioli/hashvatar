import * as THREE from 'three';
import { createWorldEnvironment, WORLD_PALETTES } from '../runtime.js';
import type { MeshvatarWorldOptions } from '../types.js';
import { addBackdropPanel, addContactShadow, addCylinder, addGround, addSphere, addTorus, addTube } from '../geometry.js';

export function createMeshvatarWorld(options: MeshvatarWorldOptions = {}) {
  return createWorldEnvironment('tidal-observatory', options, WORLD_PALETTES['tidal-observatory'], (world) => {
    addGround(world);
    world.addHemisphereLight(1.9);
    world.addDirectionalLight('keyLight', 2.45, [-2.6, 3.3, 2.7]);
    world.addDirectionalLight('fillLight', 1.45, [2.4, 1.8, 1.2]);
    world.addDirectionalLight('rimLight', 1.6, [0.1, 2.8, -2.6]);

    addBackdropPanel(world, [4.4, 2.8, 0.12], 'panel', [0, 1.03, -2]);
    const arch = addTorus(world, 0.93, 0.045, 'trim', [0, 0.66, -1.38]);
    arch.scale.set(1.06, 1, 1);
    addCylinder(world, 0.75, 0.8, 0.09, 48, 'platform', [0, -0.05, 0]);
    addTorus(world, 0.78, 0.016, 'glow', [0, -0.004, 0], [Math.PI / 2, 0, 0]);

    addTube(world, [[-1.05, -0.02, -0.62], [-1.28, 0.3, -0.76], [-1.05, 0.62, -0.82], [-1.2, 0.95, -0.9]], 0.035, 'accent');
    addTube(world, [[1.06, -0.02, -0.7], [1.28, 0.28, -0.8], [1.07, 0.58, -0.91], [1.19, 0.9, -0.97]], 0.035, 'accent');
    addTube(world, [[-1.38, -0.03, -0.75], [-1.55, 0.25, -0.82], [-1.42, 0.46, -0.9]], 0.025, 'glow');
    addTube(world, [[1.35, -0.03, -0.77], [1.52, 0.23, -0.85], [1.42, 0.48, -0.93]], 0.025, 'glow');
    for (let index = 0; index < 9; index += 1) {
      const x = Math.sin(index * 3.5) * 1.7;
      const y = 0.22 + ((index * 13) % 17) / 12;
      addSphere(world, 0.022 + (index % 3) * 0.008, index % 2 ? 'glow' : 'trim', [x, y, -1.4 - (index % 3) * 0.2], { transparent: true, opacity: 0.74 });
    }
    const haze = addBackdropPanel(world, [4.25, 1.65, 0.02], 'glow', [0, 1.25, -1.91]);
    (haze.material as THREE.MeshStandardMaterial).transparent = true;
    (haze.material as THREE.MeshStandardMaterial).opacity = 0.08;
    addContactShadow(world, 0.75, 0.29);
  });
}
