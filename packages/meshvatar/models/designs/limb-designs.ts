import * as THREE from 'three';
import type { ComponentGroup, MeshvatarMaterials, SocketProfile, Vec2, Vec3 } from './types.js';

const shoulder = { id: 'joint-medium-v1' as const, opening: 0.043, depth: 0.015 };
const hip = { id: 'joint-large-v1' as const, opening: 0.052, depth: 0.018 };
const sphere = new THREE.SphereGeometry(1, 12, 8);

function root(slotId: string, anchor: Vec3): ComponentGroup {
  const group = new THREE.Group();
  group.name = `Meshvatar ${slotId}`;
  group.userData = { slotId, rootAnchor: anchor, sockets: {} };
  return group as ComponentGroup;
}

function socket(group: THREE.Group, id: string, position: Vec3, profile: SocketProfile): void {
  group.userData.sockets[id] = { position, profile: profile.id, role: 'child' };
}

function box(parent: THREE.Object3D, material: THREE.Material, size: Vec3, position: Vec3, bevel = 0): THREE.Mesh {
  let geometry: THREE.BufferGeometry = new THREE.BoxGeometry(...size);
  if (bevel > 0) {
    const shape = new THREE.Shape();
    const b = Math.min(bevel, size[0] / 4, size[1] / 4, size[2] / 4);
    const [w, h] = [size[0] / 2 - b, size[1] / 2 - b];
    const r = Math.min(b * 0.65, w, h);
    shape.moveTo(-w + r, -h);
    shape.lineTo(w - r, -h); shape.quadraticCurveTo(w, -h, w, -h + r);
    shape.lineTo(w, h - r); shape.quadraticCurveTo(w, h, w - r, h);
    shape.lineTo(-w + r, h); shape.quadraticCurveTo(-w, h, -w, h - r);
    shape.lineTo(-w, -h + r); shape.quadraticCurveTo(-w, -h, -w + r, -h);
    geometry.dispose();
    geometry = new THREE.ExtrudeGeometry(shape, {
      depth: size[2] - 2 * b, bevelEnabled: true, bevelSegments: 1,
      steps: 1, bevelSize: b, bevelThickness: b,
    });
    geometry.translate(0, 0, -(size[2] - 2 * b) / 2);
  }
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...position);
  parent.add(mesh);
  return mesh;
}

function ball(parent: THREE.Object3D, material: THREE.Material, position: Vec3, scale: Vec3): THREE.Mesh {
  const mesh = new THREE.Mesh(sphere, material);
  mesh.position.set(...position);
  mesh.scale.set(...scale);
  parent.add(mesh);
  return mesh;
}

function cyl(parent: THREE.Object3D, material: THREE.Material, radius: number, height: number, position: Vec3, radial = 10, axis: 'x' | 'y' | 'z' = 'y'): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, radial), material);
  mesh.position.set(...position);
  if (axis === 'x') mesh.rotation.z = Math.PI / 2;
  if (axis === 'z') mesh.rotation.x = Math.PI / 2;
  parent.add(mesh);
  return mesh;
}

function ring(parent: THREE.Object3D, material: THREE.Material, radius: number, tube: number, position: Vec3, axis: 'x' | 'y' | 'z' = 'x'): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 6, 12), material);
  mesh.position.set(...position);
  if (axis === 'x') mesh.rotation.y = Math.PI / 2;
  if (axis === 'y') mesh.rotation.x = Math.PI / 2;
  parent.add(mesh);
  return mesh;
}

function outline(PathType: typeof THREE.Shape, points: readonly Vec2[]): THREE.Shape;
function outline(PathType: typeof THREE.Path, points: readonly Vec2[]): THREE.Path;
function outline(PathType: typeof THREE.Shape | typeof THREE.Path, points: readonly Vec2[]): THREE.Shape | THREE.Path {
  const path = new PathType(points.map(([x, y]) => new THREE.Vector2(x, y)));
  path.closePath();
  return path;
}

function extrudeProfile(parent: THREE.Object3D, material: THREE.Material, shape: THREE.Shape, depth: number, bevel: number): THREE.Mesh {
  const coreDepth = depth - 2 * bevel;
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: coreDepth, bevelSize: bevel, bevelThickness: bevel,
    bevelSegments: 2, curveSegments: 8,
  });
  geometry.translate(0, 0, -coreDepth / 2);
  const mesh = new THREE.Mesh(geometry, material);
  parent.add(mesh);
  return mesh;
}

function turnedProfile(parent: THREE.Object3D, material: THREE.Material, section: readonly Vec2[], position: Vec3): THREE.Mesh {
  const points = section.map(([radius, height]) => new THREE.Vector2(radius, height));
  const mesh = new THREE.Mesh(new THREE.LatheGeometry(points, 24), material);
  mesh.position.set(...position);
  parent.add(mesh);
  return mesh;
}

function rod(parent: THREE.Object3D, material: THREE.Material, radius: number, start: Vec3, end: Vec3): THREE.Mesh {
  const from = new THREE.Vector3(...start);
  const to = new THREE.Vector3(...end);
  const axis = to.clone().sub(from);
  const mesh = cyl(parent, material, radius, axis.length(), from.lerp(to, 0.5).toArray(), 10);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis.normalize());
  return mesh;
}

function receiver(parent: THREE.Object3D, materials: MeshvatarMaterials, profile: SocketProfile & { opening: number; depth: number }, side: number): void {
  const x = 0;
  cyl(parent, materials.charcoal, profile.opening * 0.54, 0.020, [x, 0, 0], 12, 'x');
  cyl(parent, materials.silver, profile.opening * 0.46, 0.004, [side * 0.010, 0, 0], 12, 'x');
  ring(parent, materials.charcoal, profile.opening * 0.44, 0.003, [side * 0.013, 0, 0]);
}

function armShell(parent: THREE.Object3D, materials: MeshvatarMaterials | THREE.Material, side: number, kind: Vec3, y: number): THREE.Mesh {
  const [w, h, d] = kind;
  const shellMaterial = materials instanceof THREE.Material ? materials : materials.orange;
  const accentMaterial = materials instanceof THREE.Material ? materials : materials.teal;
  const shell = box(parent, shellMaterial, [w, h, d], [side * 0.012, y, 0.005], 0.012);
  shell.rotation.z = side * -0.06;
  box(parent, accentMaterial, [w * 0.60, h * 0.19, 0.009], [side * 0.012, y, d * 0.50 + 0.004], 0.006);
  return shell;
}

