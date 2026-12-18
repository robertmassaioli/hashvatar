import * as THREE from 'three';
import { createWorldEnvironment, WORLD_PALETTES } from '../runtime.js';
import type { WorldBuilder } from '../runtime.js';
import type { MeshvatarWorldOptions } from '../types.js';
import { addBox, addContactShadow, addDeck, addGround, addMesh, addPoints, addRidgeRing, addRockField, addSky, addTube, DECK_HEIGHT, FLOOR_HEIGHT, placeMesh } from '../geometry.js';

function addArch(world: WorldBuilder, z: number) {
  const points: THREE.Vector3Tuple[] = [];
  for (let step = 0; step <= 24; step += 1) {
    const angle = step / 24 * Math.PI;
    points.push([Math.cos(angle) * 1.48, 0.08 + Math.sin(angle) * 1.63, z]);
  }
  addTube(world, points, 0.042, 'trim');
  addTube(world, points.map(([x, y, depth]) => [x * 1.033, y * 1.025, depth - 0.065]), 0.032, 'platform');
  for (const side of [-1, 1]) {
    addBox(world, [0.055, 0.40, 0.071], 'trim', [side * 1.48, 0.082, z]);
    addBox(world, [0.20, 0.091, 0.19], 'trim', [side * 1.48, FLOOR_HEIGHT + 0.045, z]);
  }
}

function addKelp(world: WorldBuilder, x: number, z: number, height: number, lean: number) {
  const stem: THREE.Vector3Tuple[] = [
    [x, FLOOR_HEIGHT, z],
    [x + lean * 0.31, FLOOR_HEIGHT + height * 0.35, z + 0.03],
    [x + lean * 0.69, FLOOR_HEIGHT + height * 0.68, z + 0.055],
    [x + lean, FLOOR_HEIGHT + height, z + 0.04],
  ];
  addTube(world, stem, 0.012, 'trim');
  for (let index = 0; index < 6; index += 1) {
    const step = 0.27 + index * 0.115;
    const direction = new THREE.Vector3((index % 2 === 0 ? 1 : -1) * 0.67 + lean * 0.34, 0.54, index % 2 === 0 ? 0.27 : -0.28);
    const length = height * (0.35 - index * 0.021);
    const base = new THREE.Vector3(x + lean * step, FLOOR_HEIGHT + height * step, z + 0.02);
    const center = base.addScaledVector(direction, length * 0.48);
    const leaf = addMesh(world, new THREE.SphereGeometry(1, 8, 5), index % 3 === 1 ? 'trim' : 'accent', center.toArray());
    leaf.scale.set(length * 0.19, length * 0.55, length * 0.115);
    leaf.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  }
}

function addCaustics(world: WorldBuilder) {
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    uniforms: { tint: { value: world.color('glow') } },
    vertexShader: /* glsl */ `
      varying vec2 modelPosition;
      void main() {
        modelPosition = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 modelPosition;
      uniform vec3 tint;
      void main() {
        vec2 p = modelPosition * 12.0;
        float ripple = sin(p.x + sin(p.y * 0.68)) + sin(p.x * 0.32 - p.y * 0.79) + sin(p.x * 0.21 + p.y * 1.17);
        float light = pow(smoothstep(0.88, 2.8, ripple), 1.5);
        float fade = 1.0 - smoothstep(0.3, 0.84, length(modelPosition));
        gl_FragColor = vec4(tint, light * fade * 0.19);
        #include <colorspace_fragment>
      }
    `,
  });
  const caustics = placeMesh(world, new THREE.CircleGeometry(0.88, 8), material, [0, DECK_HEIGHT + 0.001, 0]);
  caustics.rotation.set(-Math.PI / 2, 0, Math.PI / 8);
}

export function createMeshvatarWorld(options: MeshvatarWorldOptions = {}) {
  return createWorldEnvironment('tidal-observatory', options, WORLD_PALETTES['tidal-observatory'], (world) => {
    addSky(world, [-0.4, 0.38, -1]);
    addGround(world);
    world.addHemisphereLight(0.94);
    world.addDirectionalLight('keyLight', 1.94, [-2.8, 3.75, 2.0]);
    world.addDirectionalLight('fillLight', 0.55, [2.4, 2.0, 1.6]);
    world.addDirectionalLight('rimLight', 1.14, [0.7, 2.6, -2.7]);

    addRidgeRing(world, 9.2, [0.44, 0.57, 1.10, 0.78, 0.89, 0.78, 1.02, 0.41, 0.65, 0.90, 0.47, 1.12, 0.74, 0.62, 0.54, 0.49], 'panel');
    addArch(world, -2.65);
    addArch(world, 3.82);
    for (const [x, z, height, lean] of [
      [-1.17, -0.51, 0.61, 0.31], [-1.28, -0.65, 0.45, -0.10], [-1.04, -0.77, 0.43, 0.21],
      [1.22, -0.86, 0.68, -0.29], [1.38, -0.97, 0.48, 0.14], [1.19, -1.03, 0.46, -0.19],
      [-1.15, 0.71, 0.45, -0.16], [1.08, 0.84, 0.60, 0.25], [1.19, 0.93, 0.41, 0.07],
    ] as const) {
      addKelp(world, x, z, height, lean);
    }
    const particles: number[] = [];
    for (let index = 0; index < 70; index += 1) {
      const angle = index * 2.39996;
      const radius = 1.5 + (index * 19 % 89) * 0.061;
      particles.push(Math.sin(angle) * radius, 0.03 + (index * 31 % 89) * 0.027, Math.cos(angle) * radius);
    }
    addPoints(world, particles, 'glow', 0.017, 0.31);
    addRockField(world, 38, 'trim', 1.0, 5.0, 0.094);

    addDeck(world, 0.88, 8, 0.107, 0.024);
    for (const side of [-1, 1]) {
      for (const end of [-1, 1]) {
        const marker = addBox(world, [0.14, 0.005, 0.018], 'glow', [side * 0.58, DECK_HEIGHT + 0.002, end * 0.53]);
        marker.rotation.y = -side * end * Math.PI / 4;
      }
    }
    addCaustics(world);
    addContactShadow(world, 0.78, 0.48, [0.07, DECK_HEIGHT + 0.003, 0.055], 0.72);
  });
}
