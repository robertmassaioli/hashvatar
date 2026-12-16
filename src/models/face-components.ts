import * as THREE from 'three';
import type { ComponentGroup, ComponentSocket, PocketPalMaterials, SocketRole, Vec2, Vec3 } from './types';

const FACE_MOUNT_PROFILE = 'face-mount-v1';
const EAR_MOUNT_X = 0.150;

function createComponent(slotId: string, rootAnchor: Vec3, sockets: Record<string, ComponentSocket>): ComponentGroup {
  const group = new THREE.Group();
  group.name = slotId;
  group.userData = { slotId, rootAnchor, sockets };
  return group as ComponentGroup;
}

function faceMount(role: SocketRole, position: Vec3 = [0, 0, 0]): ComponentSocket {
  return { position, profile: FACE_MOUNT_PROFILE, role };
}

function addMesh(group: THREE.Object3D, name: string, geometry: THREE.BufferGeometry, material: THREE.Material, position: Vec3 = [0, 0, 0]): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.position.set(...position);
  group.add(mesh);
  return mesh;
}

function roundedBoxGeometry(size: Vec3, radius: Vec3, bevelSegments: number): THREE.BufferGeometry {
  // Reserve the middle span of each axis for the flat part of the panel.
  // The other segments form ellipsoidal bevels with matching normals at the seams.
  const segments = bevelSegments * 2 + 1;
  const geometry = new THREE.BoxGeometry(2, 2, 2, segments, segments, segments);
  const positions = geometry.getAttribute('position');
  const normals = geometry.getAttribute('normal');
  const bevelRadius = new THREE.Vector3(...radius);
  const flatHalfSize = new THREE.Vector3(...size).multiplyScalar(0.5).sub(bevelRadius);
  const flatSpan = 1 / segments;
  const bevelDirection = new THREE.Vector3();

  for (let index = 0; index < positions.count; index += 1) {
    const x = positions.getX(index);
    const y = positions.getY(index);
    const z = positions.getZ(index);
    const signX = Math.sign(x);
    const signY = Math.sign(y);
    const signZ = Math.sign(z);

    bevelDirection.set(
      signX * Math.max(0, Math.abs(x) - flatSpan),
      signY * Math.max(0, Math.abs(y) - flatSpan),
      signZ * Math.max(0, Math.abs(z) - flatSpan),
    ).normalize();

    positions.setXYZ(index,
      signX * flatHalfSize.x + bevelDirection.x * bevelRadius.x,
      signY * flatHalfSize.y + bevelDirection.y * bevelRadius.y,
      signZ * flatHalfSize.z + bevelDirection.z * bevelRadius.z,
    );

    bevelDirection.divide(bevelRadius).normalize();
    normals.setXYZ(index, bevelDirection.x, bevelDirection.y, bevelDirection.z);
  }

  return geometry;
}

function addRoundedBox(group: THREE.Object3D, name: string, material: THREE.Material, size: Vec3, radius: Vec3, position: Vec3, bevelSegments = 3): void {
  const geometry = roundedBoxGeometry(size, radius, bevelSegments);
  addMesh(group, name, geometry, material, position);
}

function turnedGeometry(profile: readonly Vec2[]): THREE.LatheGeometry {
  return new THREE.LatheGeometry(
    profile.map(([radius, height]) => new THREE.Vector2(radius, height)),
    24,
  );
}

