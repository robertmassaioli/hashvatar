import * as THREE from 'three';
import { createWorldEnvironment, WORLD_PALETTES } from '../runtime.js';
import type { MeshvatarWorldOptions } from '../types.js';
import { addBackdropPanel, addBox, addContactShadow, addCylinder, addGround, addSphere, addTorus } from '../geometry.js';

export function createMeshvatarWorld(options: MeshvatarWorldOptions = {}) {
  return createWorldEnvironment('orbital-dusk', options, WORLD_PALETTES['orbital-dusk'], (world) => {
    addGround(world);
    world.addHemisphereLight(1.35);
    world.addDirectionalLight('keyLight', 2.2, [-2.2, 3.5, 2.7]);
    world.addDirectionalLight('fillLight', 1.5, [2.5, 1.6, 1.5]);
    world.addDirectionalLight('rimLight', 2.4, [0.5, 2.6, -2.5]);

    addBackdropPanel(world, [4.3, 2.9, 0.12], 'panel', [0, 1.05, -2.1]);
    addSphere(world, 0.5, 'accent', [1.27, 1.65, -2.7]);
    const planetRing = addTorus(world, 0.72, 0.025, 'glow', [1.27, 1.65, -2.7], [0.35, 0.12, 0.15]);
    planetRing.scale.set(1, 0.36, 1);
    addCylinder(world, 0.76, 0.84, 0.09, 12, 'platform', [0, -0.05, 0]);
    addTorus(world, 0.8, 0.014, 'trim', [0, 0.001, 0], [Math.PI / 2, 0, 0]);

    const ridgeLeft = addCylinder(world, 0.23, 0.56, 0.4, 7, 'trim', [-1.32, 0.18, -1.08]);
    ridgeLeft.rotation.z = -0.12;
    const ridgeRight = addCylinder(world, 0.2, 0.48, 0.32, 8, 'trim', [1.32, 0.12, -1.2]);
    ridgeRight.rotation.z = 0.1;
    for (let index = 0; index < 12; index += 1) {
      const angle = (index / 12) * Math.PI * 2;
      addSphere(world, 0.025, 'glow', [Math.cos(angle) * 0.69, -0.012, Math.sin(angle) * 0.69]);
    }
    const starPositions = new Float32Array(60);
    for (let index = 0; index < 20; index += 1) {
      starPositions[index * 3] = Math.sin(index * 17.1) * 2;
      starPositions[index * 3 + 1] = 0.7 + ((index * 7) % 19) / 10;
      starPositions[index * 3 + 2] = -2.45;
    }
    const starGeometry = new THREE.BufferGeometry();
    starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const stars = new THREE.Points(starGeometry, new THREE.PointsMaterial({ color: '#fff1c8', size: 0.035, sizeAttenuation: true }));
    world.group.add(stars);
    addBox(world, [0.09, 0.025, 0.09], 'glow', [-0.48, -0.012, 0.49]);
    addBox(world, [0.09, 0.025, 0.09], 'glow', [0.48, -0.012, 0.49]);
    addContactShadow(world, 0.77, 0.31);
  });
}
