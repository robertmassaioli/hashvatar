import * as THREE from 'three';
import { markSharedGeometry, type ComponentGroup, type MaterialSlot, type PocketPalMaterials, type Vec2, type Vec3 } from './types.js';

const FACE_MOUNT = 'face-mount-v1';
const sphere = markSharedGeometry(new THREE.SphereGeometry(1, 14, 10));

function createRoot(): ComponentGroup {
  const group = new THREE.Group();
  group.name = 'Pocket Pal head shell';
  group.userData = {
    slotId: 'head-shell',
    rootAnchor: [0, 0.735, 0],
    sockets: {
      'head.neck': { position: [0, 0, 0], profile: 'joint-small-v1', role: 'child' },
      'head.hair': { position: [0, 0.250, 0], profile: FACE_MOUNT, role: 'parent' },
      'head.eyes': { position: [0, 0.140, 0.125], profile: FACE_MOUNT, role: 'parent' },
      'head.nose': { position: [0, 0.100, 0.135], profile: FACE_MOUNT, role: 'parent' },
      'head.mouth': { position: [0, 0.050, 0.125], profile: FACE_MOUNT, role: 'parent' },
      'head.ear.left': { position: [0.150, 0.120, 0], profile: FACE_MOUNT, role: 'parent' },
      'head.ear.right': { position: [-0.150, 0.120, 0], profile: FACE_MOUNT, role: 'parent' },
    },
  };
  return group as ComponentGroup;
}

function roundedBox(parent: THREE.Object3D, material: THREE.Material, [width, height, depth]: Vec3, [x, y, z]: Vec3, radius = 0.025): THREE.Mesh {
  const bevel = Math.min(0.004, depth * 0.16, width * 0.04, height * 0.04);
  const w = width - 2 * bevel;
  const h = height - 2 * bevel;
  const r = Math.max(0.001, Math.min(radius - bevel, w / 2 - 0.001, h / 2 - 0.001));
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2 + r, -h / 2);
  shape.lineTo(w / 2 - r, -h / 2);
  shape.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  shape.lineTo(w / 2, h / 2 - r);
  shape.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
  shape.lineTo(-w / 2 + r, h / 2);
  shape.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
  shape.lineTo(-w / 2, -h / 2 + r);
  shape.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.002, depth - 2 * bevel),
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: bevel,
    bevelThickness: bevel,
    curveSegments: 3,
  });
  geometry.translate(0, 0, -depth / 2);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

function orb(parent: THREE.Object3D, material: THREE.Material, position: Vec3, scale: Vec3, segments = 14): THREE.Mesh {
  const geometry = segments === 14 ? sphere : new THREE.SphereGeometry(1, segments, 9);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...position);
  mesh.scale.set(...scale);
  parent.add(mesh);
  return mesh;
}

function cylinder(parent: THREE.Object3D, material: THREE.Material, position: Vec3, radius: number, height: number, axis: 'x' | 'y' | 'z' = 'y', segments = 12): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, segments), material);
  mesh.position.set(...position);
  if (axis === 'z') mesh.rotation.x = Math.PI / 2;
  if (axis === 'x') mesh.rotation.z = Math.PI / 2;
  parent.add(mesh);
  return mesh;
}

function shellPanel(parent: THREE.Object3D, material: THREE.Material, outline: readonly Vec2[], back: number, front: number, bevel: number): THREE.Mesh {
  const shape = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
  shape.closePath();
  return beveledShell(parent, material, shape, back, front, bevel);
}

function beveledShell(parent: THREE.Object3D, material: THREE.Material, shape: THREE.Shape, back: number, front: number, bevel: number): THREE.Mesh {
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: front - back - 2 * bevel,
    bevelEnabled: true,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 2,
  });
  geometry.translate(0, 0, back + bevel);
  const mesh = new THREE.Mesh(geometry, material);
  parent.add(mesh);
  return mesh;
}