function addHand(parent: THREE.Object3D, materials: MeshvatarMaterials, side: number, style: string, y = -0.261): void {
  const cx = side * 0.012;
  if (style === 'pincer') {
    cyl(parent, materials.charcoal, 0.028, 0.020, [cx, y + 0.015, 0.008]);
    box(parent, materials.cream, [0.048, 0.032, 0.050], [cx, y - 0.010, 0.020], 0.010);
    for (const s of [-1, 1]) {
      const jaw = box(parent, materials.teal, [0.021, 0.068, 0.036], [cx + s * 0.028, y - 0.052, 0.034], 0.008);
      jaw.rotation.z = s * -0.26;
      ball(parent, materials.brass, [cx + s * 0.012, y - 0.025, 0.039], [0.007, 0.007, 0.006]);
    }
  } else if (style === 'fork') {
    box(parent, materials.charcoal, [0.058, 0.045, 0.052], [cx, y, 0.016], 0.012);
    for (const s of [-1, 1]) {
      box(parent, materials.cream, [0.018, 0.081, 0.028], [cx + s * 0.021, y - 0.054, 0.025], 0.007);
      ball(parent, materials.charcoal, [cx + s * 0.021, y - 0.084, 0.025], [0.011, 0.010, 0.016]);
    }
    box(parent, materials.cream, [0.019, 0.052, 0.027], [cx - side * 0.043, y - 0.022, 0.027], 0.007).rotation.z = side * 0.38;
  }
}

function beaconLantern(parent: THREE.Object3D, materials: MeshvatarMaterials, side: number): void {
  const boom = outline(THREE.Shape, [
    [0.018, -0.015], [0.024, 0.008], [0.060, 0.004], [0.096, -0.034],
    [0.102, -0.075], [0.074, -0.084], [0.065, -0.049], [0.044, -0.035], [0.023, -0.034],
  ]);
  cyl(parent, materials.silver, 0.016, 0.026, [side * 0.019, 0, 0], 12, 'x');
  const hanger = extrudeProfile(parent, materials.teal, boom, 0.060, 0.005);
  hanger.scale.x = side;
  hanger.position.z = -0.010;
  box(parent, materials.charcoal, [0.032, 0.043, 0.074], [side * 0.073, -0.050, -0.075], 0.008);
  cyl(parent, materials.brass, 0.013, 0.010, [side * 0.063, -0.029, 0.023], 8, 'z');

  const x = side * 0.085;
  const z = 0.016;
  cyl(parent, materials.silver, 0.019, 0.042, [x, -0.079, -0.006], 12).rotation.x = -0.50;
  turnedProfile(parent, materials.cream, [
    [0, -0.124], [0.043, -0.124], [0.043, -0.114], [0.032, -0.098],
    [0.018, -0.091], [0, -0.091],
  ], [x, 0, z]);
  turnedProfile(parent, materials.cyan, [
    [0, -0.239], [0.027, -0.239], [0.031, -0.221], [0.030, -0.143],
    [0.025, -0.122], [0, -0.122],
  ], [x, 0, z]);
  for (const offset of [-1, 1]) {
    for (const depth of [-1, 1]) {
      rod(parent, materials.orange, 0.006, [x + offset * 0.025, -0.115, z + depth * 0.025],
        [x + offset * 0.029, -0.235, z + depth * 0.029]);
    }
  }
  turnedProfile(parent, materials.charcoal, [
    [0, -0.274], [0.021, -0.274], [0.036, -0.263], [0.046, -0.244],
    [0.046, -0.231], [0, -0.231],
  ], [x, 0, z]);
  ring(parent, materials.brass, 0.041, 0.004, [x, -0.248, z], 'y');
}

function sweeperBrush(parent: THREE.Object3D, materials: MeshvatarMaterials, side: number): void {
  const x = side * 0.080;
  const neck = outline(THREE.Shape, [
    [-0.034, -0.024], [-0.070, -0.042], [-0.079, -0.097], [-0.058, -0.128],
    [-0.028, -0.164], [0.006, -0.206], [0.050, -0.206], [0.043, -0.177],
    [-0.018, -0.105], [-0.031, -0.079], [-0.021, -0.040],
  ]);
  rod(parent, materials.charcoal, 0.016, [0.006 * side, -0.004, -0.005], [x, -0.049, -0.054]);
  const housing = extrudeProfile(parent, materials.orange, neck, 0.071, 0.006);
  housing.rotation.y = -Math.PI / 2;
  housing.position.x = x;
  cyl(parent, materials.charcoal, 0.021, 0.079, [x, -0.087, -0.051], 12, 'x');
  cyl(parent, materials.brass, 0.014, 0.011, [x + side * 0.040, -0.087, -0.051], 8, 'x');

  box(parent, materials.teal, [0.096, 0.036, 0.148], [x, -0.211, 0.033], 0.012);
  box(parent, materials.charcoal, [0.088, 0.017, 0.133], [x, -0.232, 0.033], 0.006);
  for (const dx of [-0.031, 0, 0.031]) {
    for (const dz of [-0.045, 0, 0.045]) {
      const tuft = box(parent, materials.cream, [0.026, 0.046, 0.038],
        [x + dx, -0.259, 0.033 + dz], 0.006);
      tuft.rotation.z = dx * 3;
      tuft.rotation.x = -dz * 4;
    }
  }
  for (const dx of [-0.020, 0.020]) {
    box(parent, materials.cream, [0.008, 0.011, 0.068], [x + dx, -0.192, 0.057], 0.003);
  }
}

