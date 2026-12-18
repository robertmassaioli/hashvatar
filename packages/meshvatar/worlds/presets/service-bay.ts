import * as THREE from 'three';
import { createWorldEnvironment, WORLD_PALETTES } from '../runtime.js';
import type { WorldBuilder } from '../runtime.js';
import type { MeshvatarWorldOptions } from '../types.js';
import { addBox, addContactShadow, addGround, addTintedMesh, DECK_HEIGHT, FLOOR_HEIGHT } from '../geometry.js';

const WALL_HEIGHT = 3.4;
const WALL_CENTER = FLOOR_HEIGHT + WALL_HEIGHT / 2;

function addServiceWall(world: WorldBuilder, distance: number, yaw: number, width = 7.6, scale = 1) {
  const wall = new THREE.Group();
  wall.position.set(-Math.sin(yaw) * distance, 0, -Math.cos(yaw) * distance);
  wall.rotation.y = yaw;
  wall.scale.set(scale, 1, scale);
  world.group.add(wall);
  const set = { ...world, group: wall };

  addTintedMesh(set, new THREE.BoxGeometry(width, WALL_HEIGHT, 0.24), 'trim', [0, WALL_CENTER, 0]);
  addBox(set, [2.5, 1.96, 0.14], 'platform', [0, 0.87, 0.15]);
  addBox(set, [2.26, 1.80, 0.055], 'trim', [0, 0.86, 0.24]);
  addBox(set, [2.16, 1.71, 0.04], 'panel', [0, 0.88, 0.27]);
  addBox(set, [2.10, 1.65, 0.025], 'trim', [0, 0.88, 0.30]);
  addBox(set, [2.15, 0.034, 0.055], 'platform', [0, 0.094, 0.34]);
  addBox(set, [2.68, 0.18, 0.28], 'panel', [0, 1.86, 0.29]);
  addBox(set, [0.56, 0.125, 0.055], 'panel', [0, 1.55, 0.335]);
  for (let index = -2; index <= 2; index += 1) {
    addBox(set, [0.026, 0.011, 0.012], index === -2 ? 'glow' : 'accent', [index * 0.063, 1.55, 0.373]);
  }

  for (const side of [-1, 1]) {
    const frame = addBox(set, [0.29, 1.97, 0.34], 'panel', [side * 1.16, 0.88, 0.32]);
    frame.rotation.z = -side * 0.07;
    const channel = addBox(set, [0.079, 0.93, 0.035], 'accent', [side * 1.21, 1.24, 0.502]);
    channel.rotation.z = frame.rotation.z;
    const lamp = addBox(set, [0.025, 0.80, 0.025], 'glow', [side * 1.21, 1.25, 0.525]);
    lamp.rotation.z = frame.rotation.z;
    addBox(set, [0.38, 1.78, 0.17], 'panel', [side * 1.62, 0.80, 0.24]);
    addBox(set, [0.37, 0.028, 0.07], 'glow', [side * 1.62, 1.68, 0.34]);
    for (let row = 0; row < 5; row += 1) {
      addBox(set, [0.37, 0.018, 0.03], 'trim', [side * 1.62, 0.46 + row * 0.068, 0.34]);
    }
    addBox(set, [0.62, 0.39, 0.53], 'trim', [side * 1.54, 0.11, 0.57]);
    addBox(set, [0.54, 0.31, 0.055], 'panel', [side * 1.54, 0.105, 0.842]);
    addBox(set, [0.22, 0.020, 0.018], 'glow', [side * 1.54, 0.17, 0.875]);
  }
}

export function createMeshvatarWorld(options: MeshvatarWorldOptions = {}) {
  return createWorldEnvironment('service-bay', options, WORLD_PALETTES['service-bay'], (world) => {
    addGround(world);
    world.addHemisphereLight(0.90);
    world.addDirectionalLight('keyLight', 2.0, [-1.8, 2.5, 3.2]);
    world.addDirectionalLight('fillLight', 0.60, [2.8, 1.3, 1.6]);
    world.addDirectionalLight('rimLight', 1.0, [1, 2.1, -2.8]);
    addServiceWall(world, 3.24, 0);
    addServiceWall(world, 4.45, Math.PI);
    addServiceWall(world, 3.53, -Math.PI / 4, 5.8, 0.63);
    addServiceWall(world, 3.53, 3 * Math.PI / 4, 5.8, 0.69);
    for (const side of [-1, 1]) {
      addTintedMesh(world, new THREE.BoxGeometry(0.28, WALL_HEIGHT, 8.2), 'trim', [side * 3.75, WALL_CENTER, 0.62]);
      for (const z of [-2.45, -1.22, 0, 1.22, 2.45, 3.65]) {
        addBox(world, [0.04, WALL_HEIGHT, 0.035], 'panel', [side * 3.60, WALL_CENTER, z]);
      }
    }

    addBox(world, [1.46, 0.085, 1.48], 'trim', [0, FLOOR_HEIGHT + 0.0425, 0]);
    addBox(world, [1.35, 0.024, 1.38], 'platform', [0, DECK_HEIGHT - 0.012, 0]);
    for (const side of [-1, 1]) {
      addBox(world, [0.085, 0.04, 1.49], 'trim', [side * 0.76, -0.055, 0]);
      addBox(world, [0.022, 0.011, 1.42], 'accent', [side * 0.777, -0.034, 0]);
      for (let index = 0; index < 3; index += 1) {
        const warning = addBox(world, [0.035, 0.006, 0.13], 'accent', [side * (0.49 + index * 0.071), DECK_HEIGHT + 0.003, 0.60]);
        warning.rotation.y = -side * 0.49;
      }
    }
    addContactShadow(world, 0.78, 0.53, [0.1, DECK_HEIGHT + 0.002, 0.045], 0.72);
  });
}