function neckRing(group: THREE.Group, materials: PocketPalMaterials, style = 0): void {
  const width = style === 2 ? 0.214 : 0.194;
  roundedBox(group, materials.charcoal, [width, 0.035, 0.178], [0, 0.020, -0.004], 0.032);
  roundedBox(group, materials.silver, [width - 0.025, 0.018, 0.180], [0, 0.041, -0.003], 0.027);
  for (const x of [-0.071, 0.071]) {
    cylinder(group, materials.brass, [x, 0.026, 0.091], 0.008, 0.004, 'z', 8);
  }
}

function designRoundHelmet(g: THREE.Group, m: PocketPalMaterials): void {
  orb(g, m.orange, [0, 0.132, -0.002], [0.146, 0.118, 0.112], 18);
  roundedBox(g, m.cream, [0.246, 0.158, 0.034], [0, 0.130, 0.090], 0.066);
  for (const side of [-1, 1]) {
    cylinder(g, m.teal, [side * 0.137, 0.128, 0], 0.038, 0.018, 'x', 12);
    cylinder(g, m.brass, [side * 0.148, 0.128, 0], 0.022, 0.005, 'x', 10);
  }
}

function designBucket(g: THREE.Group, m: PocketPalMaterials): void {
  roundedBox(g, m.orange, [0.294, 0.209, 0.218], [0, 0.132, -0.002], 0.018);
  roundedBox(g, m.teal, [0.288, 0.034, 0.219], [0, 0.229, 0], 0.014);
  roundedBox(g, m.cream, [0.228, 0.158, 0.022], [0, 0.130, 0.108], 0.056);
  for (const side of [-1, 1]) {
    roundedBox(g, m.charcoal, [0.030, 0.125, 0.150], [side * 0.132, 0.130, -0.004], 0.010);
    roundedBox(g, m.silver, [0.010, 0.064, 0.008], [side * 0.143, 0.132, 0.062], 0.004);
  }
}

function designDome(g: THREE.Group, m: PocketPalMaterials): void {
  shellPanel(g, m.orange, [
    [-0.069, 0.033], [0.069, 0.033], [0.104, 0.061], [0.123, 0.133], [0.106, 0.181],
    [-0.106, 0.181], [-0.123, 0.133], [-0.104, 0.061],
  ], -0.089, 0.111, 0.006);
  shellPanel(g, m.cream, [
    [-0.064, 0.035], [0.064, 0.035], [0.092, 0.061],
    [0.105, 0.167], [-0.105, 0.167], [-0.092, 0.061],
  ], 0.105, 0.124, 0.004);

  const capProfile = [
    [0, 0.170], [0.122, 0.170], [0.139, 0.175], [0.147, 0.185], [0.146, 0.193],
    [0.135, 0.209], [0.113, 0.223], [0.081, 0.236], [0.043, 0.245], [0, 0.249],
  ];
  const cap = new THREE.Mesh(new THREE.LatheGeometry(
    capProfile.map(([radius, y]) => new THREE.Vector2(radius, y)), 40,
  ), m.teal);
  cap.position.z = -0.004;
  cap.scale.z = 0.82;
  g.add(cap);

  const lip = new THREE.Mesh(new THREE.TorusGeometry(0.137, 0.004, 8, 40), m.brass);
  lip.rotation.x = Math.PI / 2;
  lip.scale.y = cap.scale.z;
  lip.position.set(0, 0.178, cap.position.z);
  g.add(lip);

  for (const side of [-1, 1]) {
    cylinder(g, m.charcoal, [side * 0.125, 0.120, 0], 0.026, 0.044, 'x');
    cylinder(g, m.silver, [side * 0.142, 0.120, 0], 0.019, 0.012, 'x');
  }
}

