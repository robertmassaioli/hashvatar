import * as THREE from 'three';
import type { WorldBuilder, WorldColorRole, WorldMaterialRole } from './runtime.js';

export const FLOOR_HEIGHT = -0.106;
export const DECK_HEIGHT = 0;
const QUARTER_TURN = Math.PI / 2;

export function placeMesh<M extends THREE.Material>(
  world: WorldBuilder, geometry: THREE.BufferGeometry, material: M, position: THREE.Vector3Tuple,
): THREE.Mesh<THREE.BufferGeometry, M> {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.fromArray(position);
  world.group.add(mesh);
  return mesh;
}

export function addMesh(world: WorldBuilder, geometry: THREE.BufferGeometry, role: WorldMaterialRole, position: THREE.Vector3Tuple, options?: THREE.MeshStandardMaterialParameters) {
  const mesh = placeMesh(world, geometry, world.material(role, options), position);
  mesh.receiveShadow = true;
  return mesh;
}

export function addBox(world: WorldBuilder, size: THREE.Vector3Tuple, role: WorldMaterialRole, position: THREE.Vector3Tuple, options?: THREE.MeshStandardMaterialParameters) {
  return addMesh(world, new THREE.BoxGeometry(...size), role, position, options);
}

export function addCylinder(world: WorldBuilder, top: number, bottom: number, height: number, sides: number, role: WorldMaterialRole, position: THREE.Vector3Tuple) {
  return addMesh(world, new THREE.CylinderGeometry(top, bottom, height, sides), role, position);
}

export function addTorus(world: WorldBuilder, radius: number, tube: number, role: WorldMaterialRole, position: THREE.Vector3Tuple, rotation: THREE.Vector3Tuple = [QUARTER_TURN, 0, 0], arc = Math.PI * 2) {
  const mesh = addMesh(world, new THREE.TorusGeometry(radius, tube, 6, 64, arc), role, position);
  mesh.rotation.fromArray(rotation);
  return mesh;
}

export function addTube(world: WorldBuilder, points: THREE.Vector3Tuple[], radius: number, role: WorldMaterialRole) {
  const curve = new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)));
  return addMesh(world, new THREE.TubeGeometry(curve, 24, radius, 6, false), role, [0, 0, 0]);
}

export function addTintedMesh(world: WorldBuilder, geometry: THREE.BufferGeometry, role: WorldColorRole, position: THREE.Vector3Tuple, options?: THREE.MeshBasicMaterialParameters) {
  const material = new THREE.MeshBasicMaterial({ toneMapped: false, ...options });
  material.color = world.color(role);
  return placeMesh(world, geometry, material, position);
}

