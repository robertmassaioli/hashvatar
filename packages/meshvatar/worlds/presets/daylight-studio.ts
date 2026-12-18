import * as THREE from 'three';
import { createWorldEnvironment, WORLD_PALETTES } from '../runtime.js';
import type { MeshvatarWorldOptions } from '../types.js';
import { addContactShadow, addDeck, addTorus, DECK_HEIGHT, FLOOR_HEIGHT, placeMesh } from '../geometry.js';

export function createMeshvatarWorld(options: MeshvatarWorldOptions = {}) {
  return createWorldEnvironment('daylight-studio', options, WORLD_PALETTES['daylight-studio'], (world) => {
    world.addHemisphereLight(1.14);
    world.addDirectionalLight('keyLight', 2.25, [-2.5, 3.6, 3]);
    world.addDirectionalLight('fillLight', 0.74, [2.8, 1.4, 2.4]);
    world.addDirectionalLight('rimLight', 0.78, [1, 2.8, -3]);

    const sweep = [new THREE.Vector2(0, FLOOR_HEIGHT), new THREE.Vector2(3.5, FLOOR_HEIGHT)];
    for (let segment = 1; segment <= 12; segment += 1) {
      const angle = segment / 12 * Math.PI / 2;
      sweep.push(new THREE.Vector2(3.5 + 1.8 * Math.sin(angle), FLOOR_HEIGHT + 1.8 * (1 - Math.cos(angle))));
    }
    sweep.push(new THREE.Vector2(5.3, 6));
    const cream = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      toneMapped: false,
      uniforms: {
        floorColor: { value: world.color('ground') },
        wallColor: { value: world.color('background') },
        lightColor: { value: world.color('skyGlow') },
      },
      vertexShader: /* glsl */ `
        varying vec3 modelPosition;
        void main() {
          modelPosition = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 modelPosition;
        uniform vec3 floorColor;
        uniform vec3 wallColor;
        uniform vec3 lightColor;
        void main() {
          float wall = smoothstep(0.1, 1.7, modelPosition.y);
          vec3 color = mix(floorColor, wallColor, wall);
          float light = exp(-dot(modelPosition + vec3(1.7, -1.8, 4.1), modelPosition + vec3(1.7, -1.8, 4.1)) * 0.095);
          gl_FragColor = vec4(mix(color, lightColor, 0.22 * light), 1.0);
          #include <colorspace_fragment>
        }
      `,
    });
    placeMesh(world, new THREE.LatheGeometry(sweep, 64), cream, [0, 0, 0]);

    addDeck(world, 0.89, 64, 0.105, 0.028, 'panel');
    addTorus(world, 0.823, 0.0027, 'trim', [0, DECK_HEIGHT + 0.001, 0]);
    addContactShadow(world, 2.27, 1.84, [0.19, FLOOR_HEIGHT + 0.003, 0.12], 0.26);
    addContactShadow(world, 0.77, 0.49, [0.045, DECK_HEIGHT + 0.002, 0.055], 0.66);
  });
}