function designSplitArmor(g: THREE.Group, m: PocketPalMaterials): void {
  neckRing(g, m, 2);
  // Two independent cheek shells and a crown bridge create an open central face.
  roundedBox(g, m.orange, [0.086, 0.218, 0.184], [-0.099, 0.129, -0.005], 0.030);
  roundedBox(g, m.teal, [0.086, 0.218, 0.184], [0.099, 0.129, -0.005], 0.030);
  roundedBox(g, m.charcoal, [0.096, 0.034, 0.194], [0, 0.232, -0.002], 0.012);
  roundedBox(g, m.cream, [0.112, 0.020, 0.202], [0, 0.206, 0], 0.008);
  roundedBox(g, m.silver, [0.040, 0.112, 0.026], [0, 0.110, 0.096], 0.014);
  for (const side of [-1, 1]) {
    roundedBox(g, m.brass, [0.010, 0.088, 0.010], [side * 0.099, 0.135, 0.091], 0.004);
    for (const y of [0.063, 0.087, 0.111]) {
      orb(g, m.charcoal, [side * 0.132, y, 0.070], [0.006, 0.006, 0.004], 8);
    }
  }
}

function designCrescent(g: THREE.Group, m: PocketPalMaterials): void {
  // The paired brow tips sweep up around a lowered, central crown mount.
  const housing = new THREE.Shape();
  housing.moveTo(-0.071, 0.033);
  housing.bezierCurveTo(-0.122, 0.037, -0.137, 0.075, -0.137, 0.126);
  housing.bezierCurveTo(-0.137, 0.191, -0.092, 0.225, 0, 0.225);
  housing.bezierCurveTo(0.092, 0.225, 0.137, 0.191, 0.137, 0.126);
  housing.bezierCurveTo(0.137, 0.075, 0.122, 0.037, 0.071, 0.033);
  housing.closePath();
  beveledShell(g, m.charcoal, housing, -0.116, 0.111, 0.009);
  roundedBox(g, m.cream, [0.235, 0.167, 0.034], [0, 0.111, 0.111], 0.044);

  const crescent = new THREE.Shape();
  crescent.moveTo(-0.140, 0.235);
  crescent.bezierCurveTo(-0.139, 0.250, -0.108, 0.241, -0.078, 0.230);
  crescent.bezierCurveTo(-0.049, 0.218, -0.021, 0.219, 0, 0.219);
  crescent.bezierCurveTo(0.021, 0.219, 0.049, 0.218, 0.078, 0.230);
  crescent.bezierCurveTo(0.108, 0.241, 0.139, 0.250, 0.140, 0.235);
  crescent.bezierCurveTo(0.141, 0.209, 0.118, 0.183, 0.088, 0.181);
  crescent.bezierCurveTo(0.052, 0.175, 0.033, 0.193, 0, 0.193);
  crescent.bezierCurveTo(-0.033, 0.193, -0.052, 0.175, -0.088, 0.181);
  crescent.bezierCurveTo(-0.118, 0.183, -0.141, 0.209, -0.140, 0.235);
  crescent.closePath();
  beveledShell(g, m.teal, crescent, -0.101, 0.118, 0.006);
  roundedBox(g, m.charcoal, [0.062, 0.013, 0.073], [0, 0.225, 0], 0.006);

  for (const side of [-1, 1]) {
    shellPanel(g, m.brass, [
      [side * 0.134, 0.229], [side * 0.122, 0.215], [side * 0.104, 0.206],
      [side * 0.086, 0.206], [side * 0.104, 0.217], [side * 0.120, 0.228],
    ], 0.114, 0.124, 0.002);
    cylinder(g, m.silver, [side * 0.134, 0.120, 0], 0.024, 0.030, 'x');
  }
}

function designCheekGuards(g: THREE.Group, m: PocketPalMaterials): void {
  roundedBox(g, m.charcoal, [0.272, 0.198, 0.210], [0, 0.128, -0.004], 0.048);
  roundedBox(g, m.orange, [0.206, 0.158, 0.025], [0, 0.132, 0.096], 0.058);
  for (const side of [-1, 1]) {
    const cheek = roundedBox(g, m.teal, [0.052, 0.156, 0.158], [side * 0.118, 0.101, 0.008], 0.018);
    cheek.rotation.z = side * -0.08;
    roundedBox(g, m.cream, [0.020, 0.099, 0.013], [side * 0.118, 0.100, 0.091], 0.007);
    cylinder(g, m.brass, [side * 0.135, 0.188, -0.008], 0.024, 0.014, 'x', 10);
  }
}

