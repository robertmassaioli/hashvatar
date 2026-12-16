import * as THREE from 'three';
import type { ComponentGroup, PocketPalMaterials, SocketProfile, SocketRole, Vec3 } from './types';

const sides = [['left', 1], ['right', -1]] as const;
const hipX = 0.075;
const shoulderX = 0.165;
const shoulderY = 0.280;
const neckY = 0.330;

const hipJoint = { id: 'joint-large-v1' as const, diameter: 0.048, opening: 0.052, depth: 0.018 };
const shoulderJoint = { id: 'joint-medium-v1' as const, diameter: 0.040, opening: 0.043, depth: 0.015 };
const neckJoint = { id: 'joint-small-v1' as const, diameter: 0.032 };

const unitSphere = new THREE.SphereGeometry(1, 16, 10);
const unitCylinder = new THREE.CylinderGeometry(1, 1, 1, 20);
const cornerSegments = 5;
const ringSize = 4 * (cornerSegments + 1);

function createSlot(slotId: string, rootAnchor: Vec3): ComponentGroup {
  const group = new THREE.Group();
  group.name = `Pocket Pal ${slotId}`;
  group.userData = { slotId, rootAnchor, sockets: {} };
  return group as ComponentGroup;
}

function addSocket(group: ComponentGroup, id: string, position: Vec3, profile: SocketProfile, role: SocketRole): void {
  group.userData.sockets[id] = { position, profile: profile.id, role };
}

function addMesh(parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, position: Vec3): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...position);
  parent.add(mesh);
  return mesh;
}