function cargoBasket(parent: THREE.Object3D, materials: MeshvatarMaterials, side: number): void {
  const x = side * 0.088;
  const hanger = outline(THREE.Shape, [
    [0.004, -0.008], [0.027, 0.007], [0.071, -0.013], [0.106, -0.051],
    [0.107, -0.154], [0.076, -0.169], [0.070, -0.068], [0.046, -0.046], [0.011, -0.032],
  ]);
  const handle = extrudeProfile(parent, materials.cream, hanger, 0.077, 0.005);
  handle.scale.x = side;
  handle.position.z = -0.049;
  cyl(parent, materials.teal, 0.015, 0.012, [x, -0.069, -0.008], 10, 'z');
  cyl(parent, materials.brass, 0.008, 0.006, [x, -0.069, 0], 8, 'z');

  const rail = outline(THREE.Shape, [
    [-0.088, -0.136], [-0.061, -0.127], [0.087, -0.166], [0.098, -0.188],
    [0.080, -0.259], [0.058, -0.279], [-0.052, -0.279], [-0.075, -0.255],
  ]);
  rail.holes.push(outline(THREE.Path, [
    [-0.067, -0.156], [-0.054, -0.235], [-0.040, -0.249], [0.052, -0.249],
    [0.066, -0.229], [0.077, -0.184],
  ]));
  for (const dx of [-0.037, 0.037]) {
    const sidewall = extrudeProfile(parent, materials.orange, rail, 0.011, 0.003);
    sidewall.rotation.y = -Math.PI / 2;
    sidewall.position.x = x + dx;
    for (const z of [-0.032, 0.024]) {
      rod(parent, materials.charcoal, 0.004, [x + dx, -0.140 - z * 0.27, z],
        [x + dx, -0.259, z + 0.014]);
    }
  }
  box(parent, materials.charcoal, [0.078, 0.024, 0.135], [x, -0.272, 0.008], 0.006);
  box(parent, materials.orange, [0.083, 0.017, 0.014], [x, -0.186, 0.095], 0.004);
  box(parent, materials.orange, [0.083, 0.018, 0.014], [x, -0.144, -0.082], 0.004);
  for (const dx of [-0.022, 0, 0.022]) {
    rod(parent, materials.charcoal, 0.004, [x + dx, -0.187, 0.093], [x + dx, -0.265, 0.067]);
    rod(parent, materials.charcoal, 0.004, [x + dx, -0.145, -0.084], [x + dx, -0.265, -0.057]);
  }
  box(parent, materials.teal, [0.046, 0.019, 0.008], [x, -0.186, 0.103], 0.003);
}

function rescueJaws(parent: THREE.Object3D, materials: MeshvatarMaterials, side: number): void {
  const yoke = extrudeProfile(parent, materials.teal, outline(THREE.Shape, [
    [0.006, -0.014], [0.032, -0.014], [0.064, -0.060], [0.056, -0.101],
    [0.074, -0.149], [0.061, -0.182], [0.028, -0.183], [0.014, -0.142],
    [0.028, -0.113], [0.025, -0.066],
  ]), 0.146, 0.004);
  yoke.scale.x = side;
  yoke.position.z = -0.028;
  const drive = box(parent, materials.silver, [0.016, 0.096, 0.038],
    [side * 0.052, -0.113, 0.054], 0.006);
  drive.rotation.z = side * 0.18;

  const hook = extrudeProfile(parent, materials.orange, outline(THREE.Shape, [
    [0.041, -0.150], [0.091, -0.161], [0.123, -0.193], [0.130, -0.222],
    [0.116, -0.262], [0.082, -0.287], [0.055, -0.289], [0.070, -0.270],
    [0.092, -0.247], [0.098, -0.225], [0.087, -0.206], [0.044, -0.193],
  ]), 0.066, 0.003);
  const jaw = extrudeProfile(parent, materials.cream, outline(THREE.Shape, [
    [0.068, -0.166], [0.040, -0.166], [0.022, -0.187], [0.006, -0.218],
    [0.011, -0.245], [0.028, -0.259], [0.046, -0.255], [0.038, -0.234],
    [0.044, -0.214], [0.072, -0.190],
  ]), 0.049, 0.003);
  for (const part of [hook, jaw]) {
    part.scale.x = side;
    part.position.z = 0.047;
  }
  for (const [x, y, angle] of ([[0.098, -0.233, -0.30], [0.090, -0.248, -0.70], [0.078, -0.262, -0.90]] as [number, number, number][])) {
    const tooth = box(parent, materials.charcoal, [0.013, 0.009, 0.054],
      [side * x, y, 0.047], 0.002);
    tooth.rotation.z = side * angle;
  }
  cyl(parent, materials.charcoal, 0.024, 0.019, [side * 0.049, -0.174, 0.077], 12, 'z');
  cyl(parent, materials.brass, 0.017, 0.008, [side * 0.049, -0.174, 0.089], 8, 'z');
  box(parent, materials.charcoal, [0.019, 0.004, 0.004], [side * 0.049, -0.174, 0.093]);
}

function shieldedPaddle(parent: THREE.Object3D, materials: MeshvatarMaterials, side: number): void {
  const x = side * 0.061;
  box(parent, materials.charcoal, [0.047, 0.037, 0.045], [side * 0.020, -0.019, 0], 0.008);
  const carrier = extrudeProfile(parent, materials.charcoal, outline(THREE.Shape, [
    [0.027, -0.017], [0.046, -0.016], [0.070, -0.036], [0.083, -0.086],
    [0.071, -0.153], [0.086, -0.221], [0.057, -0.251], [0.032, -0.221],
    [0.034, -0.117], [0.025, -0.053],
  ]), 0.153, 0.006);
  carrier.scale.x = side;
  carrier.position.z = -0.024;

  // Put the wide rim ahead of the torso so it clears all torso silhouettes.
  const guard = turnedProfile(parent, materials.teal, [
    [0, -0.020], [0.045, -0.020], [0.067, -0.011], [0.073, -0.003],
    [0.073, 0.007], [0.066, 0.015], [0.053, 0.020], [0.027, 0.026], [0, 0.026],
  ], [x, -0.144, 0.115]);
  guard.rotation.x = Math.PI / 2;
  ring(parent, materials.cream, 0.066, 0.004, [x, -0.144, 0.129], 'z');
  cyl(parent, materials.charcoal, 0.032, 0.012, [x, -0.144, 0.140], 16, 'z');
  cyl(parent, materials.brass, 0.020, 0.010, [x, -0.144, 0.148], 8, 'z');
  for (const [dx, dy] of ([[0, 0.050], [0.050, 0], [0, -0.050], [-0.050, 0]] as Vec2[])) {
    cyl(parent, materials.silver, 0.005, 0.006, [x + dx, -0.144 + dy, 0.137], 8, 'z');
  }
  cyl(parent, materials.silver, 0.024, 0.114, [x, -0.190, 0.064], 12, 'z');

  const blade = new THREE.Shape();
  blade.moveTo(-0.016, -0.207);
  blade.quadraticCurveTo(-0.026, -0.224, -0.036, -0.243);
  blade.quadraticCurveTo(-0.047, -0.260, -0.035, -0.277);
  blade.quadraticCurveTo(0, -0.301, 0.035, -0.277);
  blade.quadraticCurveTo(0.047, -0.260, 0.036, -0.243);
  blade.quadraticCurveTo(0.026, -0.224, 0.016, -0.207);
  blade.closePath();
  extrudeProfile(parent, materials.orange, blade, 0.025, 0.005).position.set(x, 0, 0.061);
  for (const offset of [-0.018, 0, 0.018]) {
    box(parent, materials.charcoal, [0.007, 0.026, 0.004],
      [x + offset, -0.267 + Math.abs(offset) * 0.23, 0.074], 0.001);
  }
}