export function createHeadBase(materials: PocketPalMaterials): ComponentGroup {
  // The root is the neck seat. Cosmetic mounts are measured from that seat.
  const head = createComponent('head-base', [0, 0.735, 0], {
    'head.neck': { position: [0, 0, 0], profile: 'joint-small-v1', role: 'child' },
    'head.hair': faceMount('parent', [0, 0.250, 0]),
    'head.eyes': faceMount('parent', [0, 0.140, 0.125]),
    'head.nose': faceMount('parent', [0, 0.100, 0.135]),
    'head.mouth': faceMount('parent', [0, 0.050, 0.125]),
    'head.ear.left': faceMount('parent', [EAR_MOUNT_X, 0.120, 0]),
    'head.ear.right': faceMount('parent', [-EAR_MOUNT_X, 0.120, 0]),
  });

  // The orange shell stays within Y = 0.014–0.250 locally. The cream panel
  // brings the front to Z = 0.125 for the visor and speaker mounts.
  addRoundedBox(head, 'Enamel head shell', materials.orange,
    [0.296, 0.236, 0.234], [0.061, 0.058, 0.038], [0, 0.132, -0.005], 5);
  addRoundedBox(head, 'Cream front panel', materials.cream,
    [0.254, 0.190, 0.050], [0.040, 0.037, 0.023], [0, 0.124, 0.100], 4);

  // Start inside the recess, leaving a 35 mm opening and a 12 mm seat.
  const neckReceiver = turnedGeometry([
    [0, 0.012], [0.0175, 0.012], [0.0175, 0],
    [0.023, 0], [0.027, 0.003], [0.030, 0.008],
    [0.029, 0.014], [0.025, 0.018], [0, 0.018],
  ]);
  addMesh(head, 'Recessed neck receiver', neckReceiver, materials.charcoal);

  const rivet = new THREE.SphereGeometry(1, 12, 8);
  for (const x of [-0.105, 0.105]) {
    for (const y of [0.077, 0.188]) {
      addMesh(head, 'Brass panel rivet', rivet, materials.brass, [x, y, 0.122])
        .scale.set(0.005, 0.005, 0.003);
    }
  }

  return head;
}

export function createHairstyle(materials: PocketPalMaterials): ComponentGroup {
  const hairstyle = createComponent('hairstyle', [0, 0.985, 0], {
    'head.hair': faceMount('child'),
  });

  // The gasket seats into the crown, and the crest inlay reaches Y = 1.000.
  addRoundedBox(hairstyle, 'Crest gasket', materials.charcoal,
    [0.124, 0.043, 0.187], [0.038, 0.017, 0.036], [0, -0.0215, -0.016]);
  addRoundedBox(hairstyle, 'Teal crown crest', materials.teal,
    [0.116, 0.046, 0.182], [0.041, 0.021, 0.041], [0, -0.011, -0.014], 4);
  addRoundedBox(hairstyle, 'Cream crest inlay', materials.cream,
    [0.052, 0.012, 0.091], [0.012, 0.004, 0.015], [0, 0.009, 0.004]);

  return hairstyle;
}

export function createRobotEyes(materials: PocketPalMaterials): ComponentGroup {
  const eyes = createComponent('robot-eyes', [0, 0.875, 0.125], {
    'head.eyes': faceMount('child'),
  });

  // The fixed outline is 218 by 74 mm, centered on the eye mount.
  // The rear gasket seats against the cream panel and the arc lights sit above the glass.
  addRoundedBox(eyes, 'Faceplate gasket', materials.charcoal,
    [0.218, 0.074, 0.032], [0.030, 0.026, 0.013], [0, 0, 0.002], 4);
  addRoundedBox(eyes, 'Smoked-glass faceplate', materials.glass,
    [0.204, 0.062, 0.022], [0.027, 0.022, 0.010], [0, 0, 0.010], 4);

  const arc = new THREE.CubicBezierCurve3(
    new THREE.Vector3(-0.021, -0.005, 0.021),
    new THREE.Vector3(-0.013, 0.022, 0.024),
    new THREE.Vector3(0.013, 0.022, 0.024),
    new THREE.Vector3(0.021, -0.005, 0.021),
  );
  const eyeArc = new THREE.TubeGeometry(arc, 16, 0.005, 8);
  const eyeTip = new THREE.SphereGeometry(0.005, 12, 8);
  for (const x of [-0.049, 0.049]) {
    addMesh(eyes, 'Eye arc', eyeArc, materials.cyan, [x, 0.001, 0]);
    addMesh(eyes, 'Eye arc end', eyeTip, materials.cyan, [x - 0.021, -0.004, 0.021]);
    addMesh(eyes, 'Eye arc end', eyeTip, materials.cyan, [x + 0.021, -0.004, 0.021]);
  }

  const indicator = new THREE.SphereGeometry(1, 12, 8);
  for (const x of [-0.086, -0.078, 0.078, 0.086]) {
    addMesh(eyes, 'Glass status light', indicator, materials.cyan, [x, -0.016, 0.020])
      .scale.set(0.0025, 0.003, 0.002);
  }

  return eyes;
}

