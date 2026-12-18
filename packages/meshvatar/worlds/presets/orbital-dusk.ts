import * as THREE from 'three';
import { createWorldEnvironment, WORLD_PALETTES } from '../runtime.js';
import type { WorldBuilder } from '../runtime.js';
import type { MeshvatarWorldOptions } from '../types.js';
import { addBox, addContactShadow, addCylinder, addDeck, addGround, addPoints, addRidgeRing, addRockField, addSky, addTintedMesh, addTorus, DECK_HEIGHT, FLOOR_HEIGHT, placeMesh } from '../geometry.js';

function addPlanet(world: WorldBuilder, position: THREE.Vector3Tuple, radius: number) {
  const surface = new THREE.ShaderMaterial({
    toneMapped: false,
    uniforms: {
      bright: { value: world.color('glow') },
      shadow: { value: world.color('shadow') },
    },
    vertexShader: /* glsl */ `
      varying vec3 surfacePoint;
      void main() {
        surfacePoint = normal;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 surfacePoint;
      uniform vec3 bright;
      uniform vec3 shadow;
      void main() {
        vec3 direction = normalize(surfacePoint);
        float phase = smoothstep(-0.08, 0.45, dot(direction, normalize(vec3(-0.64, 0.77, 0.42))));
        float latitude = dot(direction, vec3(-0.22, 0.91, -0.35));
        float bands = 0.92 + 0.035 * sin(latitude * 63.0 + sin(direction.x * 7.0)) + 0.045 * sin(latitude * 22.0);
        gl_FragColor = vec4(mix(shadow, bright * bands, phase), 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
  placeMesh(world, new THREE.SphereGeometry(radius, 40, 28), surface, position);
  for (const [inner, outer, opacity] of [[1.12, 1.21, 0.31], [1.24, 1.32, 0.24], [1.36, 1.42, 0.34], [1.47, 1.50, 0.23]] as const) {
    const ring = addTintedMesh(world, new THREE.RingGeometry(radius * inner, radius * outer, 72), 'glow', position, {
      side: THREE.DoubleSide, transparent: true, depthWrite: false, opacity,
    });
    ring.rotation.set(1.09, -0.13, 0.46, 'ZYX');
  }
}

export function createMeshvatarWorld(options: MeshvatarWorldOptions = {}) {
  return createWorldEnvironment('orbital-dusk', options, WORLD_PALETTES['orbital-dusk'], (world) => {
    addSky(world, [-0.35, 0.15, -1]);
    addGround(world);
    world.addHemisphereLight(0.91);
    world.addDirectionalLight('keyLight', 2.25, [-2.1, 3.0, 3.2]);
    world.addDirectionalLight('fillLight', 0.65, [2.7, 1.3, 1.6]);
    world.addDirectionalLight('rimLight', 1.38, [0.9, 2.3, -2.9]);

    addRidgeRing(world, 10.7, [0.75, 1.03, 0.83, 1.48, 1.55, 0.95, 1.31, 1.03, 1.41, 1.65, 0.91, 1.16, 0.72, 1.07, 1.68, 1.38], 'panel');
    addRidgeRing(world, 7.3, [0.29, 0.56, 0.46, 0.75, 0.31, 0.43, 0.67, 0.26, 0.62, 0.43, 0.37, 0.72, 0.62, 0.22, 0.79, 0.62], 'accent');
    addPlanet(world, [2.45, 1.65, -8.7], 0.82);

    const stars: number[] = [];
    for (let index = 0; index < 72; index += 1) {
      const angle = index * 2.39996;
      stars.push(Math.sin(angle) * 14, 0.95 + (index * 29 % 103) * 0.055, Math.cos(angle) * 14);
    }
    addPoints(world, stars, 'glow', 0.032, 0.39);
    addRockField(world, 30, 'panel', 1.25, 5.2, 0.119);

    addDeck(world, 0.84, 64, 0.107, 0.025);
    addTorus(world, 0.80, 0.003, 'panel', [0, DECK_HEIGHT + 0.003, 0]);
    for (let index = 0; index < 10; index += 1) {
      const angle = index / 10 * Math.PI * 2;
      const dash = addBox(world, [0.119, 0.003, 0.018], 'glow', [Math.sin(angle) * 0.774, DECK_HEIGHT + 0.003, Math.cos(angle) * 0.774]);
      dash.rotation.y = angle;
    }
    for (let index = 0; index < 4; index += 1) {
      addTorus(world, 1.1, 0.004, 'panel', [0, FLOOR_HEIGHT + 0.007, 0], [Math.PI / 2, 0, index * Math.PI / 2 + 0.17], 1.22);
    }
    for (const [x, z] of [[-0.99, -0.32], [0.99, -0.32], [-0.99, 0.40], [0.99, 0.40]] as const) {
      addCylinder(world, 0.042, 0.061, 0.1, 10, 'trim', [x, FLOOR_HEIGHT + 0.05, z]);
      addCylinder(world, 0.031, 0.041, 0.015, 10, 'glow', [x, FLOOR_HEIGHT + 0.108, z]);
    }
    addContactShadow(world, 0.84, 0.54, [0.085, DECK_HEIGHT + 0.002, 0.05], 0.75);
  });
}