const positionVertex = /* glsl */ `
  varying vec3 modelPosition;
  void main() {
    modelPosition = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export function addSky(world: WorldBuilder, glowDirection: THREE.Vector3Tuple) {
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    toneMapped: false,
    vertexShader: positionVertex,
    uniforms: {
      zenith: { value: world.color('background') },
      horizon: { value: world.color('horizon') },
      glow: { value: world.color('skyGlow') },
      glowDirection: { value: new THREE.Vector3(...glowDirection).normalize() },
    },
    fragmentShader: /* glsl */ `
      varying vec3 modelPosition;
      uniform vec3 zenith;
      uniform vec3 horizon;
      uniform vec3 glow;
      uniform vec3 glowDirection;
      void main() {
        vec3 direction = normalize(modelPosition);
        vec3 color = mix(horizon, zenith, smoothstep(-0.02, 0.34, direction.y));
        float spread = pow(max(dot(direction, glowDirection), 0.0), 12.0);
        gl_FragColor = vec4(mix(color, glow, spread * 0.85), 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
  const sky = placeMesh(world, new THREE.SphereGeometry(19, 32, 16), material, [0, 0.5, 0]);
  sky.renderOrder = -2;
}

export function addGround(world: WorldBuilder, height = FLOOR_HEIGHT) {
  const material = new THREE.ShaderMaterial({
    toneMapped: false,
    vertexShader: positionVertex,
    uniforms: {
      ground: { value: world.color('ground') },
      horizon: { value: world.color('horizon') },
    },
    fragmentShader: /* glsl */ `
      varying vec3 modelPosition;
      uniform vec3 ground;
      uniform vec3 horizon;
      void main() {
        float haze = smoothstep(2.0, 15.0, length(modelPosition.xy));
        gl_FragColor = vec4(mix(ground, horizon, haze * 0.44), 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
  const ground = placeMesh(world, new THREE.PlaneGeometry(40, 40), material, [0, height, 0]);
  ground.rotation.x = -QUARTER_TURN;
}

export function addDeck(world: WorldBuilder, radius: number, sides: number, depth: number, bevel: number, baseRole: WorldMaterialRole = 'trim') {
  const rotation = sides === 8 ? Math.PI / 8 : 0;
  const base = addCylinder(world, radius, radius, depth - bevel, sides, baseRole, [0, DECK_HEIGHT - (depth + bevel) / 2, 0]);
  const cap = addCylinder(world, radius - bevel, radius, bevel, sides, 'platform', [0, DECK_HEIGHT - bevel / 2, 0]);
  base.rotation.y = cap.rotation.y = rotation;
}

export function addContactShadow(world: WorldBuilder, width: number, depth: number, position: THREE.Vector3Tuple = [0, DECK_HEIGHT + 0.002, 0.05], opacity = 0.63) {
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    vertexShader: positionVertex,
    uniforms: {
      tint: { value: world.color('shadow') },
      strength: { value: opacity },
    },
    fragmentShader: /* glsl */ `
      varying vec3 modelPosition;
      uniform vec3 tint;
      uniform float strength;
      void main() {
        float radius = length(modelPosition.xy) * 2.0;
        gl_FragColor = vec4(tint, strength * pow(1.0 - smoothstep(0.05, 1.0, radius), 2.0));
        #include <colorspace_fragment>
      }
    `,
  });
  const shadow = placeMesh(world, new THREE.PlaneGeometry(1, 1), material, position);
  shadow.rotation.x = -QUARTER_TURN;
  shadow.scale.set(width, depth, 1);
  return shadow;
}

export function addRidgeRing(world: WorldBuilder, radius: number, heights: number[], role: WorldColorRole) {
  const vertices: number[] = [];
  const indices: number[] = [];
  for (const [index, height] of heights.entries()) {
    const angle = index / heights.length * Math.PI * 2;
    const x = Math.sin(angle) * radius;
    const z = -Math.cos(angle) * radius;
    vertices.push(x, FLOOR_HEIGHT, z, x, height, z);
    const next = ((index + 1) % heights.length) * 2;
    indices.push(index * 2, next, index * 2 + 1, next, next + 1, index * 2 + 1);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  return addTintedMesh(world, geometry, role, [0, 0, 0], { side: THREE.DoubleSide });
}

export function addPoints(world: WorldBuilder, positions: number[], role: WorldColorRole, size: number, opacity: number) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({ size, opacity, depthWrite: false, toneMapped: false, transparent: true });
  material.color = world.color(role);
  const points = new THREE.Points(geometry, material);
  world.group.add(points);
  return points;
}

export function addRockField(world: WorldBuilder, count: number, role: WorldMaterialRole, minimum: number, maximum: number, size: number, height = FLOOR_HEIGHT) {
  const rocks = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1), world.material(role, { flatShading: true }), count);
  const rock = new THREE.Object3D();
  for (let index = 0; index < count; index += 1) {
    const bearing = index * 2.39996;
    const distance = minimum + ((index * 37 % 103) / 103) * (maximum - minimum);
    const scale = size * (0.46 + (index * 13 % 29) / 29);
    rock.position.set(Math.cos(bearing) * distance, height + scale * 0.21, Math.sin(bearing) * distance);
    rock.rotation.set(index * 0.17, index * 2.05, index * 0.38);
    rock.scale.set(scale, scale * 0.48, scale * 0.71);
    rock.updateMatrix();
    rocks.setMatrixAt(index, rock.matrix);
  }
  world.group.add(rocks);
}