function designRadio(g: THREE.Group, m: PocketPalMaterials): void {
  shellPanel(g, m.orange, [
    [-0.099, 0.033], [0.099, 0.033], [0.135, 0.077], [0.136, 0.133], [0.061, 0.237],
    [0.040, 0.243], [-0.040, 0.243], [-0.061, 0.237], [-0.136, 0.133], [-0.135, 0.077],
  ], -0.084, 0.114, 0.007);
  shellPanel(g, m.cream, [
    [-0.087, 0.038], [0.087, 0.038], [0.106, 0.065], [0.106, 0.127],
    [0.067, 0.195], [-0.067, 0.195], [-0.106, 0.127], [-0.106, 0.065],
  ], 0.108, 0.124, 0.004);
  roundedBox(g, m.silver, [0.087, 0.012, 0.009], [0, 0.213, 0.115], 0.004);
  for (const x of [-0.029, 0, 0.029]) {
    roundedBox(g, m.brass, [0.013, 0.007, 0.004], [x, 0.213, 0.121], 0.002);
  }

  const sidePanel: Vec2[] = [
    [-0.113, 0.061], [-0.113, 0.108], [-0.074, 0.163], [-0.031, 0.168],
    [0.018, 0.114], [0.012, 0.069], [-0.013, 0.054],
  ];
  for (const side of [-1, 1]) {
    shellPanel(g, m.teal, sidePanel.map(([z, y]) => [-side * z, y]), 0.064, 0.136, 0.005)
      .rotation.y = side * Math.PI / 2;
    for (const y of [0.071, 0.084, 0.097]) {
      roundedBox(g, m.silver, [0.010, 0.006, 0.080], [side * 0.137, y, -0.058], 0.002);
    }
    cylinder(g, m.charcoal, [side * 0.134, 0.120, 0], 0.018, 0.026, 'x');
    cylinder(g, m.brass, [side * 0.145, 0.120, 0], 0.012, 0.008, 'x');
  }
}

function designSlantRoof(g: THREE.Group, m: PocketPalMaterials): void {
  // A single folded cowl slopes across the head above the level face mounts.
  shellPanel(g, m.teal, [
    [-0.083, 0.035], [0.077, 0.035], [0.122, 0.060], [0.138, 0.102],
    [0.134, 0.154], [0.115, 0.162], [0.018, 0.194], [-0.088, 0.227],
    [-0.112, 0.220], [-0.135, 0.202], [-0.139, 0.078],
  ], -0.112, 0.108, 0.007);
  shellPanel(g, m.orange, [
    [-0.131, 0.215], [-0.110, 0.237], [-0.089, 0.242], [0.118, 0.174],
    [0.135, 0.159], [0.121, 0.154], [0.017, 0.181], [-0.098, 0.209], [-0.133, 0.198],
  ], -0.108, 0.117, 0.006);
  shellPanel(g, m.cream, [
    [-0.072, 0.027], [0.072, 0.027], [0.104, 0.052], [0.107, 0.132],
    [0.096, 0.170], [0.035, 0.181], [-0.087, 0.174], [-0.108, 0.147], [-0.109, 0.054],
  ], 0.099, 0.124, 0.004);
  roundedBox(g, m.charcoal, [0.066, 0.022, 0.066], [0, 0.220, -0.006], 0.009);

  for (const [x, y] of ([[-0.087, 0.221], [-0.053, 0.210], [-0.019, 0.199]] as Vec2[])) {
    const vent = roundedBox(g, m.charcoal, [0.018, 0.010, 0.007], [x, y, 0.119], 0.004);
    vent.rotation.z = -0.30;
  }
  for (const side of [-1, 1]) {
    cylinder(g, m.brass, [side * 0.138, 0.120, 0], 0.019, 0.022, 'x');
  }
}