function gimbalScanner(parent: THREE.Object3D, materials: MeshvatarMaterials, side: number): void {
  const frame = outline(THREE.Shape, [
    [-0.004, -0.007], [0.017, -0.005], [0.048, -0.038], [0.060, -0.098],
    [0.104, -0.136], [0.124, -0.178], [0.125, -0.231], [0.092, -0.271],
    [0.042, -0.273], [0.014, -0.243], [0.013, -0.176], [0.035, -0.128],
    [0.030, -0.081], [0.018, -0.047],
  ]);
  frame.holes.push(outline(THREE.Path, [
    [0.050, -0.150], [0.087, -0.149], [0.109, -0.182], [0.111, -0.225],
    [0.085, -0.255], [0.049, -0.255], [0.030, -0.235], [0.028, -0.183],
  ]));
  const yoke = extrudeProfile(parent, materials.teal, frame, 0.050, 0.003);
  yoke.scale.x = side;
  yoke.position.z = 0.020;

  const ballast = box(parent, materials.charcoal, [0.031, 0.076, 0.102],
    [side * 0.044, -0.106, -0.029], 0.009);
  ballast.rotation.z = side * 0.17;
  box(parent, materials.brass, [0.014, 0.038, 0.008], [side * 0.048, -0.108, -0.080], 0.003);

  const x = side * 0.069;
  cyl(parent, materials.silver, 0.010, 0.100, [x, -0.205, 0.024], 12, 'x');
  cyl(parent, materials.brass, 0.013, 0.008, [side * 0.124, -0.205, 0.024], 12, 'x');
  const scanner = extrudeProfile(parent, materials.cream, outline(THREE.Shape, [
    [-0.022, 0.020], [-0.014, 0.036], [0.016, 0.036], [0.024, 0.022],
    [0.023, -0.020], [0, -0.039], [-0.022, -0.027],
  ]), 0.075, 0.005);
  scanner.position.set(x, -0.205, 0.045);
  scanner.scale.x = side;
  box(parent, materials.glass, [0.032, 0.037, 0.012], [x, -0.199, 0.083], 0.004);
  box(parent, materials.cyan, [0.024, 0.007, 0.004], [x, -0.197, 0.090], 0.001);
  cyl(parent, materials.brass, 0.006, 0.006, [x, -0.226, 0.085], 10, 'z');
}

function vacuumBell(parent: THREE.Object3D, materials: MeshvatarMaterials, side: number): void {
  const hosePath = new THREE.CatmullRomCurve3(([
    [0.006, -0.006, 0], [0.025, -0.026, -0.012], [0.046, -0.053, -0.034],
    [0.065, -0.082, -0.040], [0.074, -0.121, -0.023],
  ] as Vec3[]).map(([x, y, z]) => new THREE.Vector3(side * x, y, z)));
  parent.add(new THREE.Mesh(new THREE.TubeGeometry(hosePath, 16, 0.016, 10), materials.charcoal));
  const x = side * 0.074;
  const inlet = cyl(parent, materials.brass, 0.023, 0.019, [x, -0.110, -0.029], 12);
  inlet.rotation.x = -0.23;
  turnedProfile(parent, materials.teal, [
    [0, -0.231], [0.024, -0.231], [0.030, -0.221], [0.037, -0.189],
    [0.037, -0.155], [0.031, -0.130], [0.022, -0.117], [0, -0.117],
  ], [x, 0, -0.022]).scale.z = 1.70;
  const panel = box(parent, materials.cream, [0.040, 0.050, 0.012], [x, -0.169, 0.035], 0.004);
  panel.rotation.z = side * 0.10;
  for (const y of [-0.155, -0.169, -0.183]) {
    box(parent, materials.charcoal, [0.025, 0.006, 0.005], [x, y, 0.042], 0.001);
  }

  const z = 0.028;
  cyl(parent, materials.silver, 0.027, 0.034, [x, -0.224, 0.017], 12);
  turnedProfile(parent, materials.cream, [
    [0, -0.260], [0.034, -0.268], [0.046, -0.287], [0.055, -0.287],
    [0.057, -0.276], [0.050, -0.267], [0.039, -0.257], [0.030, -0.232],
    [0.023, -0.222], [0, -0.222],
  ], [x, 0, z]).scale.z = 1.42;
  turnedProfile(parent, materials.charcoal, [
    [0.045, -0.283], [0.045, -0.289], [0.048, -0.292], [0.054, -0.292],
    [0.059, -0.287], [0.058, -0.277], [0.054, -0.275],
  ], [x, 0, z]).scale.z = 1.42;
  const cuff = ring(parent, materials.orange, 0.032, 0.004, [x, -0.237, z], 'y');
  cuff.scale.y = 1.42;
}

