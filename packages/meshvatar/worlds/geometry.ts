import * as THREE from 'three';
import type { WorldBuilder, WorldMaterialRole } from './runtime.js';

export function addMesh(builder: WorldBuilder, geometry: THREE.BufferGeometry, role: WorldMaterialRole, position: THREE.Vector3Tuple, materialOptions: THREE.MeshStandardMaterialParameters = {}): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, builder.material(role, materialOptions));
  mesh.position.fromArray(position);
  mesh.receiveShadow = true;
  builder.group.add(mesh);
  return mesh;
}

export function addBox(builder: WorldBuilder, size: THREE.Vector3Tuple, role: WorldMaterialRole, position: THREE.Vector3Tuple, materialOptions: THREE.MeshStandardMaterialParameters = {}): THREE.Mesh {
  return addMesh(builder, new THREE.BoxGeometry(...size), role, position, materialOptions);
}

export function addCylinder(builder: WorldBuilder, radiusTop: number, radiusBottom: number, height: number, segments: number, role: WorldMaterialRole, position: THREE.Vector3Tuple, materialOptions: THREE.MeshStandardMaterialParameters = {}): THREE.Mesh {
  return addMesh(builder, new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments), role, position, materialOptions);
}

export function addSphere(builder: WorldBuilder, radius: number, role: WorldMaterialRole, position: THREE.Vector3Tuple, materialOptions: THREE.MeshStandardMaterialParameters = {}): THREE.Mesh {
  return addMesh(builder, new THREE.SphereGeometry(radius, 24, 16), role, position, materialOptions);
}

export function addTorus(builder: WorldBuilder, radius: number, tube: number, role: WorldMaterialRole, position: THREE.Vector3Tuple, rotation: THREE.Vector3Tuple = [0, 0, 0]): THREE.Mesh {
  const mesh = addMesh(builder, new THREE.TorusGeometry(radius, tube, 8, 72), role, position);
  mesh.rotation.set(...rotation);
  return mesh;
}

export function addGround(builder: WorldBuilder, size = 12): THREE.Mesh {
  const ground = addMesh(builder, new THREE.PlaneGeometry(size, size), 'ground', [0, -0.13, 0]);
  ground.rotation.x = -Math.PI / 2;
  return ground;
}

export function addContactShadow(builder: WorldBuilder, width = 0.7, depth = 0.27): THREE.Mesh {
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.5, 48),
    builder.material('shadow', { transparent: true, opacity: 0.2, depthWrite: false, roughness: 1, metalness: 0 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.set(width, depth, 1);
  shadow.position.set(0, -0.01, 0.01);
  builder.group.add(shadow);
  return shadow;
}

export function addBackdropPanel(builder: WorldBuilder, size: THREE.Vector3Tuple, role: WorldMaterialRole, position: THREE.Vector3Tuple): THREE.Mesh {
  return addBox(builder, size, role, position, { roughness: 0.92, metalness: 0 });
}

export function addTube(builder: WorldBuilder, points: THREE.Vector3Tuple[], radius: number, role: WorldMaterialRole): THREE.Mesh {
  const curve = new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)));
  return addMesh(builder, new THREE.TubeGeometry(curve, 28, radius, 8, false), role, [0, 0, 0]);
}