function designKeystone(g: THREE.Group, m: PocketPalMaterials): void {
  // A broad, overhanging brow tapers into a narrow angular jaw.
  shellPanel(g, m.teal, [
    [-0.062, 0.030], [0.062, 0.030], [0.092, 0.065], [0.128, 0.152],
    [0.139, 0.201], [0.121, 0.235], [-0.121, 0.235], [-0.139, 0.201],
    [-0.128, 0.152], [-0.092, 0.065],
  ], -0.117, 0.115, 0.010);
  shellPanel(g, m.cream, [
    [-0.060, 0.033], [0.060, 0.033], [0.082, 0.063], [0.112, 0.147],
    [0.114, 0.181], [-0.114, 0.181], [-0.112, 0.147], [-0.082, 0.063],
  ], 0.106, 0.124, 0.004);
  shellPanel(g, m.orange, [
    [-0.135, 0.195], [-0.109, 0.219], [0.109, 0.219], [0.135, 0.195],
    [0.103, 0.177], [0.072, 0.184], [-0.072, 0.184], [-0.103, 0.177],
  ], -0.087, 0.124, 0.006);
  roundedBox(g, m.charcoal, [0.116, 0.013, 0.071], [0, 0.234, -0.003], 0.005);
  for (const side of [-1, 1]) {
    cylinder(g, m.charcoal, [side * 0.129, 0.120, 0], 0.028, 0.036, 'x');
    cylinder(g, m.brass, [side * 0.145, 0.120, 0], 0.017, 0.007, 'x');
    const slash = roundedBox(g, m.silver, [0.043, 0.009, 0.008], [side * 0.084, 0.072, 0.118], 0.003);
    slash.rotation.z = side * 1.19;
  }
  for (const x of [-0.072, -0.036, 0, 0.036, 0.072]) {
    roundedBox(g, m.charcoal, [0.019, 0.031, 0.008], [x, 0.193, -0.118], 0.006);
  }
}

function designRidgeback(g: THREE.Group, m: PocketPalMaterials): void {
  // The crown sweeps back into a row of raised heat-sink ribs.
  shellPanel(g, m.orange, [
    [0.072, 0.030], [0.111, 0.064], [0.118, 0.120], [0.103, 0.175], [0.074, 0.211],
    [0.025, 0.239], [-0.028, 0.233], [-0.077, 0.208], [-0.108, 0.183], [-0.110, 0.066],
    [-0.082, 0.036],
  ], -0.101, 0.101, 0.005).rotation.y = Math.PI / 2;
  for (const x of [-0.061, 0, 0.061]) {
    shellPanel(g, m.brass, [
      [0.103, 0.154], [0.104, 0.184], [0.083, 0.219], [0.036, 0.245],
      [0.007, 0.243], [0.036, 0.225], [0.069, 0.202],
    ], x - 0.012, x + 0.012, 0.003).rotation.y = Math.PI / 2;
  }

  shellPanel(g, m.cream, [
    [-0.079, 0.033], [0.079, 0.033], [0.107, 0.065], [0.112, 0.152],
    [0.096, 0.193], [0.040, 0.208], [-0.040, 0.208], [-0.096, 0.193],
    [-0.112, 0.152], [-0.107, 0.065],
  ], 0.096, 0.124, 0.005);
  const cheek: Vec2[] = [[-0.078, 0.079], [-0.032, 0.051], [0.033, 0.054], [0.068, 0.091],
    [0.053, 0.139], [0.006, 0.179], [-0.038, 0.157], [-0.073, 0.112]];
  for (const side of [-1, 1]) {
    shellPanel(g, m.teal, cheek.map(([z, y]) => [-side * z, y]), 0.093, 0.138, 0.007)
      .rotation.y = side * Math.PI / 2;
    cylinder(g, m.charcoal, [side * 0.137, 0.120, 0], 0.020, 0.022, 'x');
    for (const y of [0.078, 0.090, 0.102]) {
      roundedBox(g, m.silver, [0.005, 0.005, 0.048], [side * 0.138, y, -0.028], 0.002);
    }
  }
}