export function createNose(materials: PocketPalMaterials): ComponentGroup {
  const nose = createComponent('nose', [0, 0.835, 0.135], {
    'head.nose': faceMount('child'),
  });

  // Seat behind the mount plane and below the lower edge of the eye gasket.
  addRoundedBox(nose, 'Teal sensor housing', materials.teal,
    [0.047, 0.026, 0.029], [0.012, 0.011, 0.010], [0, -0.012, -0.002]);
  addRoundedBox(nose, 'Brass sensor bezel', materials.brass,
    [0.035, 0.021, 0.018], [0.010, 0.009, 0.007], [0, -0.012, 0.010]);
  addRoundedBox(nose, 'Smoked-glass sensor', materials.glass,
    [0.023, 0.015, 0.012], [0.007, 0.006, 0.005], [0, -0.012, 0.014]);
  addMesh(nose, 'Sensor light', new THREE.SphereGeometry(1, 12, 8), materials.cyan,
    [0, -0.012, 0.020]).scale.set(0.0038, 0.0038, 0.0018);

  return nose;
}

export function createMouth(materials: PocketPalMaterials): ComponentGroup {
  const mouth = createComponent('mouth', [0, 0.785, 0.125], {
    'head.mouth': faceMount('child'),
  });

  addRoundedBox(mouth, 'Teal speaker bezel', materials.teal,
    [0.106, 0.038, 0.031], [0.017, 0.016, 0.011], [0, 0, 0.002]);
  addRoundedBox(mouth, 'Charcoal speaker grille', materials.charcoal,
    [0.087, 0.024, 0.013], [0.011, 0.010, 0.006], [0, 0, 0.014]);

  const grilleRib = new THREE.SphereGeometry(1, 12, 8);
  for (let rib = -3; rib <= 3; rib += 1) {
    // The ribs follow a smile while leaving a dark opening around them.
    addMesh(mouth, 'Cream grille rib', grilleRib, materials.cream,
      [rib * 0.009, -0.004 + rib ** 2 * 0.0007, 0.020])
      .scale.set(0.0023, 0.0055 - Math.abs(rib) * 0.0005, 0.0018);
  }

  return mouth;
}

export function createEars(materials: PocketPalMaterials): ComponentGroup {
  const ears = createComponent('ears', [0, 0.855, 0], {
    'head.ear.left': faceMount('child', [EAR_MOUNT_X, 0, 0]),
    'head.ear.right': faceMount('child', [-EAR_MOUNT_X, 0, 0]),
  });

  const sleeve = turnedGeometry([
    [0, -0.021], [0.031, -0.021], [0.039, -0.016], [0.043, -0.008],
    [0.043, 0.007], [0.036, 0.013], [0, 0.013],
  ]);
  const earCup = turnedGeometry([
    [0, 0.001], [0.036, 0.001], [0.042, 0.005], [0.046, 0.012],
    [0.046, 0.020], [0.042, 0.030], [0.035, 0.036], [0.027, 0.037], [0, 0.037],
  ]);
  const brassTrim = turnedGeometry([
    [0, 0.034], [0.024, 0.034], [0.027, 0.036],
    [0.027, 0.040], [0.024, 0.042], [0, 0.042],
  ]);
  const creamCap = turnedGeometry([
    [0, 0.039], [0.018, 0.039], [0.022, 0.0405],
    [0.022, 0.042], [0.019, 0.044], [0, 0.044],
  ]);

  // The sleeves meet the shell at the paired datums. Both faces point outwards.
  for (const [side, name] of [[1, 'Left ear'], [-1, 'Right ear']] as const) {
    const ear = new THREE.Group();
    ear.name = name;
    ear.position.x = side * EAR_MOUNT_X;
    ear.rotation.z = -side * Math.PI / 2;
    ears.add(ear);

    addMesh(ear, 'Ear mount sleeve', sleeve, materials.charcoal);
    addMesh(ear, 'Enamel ear cup', earCup, materials.teal);
    addMesh(ear, 'Brass ear trim', brassTrim, materials.brass);
    addMesh(ear, 'Cream ear cap', creamCap, materials.cream);
  }

  return ears;
}