function armVariant(parent: THREE.Object3D, materials: MeshvatarMaterials, side: number, index: number): void {
  receiver(parent, materials, shoulder, side);
  switch (index) {
    case 0:
      beaconLantern(parent, materials, side);
      return;
    case 1: // Exposed two-stage telescoping arm with compact pincer.
      cyl(parent, materials.cream, 0.025, 0.080, [side * 0.009, -0.062, 0], 10);
      cyl(parent, materials.charcoal, 0.030, 0.014, [side * 0.009, -0.095, 0], 10);
      cyl(parent, materials.silver, 0.018, 0.108, [side * 0.015, -0.151, 0.005], 10);
      cyl(parent, materials.charcoal, 0.029, 0.018, [side * 0.015, -0.199, 0.005], 10);
      for (const y of [-0.110, -0.177]) ring(parent, materials.brass, 0.028, 0.004, [side * 0.015, y, 0.005], 'y');
      armShell(parent, materials.teal, side, [0.082, 0.070, 0.111], -0.068);
      addHand(parent, materials, side, 'pincer', -0.190);
      break;
    case 2: // Long, slim tapered forearm with a two-finger tool hand.
      cyl(parent, materials.charcoal, 0.030, 0.050, [0, -0.032, 0], 10);
      armShell(parent, materials.cream, side, [0.064, 0.139, 0.086], -0.104);
      box(parent, materials.orange, [0.073, 0.080, 0.100], [side * 0.009, -0.203, 0.008], 0.010);
      box(parent, materials.teal, [0.048, 0.046, 0.010], [side * 0.009, -0.201, 0.060], 0.004);
      addHand(parent, materials, side, 'fork', -0.188);
      break;
    case 3:
      sweeperBrush(parent, materials, side);
      return;
    case 4:
      rescueJaws(parent, materials, side);
      return;
    case 5: // Open-frame wrist with separated articulated three-finger hand.
      armShell(parent, materials, side, [0.085, 0.116, 0.121], -0.082);
      cyl(parent, materials.charcoal, 0.025, 0.074, [0, -0.171, 0.003], 10);
      cyl(parent, materials.brass, 0.032, 0.011, [0, -0.217, 0.003], 10);
      box(parent, materials.charcoal, [0.060, 0.035, 0.045], [0, -0.242, 0.016], 0.009);
      for (const offset of [-0.023, 0, 0.023]) {
        cyl(parent, materials.cream, 0.009, offset === 0 ? 0.050 : 0.042, [offset, -0.250, 0.025], 8);
        ball(parent, materials.charcoal, [offset, -0.278, 0.025], [0.010, 0.011, 0.012]);
      }
      break;
    case 6:
      shieldedPaddle(parent, materials, side);
      return;
    case 8:
      gimbalScanner(parent, materials, side);
      return;
    case 9:
      vacuumBell(parent, materials, side);
      return;
    case 10:
      cargoBasket(parent, materials, side);
      return;
    default: // Long tapered shell and an open forked explorer hand.
      armShell(parent, materials, side, [0.070, 0.120, 0.097], -0.075);
      cyl(parent, materials.charcoal, 0.022, 0.035, [0, -0.156, 0], 10);
      armShell(parent, materials.orange, side, [0.095, 0.112, 0.128], -0.211);
      box(parent, materials.teal, [0.052, 0.065, 0.012], [0, -0.211, 0.070], 0.006);
      addHand(parent, materials, side, 'fork', -0.188);
  }
  // These chassis use a rear spine to fill the minimum arm depth and protect the slider rails.
  box(parent, materials.charcoal, [0.054, 0.132, 0.050], [0, -0.150, -0.086], 0.008);
  box(parent, materials.silver, [0.023, 0.076, 0.006], [0, -0.149, -0.114], 0.002);
}

export function createArmDesign(materials: MeshvatarMaterials, variantIndex: number): ComponentGroup {
  if (!Number.isInteger(variantIndex) || variantIndex < 0 || variantIndex > 10) throw new RangeError('Arm variantIndex must be 0–10');
  const group = root('arms', [0, 0.685, 0]);
  for (const [sideName, side] of [['left', 1], ['right', -1]] as const) {
    socket(group, `arm.${sideName}`, [side * 0.165, 0, 0], shoulder);
    const arm = new THREE.Group();
    arm.name = `${sideName} arm design ${variantIndex + 1}`;
    arm.position.x = side * 0.165;
    group.add(arm);
    armVariant(arm, materials, side, variantIndex);
  }
  return group;
}

function foot(parent: THREE.Object3D, materials: MeshvatarMaterials, width: number, length: number, y: number): void {
  box(parent, materials.charcoal, [width + 0.010, 0.020, length + 0.010], [0, y - 0.010, 0.028], 0.008);
  box(parent, materials.cream, [width, 0.030, length], [0, y + 0.009, 0.028], 0.010);
}

function magnetWalker(leg: THREE.Object3D, materials: MeshvatarMaterials, side: number): void {
  const housing = outline(THREE.Shape, [
    [-0.027, -0.029], [0.023, -0.029], [0.054, -0.060], [0.056, -0.109],
    [0.021, -0.166], [-0.003, -0.233], [-0.015, -0.322], [-0.003, -0.350],
    [-0.075, -0.350], [-0.084, -0.318], [-0.077, -0.223], [-0.058, -0.123],
  ]);
  extrudeProfile(leg, materials.teal, housing, 0.092, 0.008).rotation.y = -Math.PI / 2;
  cyl(leg, materials.charcoal, 0.026, 0.010, [side * 0.045, -0.090, 0.014], 14, 'x');
  cyl(leg, materials.brass, 0.018, 0.006, [side * 0.051, -0.090, 0.014], 8, 'x');
  for (const [y, z] of ([[-0.157, 0.027], [-0.179, 0.018], [-0.201, 0.011]] as Vec2[])) {
    const bar = box(leg, materials.cream, [0.053, 0.010, 0.016], [0, y, z], 0.003);
    bar.rotation.x = -0.47;
  }

  // The open sole gives each foot two separate forward contact poles.
  const magnet = outline(THREE.Shape, [
    [-0.059, -0.090], [-0.040, -0.110], [0.040, -0.110], [0.059, -0.090],
    [0.062, 0.130], [0.052, 0.157], [0.023, 0.157], [0.023, 0.029],
    [0.012, 0.011], [-0.012, 0.011], [-0.023, 0.029], [-0.023, 0.157],
    [-0.052, 0.157], [-0.062, 0.130],
  ]);
  const sole = extrudeProfile(leg, materials.charcoal, magnet, 0.024, 0.004);
  sole.rotation.x = Math.PI / 2;
  sole.position.y = -0.393;
  const casing = extrudeProfile(leg, materials.orange, magnet, 0.048, 0.006);
  casing.rotation.x = Math.PI / 2;
  casing.position.y = -0.364;
  for (const x of [-0.042, 0.042]) {
    box(leg, materials.silver, [0.039, 0.039, 0.050], [x, -0.358, 0.133], 0.005);
    box(leg, materials.cream, [0.025, 0.008, 0.015], [x, -0.334, 0.092], 0.002);
  }
}

