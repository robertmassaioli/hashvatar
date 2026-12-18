import * as THREE from 'three';
import { createWorldEnvironment, WORLD_PALETTES } from '../runtime.js';
import type { WorldBuilder, WorldMaterialRole } from '../runtime.js';
import type { MeshvatarWorldOptions } from '../types.js';
import { addContactShadow, addDeck, addGround, addMesh, addRidgeRing, addRockField, addSky, addTintedMesh, addTorus, DECK_HEIGHT } from '../geometry.js';

const STONE_DEPTH = 0.058;
const SALT_FLOOR = DECK_HEIGHT - STONE_DEPTH;

function addMesa(world: WorldBuilder, position: [number, number], size: THREE.Vector3Tuple, rotation: number, role: WorldMaterialRole) {
  const [width, height, depth] = size;
  const geometry = new THREE.CylinderGeometry(0.72, 1, height, 7);
  const mesa = addMesh(world, geometry, role, [position[0], SALT_FLOOR + height / 2, position[1]], { flatShading: true });
  mesa.scale.set(width, 1, depth);
  mesa.rotation.y = rotation;
}

export function createMeshvatarWorld(options: MeshvatarWorldOptions = {}) {
  return createWorldEnvironment('salt-flats', options, WORLD_PALETTES['salt-flats'], (world) => {
    addSky(world, [-0.55, 0.18, -1]);
    addGround(world, SALT_FLOOR);
    world.addHemisphereLight(1.28);
    world.addDirectionalLight('keyLight', 2.18, [-3.7, 1.8, 1.9]);
    world.addDirectionalLight('fillLight', 0.73, [2.5, 1.65, 2.4]);
    world.addDirectionalLight('rimLight', 0.64, [-2.9, 2.0, -3.8]);

    addTintedMesh(world, new THREE.SphereGeometry(0.44, 28, 16), 'glow', [-2.42, 2.04, -9.9]);
    addRidgeRing(world, 11.4, [0.94, 1.06, 0.68, 0.89, 1.33, 1.03, 1.37, 0.75, 1.19, 1.46, 0.89, 1.15, 1.34, 1.43, 0.91, 1.05], 'panel');
    addMesa(world, [-2.26, -4.42], [1.27, 0.92, 0.68], 0.32, 'accent');
    addMesa(world, [-3.45, -4.87], [1.49, 0.78, 0.91], -0.39, 'panel');
    addMesa(world, [2.62, -4.68], [1.32, 0.55, 0.85], 0.20, 'panel');
    addMesa(world, [3.56, -5.78], [1.55, 1.24, 1.08], -0.17, 'accent');
    addMesa(world, [-4.12, 2.91], [1.39, 0.77, 1.03], 0.18, 'panel');
    addMesa(world, [2.75, 4.37], [1.37, 0.96, 0.97], 0.25, 'accent');
    addMesa(world, [3.95, 0.46], [1.23, 0.71, 0.76], 0.7, 'panel');
    addRockField(world, 27, 'accent', 1.03, 5.0, 0.065, SALT_FLOOR);
    addRockField(world, 15, 'panel', 1.12, 5.6, 0.039, SALT_FLOOR);

    addDeck(world, 0.84, 8, STONE_DEPTH, 0.025, 'platform');
    addTorus(world, 0.714, 0.0028, 'trim', [0, DECK_HEIGHT + 0.002, 0]);
    addContactShadow(world, 1.05, 0.40, [0.24, DECK_HEIGHT + 0.002, -0.055], 0.53).rotateZ(-0.14);
    addContactShadow(world, 0.57, 0.41, [0.02, DECK_HEIGHT + 0.003, 0.05], 0.54);
  });
}