function designSpool(g: THREE.Group, m: PocketPalMaterials): void {
  // A cylindrical drum and two flared end caps give the shell a pinched profile.
  const drumProfile = [
    [0, -0.111], [0.100, -0.111], [0.103, -0.100], [0.090, -0.076],
    [0.085, -0.049], [0.085, 0.049], [0.090, 0.076], [0.103, 0.100],
    [0.100, 0.111], [0, 0.111],
  ];
  const drum = new THREE.Mesh(new THREE.LatheGeometry(
    drumProfile.map(([radius, x]) => new THREE.Vector2(radius, x)), 32,
  ), m.teal);
  drum.rotation.z = Math.PI / 2;
  drum.position.y = 0.123;
  drum.scale.z = 0.89;
  g.add(drum);

  const flangeProfile = [
    [0, 0.088], [0.093, 0.088], [0.108, 0.096], [0.120, 0.108],
    [0.121, 0.119], [0.116, 0.128], [0.102, 0.137], [0, 0.137],
  ];
  const flangeGeometry = new THREE.LatheGeometry(
    flangeProfile.map(([radius, x]) => new THREE.Vector2(radius, x)), 32,
  );
  for (const side of [-1, 1]) {
    const flange = new THREE.Mesh(flangeGeometry, m.orange);
    flange.rotation.z = side * -Math.PI / 2;
    flange.position.y = drum.position.y;
    flange.scale.z = drum.scale.z;
    g.add(flange);

    cylinder(g, m.silver, [side * 0.139, 0.120, 0], 0.048, 0.012, 'x', 24);
    cylinder(g, m.charcoal, [side * 0.145, 0.120, 0], 0.023, 0.008, 'x');
  }

  roundedBox(g, m.cream, [0.210, 0.163, 0.058], [0, 0.110, 0.099], 0.040);
  roundedBox(g, m.teal, [0.100, 0.042, 0.121], [0, 0.211, -0.007], 0.017);
  roundedBox(g, m.charcoal, [0.065, 0.011, 0.073], [0, 0.232, -0.005], 0.005);
  for (const x of [-0.044, -0.022, 0, 0.022, 0.044]) {
    roundedBox(g, m.silver, [0.009, 0.043, 0.010], [x, 0.124, -0.076], 0.004);
  }
}

function designPorthole(g: THREE.Group, m: PocketPalMaterials): void {
  const ring = new THREE.Shape();
  ring.absellipse(0, 0.127, 0.144, 0.118, 0, 2 * Math.PI, false);
  ring.closePath();
  const aperture = new THREE.Path();
  aperture.absellipse(0, 0.127, 0.122, 0.103, 0, 2 * Math.PI, true);
  aperture.closePath();
  ring.holes.push(aperture);

  // The front rim stands proud of the barrel, leaving room for crown modules.
  const barrel = beveledShell(g, m.teal, ring, -0.116, 0.105, 0.004);
  barrel.scale.y = 0.87;
  barrel.position.y = 0.010;
  beveledShell(g, m.orange, ring, 0.100, 0.117, 0.003);

  // Recessed spokes suspend the inner cabin and leave an opening around its face.
  roundedBox(g, m.charcoal, [0.197, 0.153, 0.217], [0, 0.116, 0.004], 0.035);
  roundedBox(g, m.cream, [0.200, 0.155, 0.026], [0, 0.116, 0.112], 0.032);
  for (const side of [-1, 1]) {
    for (const y of [0.087, 0.157]) {
      roundedBox(g, m.silver, [0.053, 0.018, 0.049], [side * 0.111, y, -0.008], 0.006);
    }
    cylinder(g, m.silver, [side * 0.139, 0.120, 0], 0.026, 0.020, 'x', 16);
    cylinder(g, m.brass, [side * 0.132, 0.108, 0.117], 0.006, 0.005, 'z', 10);
    cylinder(g, m.glass, [side * 0.132, 0.151, 0.117], 0.007, 0.005, 'z', 12);
    cylinder(g, m.cyan, [side * 0.132, 0.151, 0.120], 0.0035, 0.004, 'z', 10);
  }
}