function tripodTalons(leg: THREE.Object3D, materials: MeshvatarMaterials, side: number): void {
  turnedProfile(leg, materials.orange, [
    [0, -0.159], [0.022, -0.159], [0.046, -0.126], [0.047, -0.103],
    [0.037, -0.062], [0.020, -0.013], [0, -0.013],
  ], [0, 0, 0.004]).scale.z = 1.37;
  cyl(leg, materials.charcoal, 0.026, 0.101, [0, -0.137, 0.012], 12, 'x');
  cyl(leg, materials.silver, 0.018, 0.010, [side * 0.052, -0.137, 0.012], 10, 'x');

  const hubZ = -0.017;
  const ankle = outline(THREE.Shape, [
    [-0.009, -0.128], [0.020, -0.124], [0.037, -0.149], [0.008, -0.208],
    [-0.035, -0.262], [-0.014, -0.300], [-0.022, -0.328], [-0.060, -0.324],
    [-0.078, -0.265], [-0.051, -0.211],
  ]);
  extrudeProfile(leg, materials.teal, ankle, 0.045, 0.006).rotation.y = -Math.PI / 2;
  rod(leg, materials.silver, 0.008, [0, -0.147, 0.039], [0, -0.309, hubZ]);
  turnedProfile(leg, materials.charcoal, [
    [0, -0.356], [0.033, -0.356], [0.040, -0.342], [0.040, -0.320],
    [0.025, -0.301], [0, -0.301],
  ], [0, 0, hubZ]);
  cyl(leg, materials.brass, 0.017, 0.011, [0, -0.307, hubZ + 0.021], 10, 'z');

  for (const [x, z] of ([[-0.046 * side, 0.111], [0.048 * side, 0.129], [0, -0.111]] as Vec2[])) {
    const distance = Math.hypot(x, z - hubZ);
    const toe = new THREE.Group();
    toe.position.z = hubZ;
    toe.rotation.y = Math.atan2(x, z - hubZ);
    leg.add(toe);
    const link = outline(THREE.Shape, [
      [0.018, -0.323], [distance * 0.59, -0.322], [distance - 0.004, -0.351],
      [distance + 0.012, -0.378], [distance - 0.007, -0.388], [distance - 0.022, -0.372],
      [distance * 0.51, -0.351], [0.018, -0.348],
    ]);
    extrudeProfile(toe, materials.cream, link, 0.031, 0.004).rotation.y = -Math.PI / 2;
    box(toe, materials.charcoal, [0.034, 0.022, 0.047], [0, -0.394, distance - 0.002], 0.006);
    box(toe, materials.orange, [0.025, 0.011, 0.023], [0, -0.365, distance - 0.003], 0.003).rotation.x = 0.62;
  }
}

function crankstep(leg: THREE.Object3D, materials: MeshvatarMaterials, side: number): void {
  const link = outline(THREE.Shape, [
    [-0.039, -0.029], [0.008, -0.027], [0.024, -0.064], [0.048, -0.141],
    [0.036, -0.178], [-0.005, -0.188], [-0.046, -0.160], [-0.063, -0.097],
    [-0.054, -0.045],
  ]);
  extrudeProfile(leg, materials.cream, link, 0.079, 0.008).rotation.y = -Math.PI / 2;
  for (const [y, z] of ([[-0.077, 0.033], [-0.097, 0.039]] as Vec2[])) {
    box(leg, materials.charcoal, [0.051, 0.009, 0.010], [0, y, z], 0.002).rotation.x = -0.31;
  }

  const kneeY = -0.173;
  const wheel: Vec2[] = Array.from({ length: 12 }, (_, tooth) => (
    ([[0, 0.052], [0.20, 0.063], [0.56, 0.063], [0.76, 0.052]] as [number, number][]).map(([offset, radius]) => {
      const angle = (tooth + offset) * Math.PI / 6;
      return [Math.cos(angle) * radius, Math.sin(angle) * radius] as Vec2;
    })
  )).flat();
  cyl(leg, materials.charcoal, 0.056, 0.064, [0, kneeY, 0.012], 24, 'z');
  extrudeProfile(leg, materials.brass, outline(THREE.Shape, wheel), 0.025, 0.002)
    .position.set(0, kneeY, 0.044);
  cyl(leg, materials.charcoal, 0.043, 0.012, [0, kneeY, 0.060], 20, 'z');
  for (const angle of [0, Math.PI * 2 / 3, Math.PI * 4 / 3]) {
    box(leg, materials.brass, [0.033, 0.012, 0.010],
      [Math.cos(angle) * 0.026, kneeY + Math.sin(angle) * 0.026, 0.066], 0.003).rotation.z = angle;
  }
  cyl(leg, materials.silver, 0.016, 0.012, [0, kneeY, 0.074], 10, 'z');

  const crank = outline(THREE.Shape, [
    [0.031, -0.183], [0.037, -0.214], [-0.014, -0.260], [-0.045, -0.316],
    [-0.050, -0.352], [-0.089, -0.351], [-0.082, -0.301], [-0.063, -0.242],
    [-0.027, -0.193],
  ]);
  extrudeProfile(leg, materials.teal, crank, 0.073, 0.006).rotation.y = -Math.PI / 2;
  rod(leg, materials.silver, 0.008, [0, -0.203, -0.009], [0, -0.325, -0.094]);
  cyl(leg, materials.orange, 0.019, 0.014, [side * 0.037, -0.308, -0.062], 10, 'x');

  const pedal = outline(THREE.Shape, [
    [-0.130, -0.384], [-0.125, -0.358], [-0.090, -0.331], [-0.043, -0.332],
    [-0.022, -0.351], [0.094, -0.351], [0.123, -0.363], [0.127, -0.384],
  ]);
  extrudeProfile(leg, materials.orange, pedal, 0.109, 0.007).rotation.y = -Math.PI / 2;
  box(leg, materials.charcoal, [0.119, 0.023, 0.266], [0, -0.3935, -0.001], 0.006);
  for (const z of [0.017, 0.049, 0.081]) {
    box(leg, materials.teal, [0.092, 0.010, 0.014], [0, -0.343, z], 0.003);
  }
}

function harborBoot(leg: THREE.Object3D, materials: MeshvatarMaterials, side: number): void {
  cyl(leg, materials.charcoal, 0.028, 0.107, [0, -0.056, -0.006], 12);
  turnedProfile(leg, materials.teal, [
    [0.027, -0.304], [0.039, -0.290], [0.040, -0.248], [0.034, -0.190],
    [0.047, -0.123], [0.056, -0.103], [0.056, -0.083], [0.048, -0.075],
    [0.030, -0.075], [0.025, -0.082], [0.025, -0.112],
  ], [0, 0, -0.006]);
  for (const y of [-0.089, -0.101]) {
    ring(leg, materials.brass, 0.055, 0.003, [0, y, -0.006], 'y');
  }

  // Extrude the shaped dive boot in the sagittal plane over its level, oval sole.
  const upper = new THREE.Shape();
  upper.moveTo(-0.097, -0.385);
  upper.quadraticCurveTo(-0.104, -0.364, -0.083, -0.327);
  upper.quadraticCurveTo(-0.067, -0.303, -0.055, -0.272);
  upper.quadraticCurveTo(-0.019, -0.250, 0.017, -0.273);
  upper.quadraticCurveTo(0.027, -0.304, 0.072, -0.316);
  upper.quadraticCurveTo(0.143, -0.315, 0.162, -0.345);
  upper.quadraticCurveTo(0.171, -0.359, 0.162, -0.385);
  upper.closePath();
  extrudeProfile(leg, materials.orange, upper, 0.116, 0.013).rotation.y = -Math.PI / 2;
  turnedProfile(leg, materials.charcoal, [
    [0, -0.405], [0.061, -0.405], [0.071, -0.396],
    [0.071, -0.382], [0.062, -0.373], [0, -0.373],
  ], [0, 0, 0.034]).scale.z = 2.13;

  cyl(leg, materials.charcoal, 0.026, 0.010, [side * 0.056, -0.327, -0.027], 12, 'x');
  cyl(leg, materials.brass, 0.019, 0.008, [side * 0.062, -0.327, -0.027], 12, 'x');
  ring(leg, materials.cream, 0.013, 0.002, [side * 0.066, -0.327, -0.027]);
  for (const x of [-0.028, 0, 0.028]) {
    const grip = box(leg, materials.cream, [0.010, 0.011, 0.032], [x, -0.332, 0.149], 0.003);
    grip.rotation.x = 0.72;
  }
}