// Each cross-section is [height on Y, width, depth, corner radius, center Z].
function shellGeometry(sections: readonly (readonly [number, number, number, number, number?])[]): THREE.BufferGeometry {
  const vertices = [];
  const normals = [];
  const indices = [];
  const tangents = [];

  for (const [y, width, depth, radius, z = 0] of sections) {
    for (let corner = 0; corner < 4; corner += 1) {
      const start = corner * Math.PI / 2;
      const xCenter = Math.sign(Math.cos(start + Math.PI / 4)) * (width / 2 - radius);
      const zCenter = z + Math.sign(Math.sin(start + Math.PI / 4)) * (depth / 2 - radius);

      for (let step = 0; step <= cornerSegments; step += 1) {
        const angle = start + step * Math.PI / (2 * cornerSegments);
        vertices.push(xCenter + radius * Math.cos(angle), y, zCenter + radius * Math.sin(angle));
        if (tangents.length < ringSize) {
          tangents.push(new THREE.Vector3(-Math.sin(angle), 0, Math.cos(angle)));
        }
      }
    }
  }

  for (let section = 1; section < sections.length; section += 1) {
    const upper = section * ringSize;
    const lower = upper - ringSize;
    for (let point = 0; point < ringSize; point += 1) {
      const next = (point + 1) % ringSize;
      indices.push(lower + point, upper + point, lower + next);
      indices.push(lower + next, upper + point, upper + next);
    }
  }

  // The loft can change width and depth independently. Use its cross-section
  // tangents for even highlights across the flat sides and rounded corners.
  const alongShell = new THREE.Vector3();
  const previousPoint = new THREE.Vector3();
  for (let section = 0; section < sections.length; section += 1) {
    const atBottom = section === 0;
    const atTop = section === sections.length - 1;
    for (let point = 0; point < ringSize; point += 1) {
      if (atBottom || atTop) {
        normals.push(0, atBottom ? -1 : 1, 0);
      } else {
        previousPoint.fromArray(vertices, ((section - 1) * ringSize + point) * 3);
        alongShell.fromArray(vertices, ((section + 1) * ringSize + point) * 3);
        alongShell.sub(previousPoint).cross(tangents[point]!).normalize();
        normals.push(alongShell.x, alongShell.y, alongShell.z);
      }
    }
  }

  const bottomCenter = vertices.length / 3;
  const topCenter = bottomCenter + 1;
  const bottom = sections[0]!;
  const top = sections[sections.length - 1]!;
  vertices.push(0, bottom[0], bottom[4] ?? 0, 0, top[0], top[4] ?? 0);
  normals.push(0, -1, 0, 0, 1, 0);

  const topRing = (sections.length - 1) * ringSize;
  for (let point = 0; point < ringSize; point += 1) {
    const next = (point + 1) % ringSize;
    indices.push(bottomCenter, point, next);
    indices.push(topCenter, topRing + next, topRing + point);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setIndex(indices);
  return geometry;
}

function addShell(parent: THREE.Object3D, material: THREE.Material, position: Vec3, sections: readonly (readonly [number, number, number, number, number?])[]): THREE.Mesh {
  return addMesh(parent, shellGeometry(sections), material, position);
}

function addCase(parent: THREE.Object3D, material: THREE.Material, position: Vec3, [width, height, depth]: Vec3, corner: number, bevel: number): THREE.Mesh {
  const sections: [number, number, number, number, number?][] = [];
  for (let step = 0; step <= 3; step += 1) {
    const angle = step * Math.PI / 6;
    const y = -height / 2 + bevel * (1 - Math.cos(angle));
    const inset = bevel * (1 - Math.sin(angle));
    sections.push([y, width - 2 * inset, depth - 2 * inset, corner - inset]);
  }

  const topSections: [number, number, number, number][] = sections.map(([y, w, d, radius]) => [-y, w, d, radius]);
  topSections.reverse();
  return addShell(parent, material, position, sections.concat(topSections));
}

function addPlate(parent: THREE.Object3D, material: THREE.Material, position: Vec3, [width, height, depth]: Vec3, corner: number, bevel: number): THREE.Mesh {
  const plate = addCase(parent, material, position, [width, depth, height], corner, bevel);
  plate.rotation.x = Math.PI / 2;
  return plate;
}

function addBall(parent: THREE.Object3D, material: THREE.Material, position: Vec3, radius: number): THREE.Mesh {
  const ball = addMesh(parent, unitSphere, material, position);
  ball.scale.setScalar(radius);
  return ball;
}

function addCylinder(parent: THREE.Object3D, material: THREE.Material, position: Vec3, radius: number, height: number): THREE.Mesh {
  const cylinder = addMesh(parent, unitCylinder, material, position);
  cylinder.scale.set(radius, height, radius);
  return cylinder;
}

function addFastener(parent: THREE.Object3D, materials: PocketPalMaterials, position: Vec3, radius: number): void {
  addCylinder(parent, materials.charcoal, position, radius * 1.22, 0.005).rotation.x = Math.PI / 2;
  const [x, y, z] = position;
  addCylinder(parent, materials.brass, [x, y, z + 0.003], radius, 0.003).rotation.x = Math.PI / 2;
}

function addReceiver(parent: THREE.Object3D, materials: PocketPalMaterials, profile: SocketProfile & { opening: number; depth: number }, lip: number): void {
  const inner = profile.opening / 2;
  const outer = inner + lip;
  const depth = profile.depth;
  // Follow the outside to the mouth, then down the bore to the floor.
  // The spherical cover seats slightly past the floor to conceal the seam.
  const contour = [
    [0, -depth - 0.005],
    [outer - 0.004, -depth - 0.005],
    [outer, -depth - 0.001],
    [outer, -0.005],
    [outer - 0.002, -0.001],
    [outer - 0.004, 0],
    [inner, 0],
    [inner, -depth],
    [0, -depth],
  ].map(point => new THREE.Vector2(...point));

  addMesh(parent, new THREE.LatheGeometry(contour, 20), materials.charcoal, [0, 0, 0]);
}

function addHinge(parent: THREE.Object3D, materials: PocketPalMaterials, [x, y, z]: Vec3, direction: number, radius: number): void {
  addBall(parent, materials.charcoal, [x, y, z], radius);
  addCylinder(parent, materials.charcoal, [x + direction * radius * 0.78, y, z], radius * 0.76, 0.018)
    .rotation.z = Math.PI / 2;
  addCylinder(parent, materials.silver, [x + direction * (radius * 0.78 + 0.009), y, z], radius * 0.54, 0.004)
    .rotation.z = Math.PI / 2;
}

export function createLegs(materials: PocketPalMaterials): ComponentGroup {
  // Leg root sits between the hip sockets. The soles reach Y = 0 in avatar space.
  const group = createSlot('legs', [0, 0.405, 0]);

  for (const [side, direction] of sides) {
    const x = direction * hipX;
    addSocket(group, `leg.${side}`, [x, 0, 0], hipJoint, 'child');

    const leg = new THREE.Group();
    leg.name = `${side} leg`;
    leg.position.x = x;
    group.add(leg);

    addReceiver(leg, materials, hipJoint, 0.013);
    addCase(leg, materials.orange, [0, -0.035, 0], [0.087, 0.037, 0.090], 0.030, 0.010);
    addShell(leg, materials.cream, [0, 0, 0], [
      [-0.157, 0.057, 0.074, 0.019, -0.005],
      [-0.149, 0.075, 0.095, 0.023, -0.003],
      [-0.125, 0.083, 0.108, 0.024],
      [-0.069, 0.090, 0.114, 0.027],
      [-0.048, 0.076, 0.095, 0.024],
    ]);
    addHinge(leg, materials, [direction * 0.003, -0.179, -0.008], direction, 0.034);
    addShell(leg, materials.teal, [0, 0, 0], [
      [-0.299, 0.084, 0.095, 0.025, -0.015],
      [-0.288, 0.105, 0.117, 0.030, -0.014],
      [-0.263, 0.112, 0.128, 0.032, -0.011],
      [-0.219, 0.105, 0.125, 0.031, -0.008],
      [-0.203, 0.081, 0.100, 0.028, -0.008],
    ]);
    addPlate(leg, materials.charcoal, [0, -0.238, 0.052], [0.032, 0.033, 0.008], 0.010, 0.003);
    addPlate(leg, materials.cream, [0, -0.235, 0.057], [0.020, 0.016, 0.005], 0.005, 0.002);

    const footX = direction * 0.003;
    addCase(leg, materials.charcoal, [footX, -0.3925, 0.031], [0.129, 0.025, 0.244], 0.038, 0.005);
    addCase(leg, materials.cream, [footX, -0.375, 0.032], [0.127, 0.022, 0.241], 0.038, 0.006);
    addShell(leg, materials.orange, [footX, 0, 0], [
      [-0.370, 0.110, 0.215, 0.038, 0.033],
      [-0.359, 0.120, 0.222, 0.041, 0.038],
      [-0.340, 0.118, 0.209, 0.041, 0.035],
      [-0.319, 0.106, 0.169, 0.039, 0.021],
      [-0.300, 0.088, 0.111, 0.032, -0.001],
      [-0.287, 0.073, 0.087, 0.027, -0.011],
    ]);
  }

  return group;
}

export function createTorso(materials: PocketPalMaterials): ComponentGroup {
  // Pelvis, chest, and every joint cover share the midpoint of the hip sockets.
  const group = createSlot('torso', [0, 0.405, 0]);

  addCase(group, materials.charcoal, [0, 0.024, 0], [0.161, 0.037, 0.092], 0.026, 0.009);
  addShell(group, materials.cream, [0, 0, 0], [
    [0.006, 0.075, 0.107, 0.029, 0.016],
    [0.026, 0.117, 0.151, 0.037, 0.010],
    [0.051, 0.158, 0.169, 0.042, 0.010],
    [0.069, 0.159, 0.161, 0.039, 0.009],
    [0.079, 0.132, 0.142, 0.036, 0.008],
  ]);
  addCase(group, materials.charcoal, [0, 0.087, 0], [0.138, 0.050, 0.137], 0.044, 0.011);
  addShell(group, materials.teal, [0, 0, 0], [
    [0.094, 0.130, 0.142, 0.035],
    [0.105, 0.185, 0.192, 0.044, 0.001],
    [0.126, 0.238, 0.219, 0.051, 0.001],
    [0.164, 0.265, 0.228, 0.054, 0.002],
    [0.219, 0.284, 0.227, 0.056, 0.002],
    [0.247, 0.278, 0.220, 0.050, 0.001],
    [0.272, 0.251, 0.196, 0.047],
    [0.294, 0.207, 0.161, 0.043, -0.003],
    [0.309, 0.149, 0.119, 0.034, -0.004],
    [0.316, 0.104, 0.078, 0.024, -0.004],
  ]);

  // The front panel sits in a charcoal gasket. The rear carries a small vented pack.
  addPlate(group, materials.charcoal, [0, 0.206, 0.111], [0.166, 0.092, 0.029], 0.027, 0.008);
  addPlate(group, materials.cream, [0, 0.206, 0.126], [0.151, 0.079, 0.015], 0.023, 0.005);
  addPlate(group, materials.glass, [0, 0.211, 0.135], [0.091, 0.035, 0.011], 0.012, 0.004);

  const meterHeights = [0.008, 0.013, 0.018, 0.023];
  meterHeights.forEach((height, index) => {
    addPlate(group, materials.cyan, [
      -0.019 + index * 0.013, 0.201 + height / 2, 0.1405,
    ], [0.007, height, 0.002], 0.002, 0.0007);
  });
  for (const [, direction] of sides) {
    addFastener(group, materials, [direction * 0.058, 0.207, 0.132], 0.0045);
  }

  addPlate(group, materials.charcoal, [0, 0.201, -0.102], [0.147, 0.107, 0.044], 0.029, 0.010);
  addPlate(group, materials.orange, [0, 0.201, -0.121], [0.128, 0.086, 0.030], 0.023, 0.007);
  for (const y of [0.183, 0.201, 0.219]) {
    addPlate(group, materials.charcoal, [0, y, -0.135], [0.072, 0.006, 0.004], 0.002, 0.001);
  }

  for (const [side, direction] of sides) {
    const hip: Vec3 = [direction * hipX, 0, 0];
    const shoulder: Vec3 = [direction * shoulderX, shoulderY, 0];
    addSocket(group, `hip.${side}`, hip, hipJoint, 'parent');
    addSocket(group, `shoulder.${side}`, shoulder, shoulderJoint, 'parent');
    addBall(group, materials.charcoal, hip, hipJoint.diameter / 2);
    addCylinder(group, materials.teal, [direction * 0.123, shoulderY, 0], 0.025, 0.023)
      .rotation.z = Math.PI / 2;
    addCylinder(group, materials.charcoal, [direction * 0.137, shoulderY, 0], 0.013, 0.055)
      .rotation.z = Math.PI / 2;
    addBall(group, materials.charcoal, shoulder, shoulderJoint.diameter / 2);
  }

  const neck: Vec3 = [0, neckY, 0];
  addSocket(group, 'neck', neck, neckJoint, 'parent');
  addCylinder(group, materials.charcoal, [0, 0.311, 0], 0.032, 0.019);
  addCylinder(group, materials.brass, [0, 0.319, 0], 0.028, 0.007);
  addBall(group, materials.charcoal, neck, neckJoint.diameter / 2);

  return group;
}

export function createArms(materials: PocketPalMaterials): ComponentGroup {
  // Arm root sits between the shoulders. Each receiver points back along its upper arm.
  const group = createSlot('arms', [0, 0.685, 0]);

  for (const [side, direction] of sides) {
    const x = direction * shoulderX;
    addSocket(group, `arm.${side}`, [x, 0, 0], shoulderJoint, 'child');

    const arm = new THREE.Group();
    arm.name = `${side} arm`;
    arm.position.x = x;
    group.add(arm);

    const upperArm = new THREE.Group();
    upperArm.rotation.z = direction * Math.PI / 6;
    arm.add(upperArm);

    addReceiver(upperArm, materials, shoulderJoint, 0.011);
    addShell(upperArm, materials.orange, [0, 0, 0], [
      [-0.058, 0.048, 0.075, 0.018],
      [-0.047, 0.069, 0.109, 0.025, 0.001],
      [-0.034, 0.073, 0.115, 0.026, 0.001],
      [-0.023, 0.060, 0.091, 0.023],
      [-0.018, 0.049, 0.060, 0.019],
    ]);
    addCase(upperArm, materials.cream, [0, -0.071, 0], [0.052, 0.055, 0.076], 0.020, 0.010);
    addHinge(arm, materials, [direction * 0.052, -0.099, 0], direction, 0.028);

    const forearmX = direction * 0.068;
    addShell(arm, materials.orange, [forearmX, 0, 0], [
      [-0.219, 0.064, 0.088, 0.024, 0.010],
      [-0.212, 0.084, 0.115, 0.027, 0.013],
      [-0.190, 0.098, 0.160, 0.035, 0.018],
      [-0.162, 0.099, 0.172, 0.037, 0.023],
      [-0.140, 0.087, 0.139, 0.032, 0.017],
      [-0.126, 0.068, 0.101, 0.025, 0.008],
      [-0.120, 0.049, 0.065, 0.018, 0.003],
    ]);
    addPlate(arm, materials.teal, [forearmX, -0.164, 0.105], [0.046, 0.036, 0.013], 0.012, 0.004);
    addPlate(arm, materials.cream, [forearmX, -0.163, 0.112], [0.021, 0.009, 0.004], 0.004, 0.0015);

    addCylinder(arm, materials.charcoal, [forearmX, -0.223, 0.010], 0.028, 0.025);
    addCylinder(arm, materials.brass, [forearmX, -0.231, 0.010], 0.0285, 0.005);
    addCase(arm, materials.charcoal, [forearmX, -0.251, 0.014], [0.064, 0.044, 0.066], 0.022, 0.009);
    addPlate(arm, materials.cream, [forearmX, -0.250, 0.044], [0.048, 0.031, 0.015], 0.010, 0.005);
    for (const offset of [-0.016, 0, 0.016]) {
      addCase(arm, materials.cream, [forearmX + offset, -0.274, 0.019], [0.014, 0.025, 0.043], 0.006, 0.004);
    }
    const thumb = addCase(arm, materials.cream, [
      forearmX - direction * 0.032, -0.254, 0.028,
    ], [0.019, 0.029, 0.035], 0.007, 0.004);
    thumb.rotation.z = -direction * Math.PI / 7;
  }

  return group;
}