function designAnvil(g: THREE.Group, m: PocketPalMaterials): void {
  shellPanel(g, m.orange, [
    [-0.086, 0.044], [0.086, 0.044], [0.105, 0.077], [0.110, 0.154],
    [0.100, 0.178], [0.077, 0.188], [0.068, 0.206], [0.054, 0.212],
    [-0.054, 0.212], [-0.068, 0.206], [-0.077, 0.188], [-0.100, 0.178],
    [-0.110, 0.154], [-0.105, 0.077],
  ], -0.106, 0.111, 0.006);
  // The raised rear stays behind the hair gasket and central antenna seat.
  shellPanel(g, m.orange, [
    [-0.067, 0.198], [0.067, 0.198], [0.058, 0.226], [0.045, 0.241],
    [-0.045, 0.241], [-0.058, 0.226],
  ], -0.115, -0.083, 0.005);
  roundedBox(g, m.charcoal, [0.050, 0.015, 0.051], [0, 0.220, 0], 0.004);

  // The cast jaw projects below the ear pivots and wraps around the rear.
  shellPanel(g, m.teal, [
    [-0.119, 0.022], [0.119, 0.022], [0.137, 0.042], [0.142, 0.070],
    [0.131, 0.089], [0.082, 0.075], [-0.082, 0.075], [-0.131, 0.089],
    [-0.142, 0.070], [-0.137, 0.042],
  ], -0.119, 0.106, 0.005);
  shellPanel(g, m.cream, [
    [-0.070, 0.026], [0.070, 0.026], [0.086, 0.048], [0.103, 0.105],
    [0.103, 0.157], [0.089, 0.177], [0.068, 0.184], [-0.068, 0.184],
    [-0.089, 0.177], [-0.103, 0.157], [-0.103, 0.105], [-0.086, 0.048],
  ], 0.101, 0.124, 0.004);

  for (const side of [-1, 1]) {
    cylinder(g, m.silver, [side * 0.126, 0.120, 0], 0.024, 0.042, 'x', 16);
    cylinder(g, m.charcoal, [side * 0.145, 0.120, 0], 0.015, 0.009, 'x');
    roundedBox(g, m.charcoal, [0.013, 0.024, 0.152], [side * 0.133, 0.051, -0.021], 0.006);
    roundedBox(g, m.silver, [0.006, 0.009, 0.088], [side * 0.140, 0.051, -0.026], 0.004);
    cylinder(g, m.brass, [side * 0.111, 0.041, 0.106], 0.0065, 0.006, 'z', 8);
    roundedBox(g, m.glass, [0.026, 0.012, 0.008], [side * 0.113, 0.064, 0.106], 0.004);
    roundedBox(g, m.cyan, [0.015, 0.004, 0.004], [side * 0.113, 0.064, 0.111], 0.002);
  }
}

function designGantry(g: THREE.Group, m: PocketPalMaterials): void {
  shellPanel(g, m.charcoal, [
    [-0.067, 0.035], [0.067, 0.035], [0.095, 0.064], [0.100, 0.085],
    [0.100, 0.184], [0.087, 0.203], [0.065, 0.210], [-0.065, 0.210],
    [-0.087, 0.203], [-0.100, 0.184], [-0.100, 0.085], [-0.095, 0.064],
  ], -0.116, 0.109, 0.006);
  roundedBox(g, m.cream, [0.196, 0.165, 0.030], [0, 0.115, 0.109], 0.029);
  roundedBox(g, m.teal, [0.129, 0.017, 0.126], [0, 0.213, 0.005], 0.006);
  roundedBox(g, m.charcoal, [0.050, 0.011, 0.051], [0, 0.222, 0], 0.004);

  // Open trusses carry the ear pivots outboard of the central chassis.
  const truss = new THREE.Shape([
    new THREE.Vector2(0.082, 0.091), new THREE.Vector2(0.123, 0.081),
    new THREE.Vector2(0.143, 0.090), new THREE.Vector2(0.144, 0.150),
    new THREE.Vector2(0.130, 0.163), new THREE.Vector2(0.082, 0.176),
  ]);
  truss.closePath();
  const cutout = new THREE.Path([
    new THREE.Vector2(0.107, 0.103), new THREE.Vector2(0.130, 0.110),
    new THREE.Vector2(0.130, 0.140), new THREE.Vector2(0.107, 0.153),
  ]);
  cutout.closePath();
  truss.holes.push(cutout);

  for (const side of [-1, 1]) {
    roundedBox(g, m.charcoal, [0.027, 0.039, 0.149], [side * 0.083, 0.219, -0.016], 0.009);
    beveledShell(g, m.orange, truss, 0.050, 0.095, 0.0025).scale.x = side;
    beveledShell(g, m.teal, truss, -0.099, -0.056, 0.0025).scale.x = side;
    roundedBox(g, m.charcoal, [0.017, 0.049, 0.172], [side * 0.139, 0.121, -0.003], 0.005);
    cylinder(g, m.silver, [side * 0.142, 0.120, 0], 0.019, 0.015, 'x', 14);
    cylinder(g, m.brass, [side * 0.122, 0.093, 0.095], 0.0055, 0.006, 'z', 8);
    roundedBox(g, m.glass, [0.010, 0.030, 0.007], [side * 0.138, 0.126, 0.096], 0.004);
    roundedBox(g, m.cyan, [0.004, 0.018, 0.003], [side * 0.138, 0.126, 0.100], 0.002);
  }
}