function stabilizer(leg: THREE.Object3D, materials: MeshvatarMaterials, side: number): void {
  cyl(leg, materials.charcoal, 0.027, 0.098, [0, -0.052, 0], 12);
  const frame = outline(THREE.Shape, [
    [-0.017, -0.088], [0.014, -0.075], [0.030, -0.109], [0.059, -0.316],
    [0.049, -0.351], [-0.044, -0.351], [-0.059, -0.331], [-0.035, -0.300],
  ]);
  frame.holes.push(outline(THREE.Path, [[0.002, -0.149], [-0.017, -0.315], [0.035, -0.315]]));
  const strut = extrudeProfile(leg, materials.orange, frame, 0.073, 0.005);
  strut.scale.x = side;
  cyl(leg, materials.charcoal, 0.018, 0.010, [side * 0.005, -0.117, 0.041], 12, 'z');
  cyl(leg, materials.brass, 0.010, 0.006, [side * 0.005, -0.117, 0.048], 8, 'z');
  const rail = box(leg, materials.cream, [0.010, 0.121, 0.009], [side * 0.035, -0.211, 0.038], 0.003);
  rail.rotation.z = side * 0.14;

  // Stagger the pads fore and aft so the rocker sits over two distinct contact patches.
  const rocker = box(leg, materials.silver, [0.045, 0.021, 0.166], [0, -0.357, 0], 0.008);
  rocker.rotation.y = side * -0.34;
  for (const [x, z] of ([[side * -0.025, 0.066], [side * 0.025, -0.066]] as Vec2[])) {
    turnedProfile(leg, materials.charcoal, [
      [0, -0.405], [0.035, -0.405], [0.042, -0.397], [0.042, -0.389], [0.036, -0.382], [0, -0.382],
    ], [x, 0, z]).scale.z = 1.27;
    turnedProfile(leg, materials.teal, [
      [0.035, -0.388], [0.036, -0.375], [0.023, -0.366], [0.019, -0.352], [0, -0.350],
    ], [x, 0, z]).scale.z = 1.25;
  }
}

function digitigrade(leg: THREE.Object3D, materials: MeshvatarMaterials): void {
  box(leg, materials.cream, [0.074, 0.104, 0.087], [0, -0.067, -0.008], 0.012);
  rod(leg, materials.charcoal, 0.017, [0, -0.110, 0], [0, -0.163, 0]);
  cyl(leg, materials.charcoal, 0.027, 0.018, [0, -0.135, 0], 10);
  box(leg, materials.orange, [0.084, 0.145, 0.105], [0, -0.220, -0.012], 0.010);
  box(leg, materials.silver, [0.020, 0.084, 0.012], [0, -0.216, 0.044]);

  // The hock link runs forward from inside the shin into the raised heel.
  const hock = extrudeProfile(leg, materials.charcoal, outline(THREE.Shape, [
    [-0.042, -0.274], [0.004, -0.274], [0.014, -0.294], [0.052, -0.341],
    [0.055, -0.357], [0.009, -0.357], [-0.006, -0.342], [-0.038, -0.295],
  ]), 0.055, 0.005);
  hock.rotation.y = -Math.PI / 2;
  cyl(leg, materials.silver, 0.012, 0.063, [0, -0.321, 0.014], 12, 'x');

  box(leg, materials.teal, [0.098, 0.052, 0.174], [0, -0.363, 0.047], 0.009);
  box(leg, materials.charcoal, [0.105, 0.018, 0.178], [0, -0.396, 0.047], 0.006);
}

function flexureRunner(leg: THREE.Object3D, materials: MeshvatarMaterials): void {
  turnedProfile(leg, materials.teal, [
    [0, -0.136], [0.029, -0.136], [0.035, -0.122], [0.038, -0.076],
    [0.025, -0.035], [0.019, -0.014], [0, -0.014],
  ], [0, 0, 0.006]).scale.z = 1.14;
  const blade = new THREE.Shape();
  blade.moveTo(0.028, -0.093);
  blade.quadraticCurveTo(-0.040, -0.111, -0.072, -0.157);
  blade.quadraticCurveTo(-0.108, -0.204, -0.097, -0.256);
  blade.quadraticCurveTo(-0.086, -0.317, -0.041, -0.345);
  blade.quadraticCurveTo(0.008, -0.381, 0.111, -0.366);
  blade.lineTo(0.118, -0.342);
  blade.quadraticCurveTo(0.019, -0.353, -0.024, -0.321);
  blade.quadraticCurveTo(-0.058, -0.289, -0.066, -0.242);
  blade.quadraticCurveTo(-0.074, -0.205, -0.050, -0.171);
  blade.quadraticCurveTo(-0.023, -0.135, 0.032, -0.119);
  blade.closePath();
  for (const x of [-0.027, 0.027]) {
    const leaf = extrudeProfile(leg, materials.cream, blade, 0.022, 0.003);
    leaf.position.x = x;
    leaf.rotation.y = -Math.PI / 2;
  }
  cyl(leg, materials.silver, 0.013, 0.082, [0, -0.116, 0.004], 12, 'x');
  cyl(leg, materials.brass, 0.009, 0.084, [0, -0.354, 0.088], 12, 'x');

  const outsole = extrudeProfile(leg, materials.charcoal, outline(THREE.Shape, [
    [-0.103, -0.398], [-0.091, -0.387], [-0.071, -0.383], [0.104, -0.383],
    [0.145, -0.387], [0.153, -0.396], [0.145, -0.402], [-0.097, -0.402],
  ]), 0.112, 0.003);
  outsole.rotation.y = -Math.PI / 2;
  box(leg, materials.orange, [0.097, 0.026, 0.085], [0, -0.374, 0.080], 0.006);
  for (const z of [-0.054, -0.020, 0.014]) {
    box(leg, materials.teal, [0.114, 0.008, 0.009], [0, -0.394, z], 0.001);
  }
}

function tandemRollers(leg: THREE.Object3D, materials: MeshvatarMaterials, side: number): void {
  turnedProfile(leg, materials.cream, [
    [0, -0.169], [0.025, -0.169], [0.039, -0.149], [0.042, -0.094],
    [0.034, -0.055], [0.024, -0.017], [0, -0.017],
  ], [0, 0, -0.007]).scale.z = 1.24;
  const fork = outline(THREE.Shape, [
    [-0.033, -0.116], [0.016, -0.117], [0.047, -0.170], [0.050, -0.218],
    [0.094, -0.334], [0.090, -0.364], [0.066, -0.368], [0.051, -0.346],
    [0.017, -0.263], [-0.012, -0.274], [-0.061, -0.353], [-0.087, -0.353],
    [-0.101, -0.330], [-0.054, -0.243], [-0.051, -0.174],
  ]);
  for (const x of [-0.043, 0.043]) {
    const cheek = extrudeProfile(leg, materials.teal, fork, 0.017, 0.004);
    cheek.position.x = x;
    cheek.rotation.y = -Math.PI / 2;
  }
  cyl(leg, materials.silver, 0.017, 0.099, [0, -0.209, -0.007], 12, 'x');
  cyl(leg, materials.brass, 0.012, 0.012, [side * 0.052, -0.209, -0.007], 10, 'x');

  for (const [z, radius] of ([[0.076, 0.049], [-0.075, 0.063]] as Vec2[])) {
    const y = -0.405 + radius;
    const tire = turnedProfile(leg, materials.charcoal, [
      [0, -0.037], [radius - 0.011, -0.037], [radius, -0.030], [radius, 0.030],
      [radius - 0.011, 0.037], [0, 0.037],
    ], [0, y, z]);
    tire.rotation.z = Math.PI / 2;
    cyl(leg, materials.silver, radius * 0.63, 0.081, [0, y, z], 16, 'x');
    for (const x of [-0.054, 0.054]) {
      cyl(leg, materials.orange, radius * 0.34, 0.012, [x, y, z], 12, 'x');
    }
    for (const x of [-0.021, 0.021]) {
      ring(leg, materials.teal, radius - 0.002, 0.002, [x, y, z]);
    }
  }
}

function legVariant(leg: THREE.Object3D, materials: MeshvatarMaterials, side: number, index: number): void {
  receiver(leg, materials, hip, side);
  switch (index) {
    case 0:
      magnetWalker(leg, materials, side);
      break;
    case 1: // Low crawler tread legs with broad, ribbed tracks.
      box(leg, materials.orange, [0.073, 0.120, 0.088], [0, -0.083, -0.005], 0.012);
      cyl(leg, materials.charcoal, 0.030, 0.020, [0, -0.156, 0], 10);
      box(leg, materials.charcoal, [0.128, 0.156, 0.216], [0, -0.275, 0.026], 0.025);
      box(leg, materials.teal, [0.102, 0.115, 0.190], [0, -0.273, 0.030], 0.020);
      // Bridge the knee axle to the tread housing so the lower assembly reads
      // as one connected leg instead of a floating crawler block.
      box(leg, materials.silver, [0.056, 0.052, 0.110], [0, -0.181, 0.010], 0.010);
      box(leg, materials.cream, [0.036, 0.020, 0.008], [0, -0.181, 0.069], 0.003);
      for (const y of [-0.327, -0.301, -0.275, -0.249, -0.223]) box(leg, materials.cream, [0.109, 0.009, 0.014], [0, y, 0.128], 0.003);
      foot(leg, materials, 0.128, 0.226, -0.385);
      break;
    case 2:
      tripodTalons(leg, materials, side);
      break;
    case 3: // Split shin with two parallel armored rails and visible center piston.
      box(leg, materials.orange, [0.093, 0.111, 0.098], [0, -0.077, 0], 0.014);
      cyl(leg, materials.silver, 0.016, 0.197, [0, -0.208, -0.002], 8);
      for (const s of [-1, 1]) {
        box(leg, materials.teal, [0.036, 0.190, 0.108], [s * 0.030, -0.241, -0.002], 0.008);
        box(leg, materials.cream, [0.020, 0.080, 0.009], [s * 0.030, -0.247, 0.056], 0.004);
      }
      foot(leg, materials, 0.123, 0.220, -0.385);
      break;
    case 4:
      harborBoot(leg, materials, side);
      break;
    case 5: // Spring suspension leg with exposed rods and compact foot.
      cyl(leg, materials.charcoal, 0.030, 0.060, [0, -0.036, 0], 10);
      cyl(leg, materials.cream, 0.023, 0.164, [0, -0.130, 0], 10);
      for (let n = 0; n < 5; n += 1) ring(leg, materials.teal, 0.033, 0.006, [0, -0.091 - n * 0.022, 0], 'y');
      box(leg, materials.orange, [0.089, 0.086, 0.105], [0, -0.262, -0.002], 0.013);
      // Exposed twin struts bridge the ankle block to the boot so this
      // suspension leg reads as one connected assembly down to the sole.
      for (const x of [-0.026, 0.026]) {
        cyl(leg, materials.charcoal, 0.012, 0.066, [x, -0.332, 0.027], 10);
        cyl(leg, materials.silver, 0.008, 0.045, [x, -0.332, 0.038], 10);
        ring(leg, materials.teal, 0.016, 0.003, [x, -0.307, 0.027], 'y');
        ring(leg, materials.brass, 0.014, 0.003, [x, -0.357, 0.027], 'y');
      }
      foot(leg, materials, 0.112, 0.205, -0.385);
      break;
    case 6:
      stabilizer(leg, materials, side);
      break;
    case 7:
      digitigrade(leg, materials);
      break;
    case 8:
      flexureRunner(leg, materials);
      break;
    case 9:
      tandemRollers(leg, materials, side);
      break;
    case 10:
      crankstep(leg, materials, side);
      break;
  }
}

export function createLegDesign(materials: MeshvatarMaterials, variantIndex: number): ComponentGroup {
  if (!Number.isInteger(variantIndex) || variantIndex < 0 || variantIndex > 10) throw new RangeError('Leg variantIndex must be 0–10');
  const group = root('legs', [0, 0.405, 0]);
  for (const [sideName, side] of [['left', 1], ['right', -1]] as const) {
    socket(group, `leg.${sideName}`, [side * 0.075, 0, 0], hip);
    const leg = new THREE.Group();
    leg.name = `${sideName} leg design ${variantIndex + 1}`;
    leg.position.x = side * 0.075;
    group.add(leg);
    legVariant(leg, materials, side, variantIndex);
  }
  return group;
}