function designHexagon(g: THREE.Group, m: PocketPalMaterials): void {
  // A lowered rear casting leaves the shared crown accessories behind the tall front rim.
  shellPanel(g, m.teal, [
    [-0.084, 0.027], [0.084, 0.027], [0.136, 0.127],
    [0.082, 0.207], [-0.082, 0.207], [-0.136, 0.127],
  ], -0.120, 0.107, 0.006);
  roundedBox(g, m.charcoal, [0.052, 0.017, 0.054], [0, 0.219, 0], 0.005);

  shellPanel(g, m.orange, [
    [-0.082, 0.025], [0.082, 0.025], [0.140, 0.124],
    [0.082, 0.223], [-0.082, 0.223], [-0.140, 0.124],
  ], 0.085, 0.116, 0.006);
  shellPanel(g, m.cream, [
    [-0.067, 0.039], [0.067, 0.039], [0.116, 0.123],
    [0.067, 0.207], [-0.067, 0.207], [-0.116, 0.123],
  ], 0.111, 0.125, 0.003);

  for (const side of [-1, 1]) {
    cylinder(g, m.silver, [side * 0.136, 0.120, 0], 0.022, 0.023, 'x', 16);
    cylinder(g, m.charcoal, [side * 0.145, 0.120, 0], 0.015, 0.009, 'x');
    cylinder(g, m.brass, [side * 0.118, 0.149, 0.116], 0.005, 0.004, 'z', 10);
  }
}

const designs = [
  designRoundHelmet,
  designBucket,
  designDome,
  designSplitArmor,
  designCrescent,
  designCheekGuards,
  designRadio,
  designSlantRoof,
  designKeystone,
  designRidgeback,
  designSpool,
  designPorthole,
  designAnvil,
  designGantry,
  designHexagon,
];

/** Build a Pocket Pal head-shell silhouette with shared face mounts. */
export function createHeadShellDesign(materials: PocketPalMaterials, variantIndex: number): ComponentGroup {
  if (!Number.isInteger(variantIndex) || variantIndex < 0 || variantIndex >= designs.length) {
    throw new RangeError(`Head shell variant index must be an integer from 0 to ${designs.length - 1}`);
  }
  const materialSlots: readonly MaterialSlot[] = ['orange', 'teal', 'cream', 'charcoal', 'brass', 'glass', 'cyan', 'silver'];
  for (const key of materialSlots) {
    if (!materials?.[key]) throw new Error(`Missing head-shell material: ${key}`);
  }
  const group = createRoot();
  group.name = `Pocket Pal head shell ${String(variantIndex + 1).padStart(2, '0')}`;
  group.userData.variantIndex = variantIndex;
  neckRing(group, materials, variantIndex % 3);
  designs[variantIndex]!(group, materials);
  return group;
}
