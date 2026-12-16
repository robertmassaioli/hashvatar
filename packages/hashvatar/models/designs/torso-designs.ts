import * as THREE from 'three';
import { markSharedGeometry, type ComponentGroup, type PocketPalMaterials, type Vec2, type Vec3 } from './types.js';

const rootAnchor: Vec3 = [0, 0.405, 0];
const sockets = {
  'hip.left': { position: [0.075, 0, 0], profile: 'joint-large-v1', role: 'parent' },
  'hip.right': { position: [-0.075, 0, 0], profile: 'joint-large-v1', role: 'parent' },
  'shoulder.left': { position: [0.165, 0.280, 0], profile: 'joint-medium-v1', role: 'parent' },
  'shoulder.right': { position: [-0.165, 0.280, 0], profile: 'joint-medium-v1', role: 'parent' },
  neck: { position: [0, 0.330, 0], profile: 'joint-small-v1', role: 'parent' },
};

const sphere = markSharedGeometry(new THREE.SphereGeometry(1, 14, 10));
const cylinder = markSharedGeometry(new THREE.CylinderGeometry(1, 1, 1, 16));

function mesh(parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, position: Vec3, scale?: Vec3): THREE.Mesh {
  const result = new THREE.Mesh(geometry, material);
  result.position.set(...position);
  if (scale) result.scale.set(...scale);
  parent.add(result);
  return result;
}

function ball(parent: THREE.Object3D, material: THREE.Material, position: Vec3, size: Vec3): THREE.Mesh {
  return mesh(parent, sphere, material, position, size);
}

function cylinderY(parent: THREE.Object3D, material: THREE.Material, position: Vec3, radius: number, height: number, segments = 16): THREE.Mesh {
  const geometry = segments === 16 ? cylinder : new THREE.CylinderGeometry(1, 1, 1, segments);
  return mesh(parent, geometry, material, position, [radius, height, radius]);
}

function cylinderZ(parent: THREE.Object3D, material: THREE.Material, position: Vec3, radius: number, depth: number, segments = 16): THREE.Mesh {
  const result = cylinderY(parent, material, position, radius, depth, segments);
  result.rotation.x = Math.PI / 2;
  return result;
}

// A rounded front silhouette extruded through Z. Dimensions include the bevel.
function roundedCase(parent: THREE.Object3D, material: THREE.Material, [x, y, z]: Vec3, [width, height, depth]: Vec3, corner = 0.025, bevel = 0.006): THREE.Mesh {
  const w = Math.max(0.008, width - 2 * bevel);
  const h = Math.max(0.008, height - 2 * bevel);
  const r = Math.max(0.002, Math.min(corner - bevel, w / 2 - 0.001, h / 2 - 0.001));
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
    depth: Math.max(0.003, depth - 2 * bevel),
    bevelEnabled: bevel > 0,
    bevelSegments: 2,
    steps: 1,
    bevelSize: bevel,
    bevelThickness: bevel,
    curveSegments: 3,
  });
  geometry.translate(0, 0, -depth / 2);
  return mesh(parent, geometry, material, [x, y, z]);
}

function frontPanel(parent: THREE.Object3D, material: THREE.Material, x: number, y: number, z: number, width: number, height: number, depth = 0.012, corner = 0.012): THREE.Mesh {
  return roundedCase(parent, material, [x, y, z], [width, height, depth], corner, Math.min(0.004, depth / 4));
}

function rib(parent: THREE.Object3D, material: THREE.Material, x: number, y: number, z: number, width: number, height: number, depth: number, angle = 0): THREE.Mesh {
  const part = roundedCase(parent, material, [x, y, z], [width, height, depth], Math.min(width, height) * 0.35, 0.002);
  part.rotation.z = angle;
  return part;
}

function castPlate(parent: THREE.Object3D, material: THREE.Material, outline: readonly Vec2[], back: number, front: number, bevel: number, opening?: readonly Vec2[]): THREE.Mesh {
  const shape = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
  shape.closePath();
  if (opening) {
    const hole = new THREE.Path(opening.map(([x, y]) => new THREE.Vector2(x, y)));
    hole.closePath();
    shape.holes.push(hole);
  }
  return extrudePlate(parent, material, shape, back, front, bevel);
}

function extrudePlate(parent: THREE.Object3D, material: THREE.Material, shape: THREE.Shape, back: number, front: number, bevel: number): THREE.Mesh {
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: front - back - 2 * bevel,
    bevelEnabled: true,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 2,
  });
  return mesh(parent, geometry, material, [0, 0, back + bevel]);
}

function makeBase(group: THREE.Group, materials: PocketPalMaterials): void {
  // A narrow structural waist leaves the hip balls readable on every silhouette.
  roundedCase(group, materials.charcoal, [0, 0.020, 0], [0.190, 0.068, 0.145], 0.030, 0.008);
  roundedCase(group, materials.silver, [0, 0.026, 0.006], [0.166, 0.047, 0.148], 0.026, 0.006);
  for (const x of [-0.075, 0.075]) {
    ball(group, materials.charcoal, [x, 0, 0], [0.024, 0.024, 0.024]);
  }
  for (const x of [-0.165, 0.165]) {
    cylinderZ(group, materials.charcoal, [x, 0.280, 0], 0.020, 0.044);
    cylinderZ(group, materials.silver, [x, 0.280, 0.004], 0.014, 0.047);
    ball(group, materials.charcoal, [x, 0.280, 0], [0.020, 0.020, 0.020]);
  }
  cylinderY(group, materials.charcoal, [0, 0.311, 0], 0.028, 0.020);
  cylinderY(group, materials.brass, [0, 0.321, 0], 0.025, 0.007);
  ball(group, materials.charcoal, [0, 0.330, 0], [0.016, 0.016, 0.016]);
}

function designBulwark(g: THREE.Group, m: PocketPalMaterials): void {
  roundedCase(g, m.teal, [0, 0.166, 0], [0.344, 0.244, 0.226], 0.075, 0.015);
  roundedCase(g, m.orange, [0, 0.273, 0.012], [0.286, 0.067, 0.218], 0.035, 0.010);
  frontPanel(g, m.charcoal, 0, 0.171, 0.119, 0.207, 0.112, 0.018, 0.040);
  frontPanel(g, m.glass, 0, 0.171, 0.131, 0.174, 0.079, 0.010, 0.033);
  frontPanel(g, m.cyan, 0, 0.173, 0.139, 0.124, 0.018, 0.006, 0.009);
  for (const x of [-0.123, 0.123]) {
    rib(g, m.cream, x, 0.148, 0.120, 0.035, 0.106, 0.014);
    cylinderZ(g, m.brass, [x, 0.226, 0.129], 0.009, 0.009, 12);
  }
  roundedCase(g, m.cream, [0, 0.055, 0.006], [0.254, 0.043, 0.155], 0.022, 0.007);
}

function designCourier(g: THREE.Group, m: PocketPalMaterials): void {
  // Slim vertical core with two oversized side canisters and a rear courier rack.
  roundedCase(g, m.cream, [0, 0.170, 0], [0.188, 0.282, 0.177], 0.084, 0.012);
  roundedCase(g, m.orange, [0, 0.210, 0.014], [0.150, 0.145, 0.178], 0.063, 0.012);
  for (const x of [-0.114, 0.114]) {
    cylinderY(g, m.charcoal, [x, 0.172, -0.005], 0.044, 0.237, 12);
    cylinderY(g, m.teal, [x, 0.173, 0.002], 0.038, 0.222, 12);
    cylinderY(g, m.silver, [x, 0.285, 0.002], 0.039, 0.018, 12);
    frontPanel(g, m.cream, x, 0.165, 0.041, 0.028, 0.112, 0.008, 0.012);
  }
  frontPanel(g, m.charcoal, 0, 0.211, 0.110, 0.111, 0.081, 0.018, 0.022);
  frontPanel(g, m.glass, 0, 0.211, 0.123, 0.083, 0.050, 0.009, 0.014);
  for (let i = 0; i < 3; i += 1) rib(g, m.cyan, -0.025 + i * 0.025, 0.211, 0.130, 0.010, 0.034, 0.004);
  roundedCase(g, m.orange, [0, 0.179, -0.106], [0.166, 0.204, 0.066], 0.023, 0.009);
  for (const y of [0.116, 0.147, 0.178, 0.209, 0.240]) rib(g, m.charcoal, 0, y, -0.143, 0.127, 0.008, 0.004);
}

function designReactor(g: THREE.Group, m: PocketPalMaterials): void {
  // Rounded capsule body, with a large concentric reactor lens as the focal point.
  ball(g, m.teal, [0, 0.165, 0], [0.166, 0.145, 0.119]);
  ball(g, m.orange, [0, 0.266, 0], [0.129, 0.050, 0.093]);
  cylinderZ(g, m.charcoal, [0, 0.171, 0.103], 0.073, 0.031, 20);
  cylinderZ(g, m.silver, [0, 0.171, 0.121], 0.060, 0.020, 20);
  cylinderZ(g, m.glass, [0, 0.171, 0.135], 0.046, 0.013, 20);
  cylinderZ(g, m.cyan, [0, 0.171, 0.144], 0.025, 0.009, 16);
  ball(g, m.cream, [0, 0.171, 0.150], [0.010, 0.010, 0.006]);
  for (let i = 0; i < 8; i += 1) {
    const angle = i * Math.PI / 4;
    const x = Math.cos(angle) * 0.089;
    const y = 0.171 + Math.sin(angle) * 0.089;
    cylinderZ(g, i % 2 ? m.brass : m.charcoal, [x, y, 0.100], 0.007, 0.012, 10);
  }
  roundedCase(g, m.cream, [0, 0.055, 0], [0.223, 0.039, 0.142], 0.018, 0.006);
  for (const x of [-0.127, 0.127]) ball(g, m.orange, [x, 0.261, 0], [0.042, 0.048, 0.080]);
}

function designSplitArmor(g: THREE.Group, m: PocketPalMaterials): void {
  castPlate(g, m.charcoal, [
    [-0.057, 0.050], [0.050, 0.048], [0.073, 0.117], [0.034, 0.232],
    [0.030, 0.304], [-0.034, 0.303], [-0.066, 0.234], [-0.079, 0.120],
  ], -0.122, 0.106, 0.008);
  roundedCase(g, m.silver, [0, 0.294, -0.006], [0.312, 0.032, 0.060], 0.015, 0.007);
  rib(g, m.teal, 0.014, 0.161, -0.125, 0.025, 0.154, 0.014, 0.16);

  castPlate(g, m.teal, [
    [-0.134, 0.273], [-0.105, 0.308], [-0.039, 0.303], [0.064, 0.213],
    [-0.050, 0.112], [-0.107, 0.122], [-0.128, 0.164],
  ], 0.098, 0.122, 0.009);
  castPlate(g, m.cream, [
    [-0.127, 0.270], [-0.103, 0.300], [-0.047, 0.295], [0.048, 0.215],
    [-0.048, 0.129], [-0.098, 0.137], [-0.119, 0.173],
  ], 0.117, 0.139, 0.007);
  castPlate(g, m.orange, [
    [-0.033, 0.100], [0.090, 0.219], [0.124, 0.195], [0.111, 0.127],
    [0.065, 0.059], [-0.007, 0.051],
  ], 0.098, 0.131, 0.008);
  castPlate(g, m.teal, [
    [-0.013, 0.097], [0.087, 0.194], [0.103, 0.183], [0.095, 0.137], [0.038, 0.079],
  ], 0.127, 0.138, 0.003);

  rib(g, m.charcoal, -0.065, 0.245, 0.141, 0.060, 0.011, 0.008, -0.66);
  rib(g, m.cyan, -0.065, 0.245, 0.147, 0.042, 0.004, 0.006, -0.66);
  for (const [x, y, z] of ([[-0.102, 0.269, 0.141], [-0.061, 0.150, 0.141], [0.081, 0.171, 0.140]] as Vec3[])) {
    cylinderZ(g, m.brass, [x, y, z], 0.006, 0.008, 12);
  }
}

function designPackframe(g: THREE.Group, m: PocketPalMaterials): void {
  // Deep rear pack dominates the three-quarter silhouette; front gets two cargo drawers.
  roundedCase(g, m.charcoal, [0, 0.183, -0.064], [0.246, 0.230, 0.146], 0.034, 0.008);
  roundedCase(g, m.teal, [0, 0.194, -0.108], [0.222, 0.184, 0.062], 0.026, 0.006);
  for (let i = 0; i < 5; i += 1) {
    rib(g, m.silver, -0.075 + i * 0.0375, 0.190, -0.141, 0.010, 0.135, 0.004);
  }
  for (const x of [-0.080, 0.080]) {
    roundedCase(g, m.orange, [x, 0.195, 0.100], [0.128, 0.105, 0.073], 0.018, 0.008);
    frontPanel(g, m.cream, x, 0.196, 0.143, 0.086, 0.060, 0.009, 0.012);
    frontPanel(g, m.charcoal, x, 0.196, 0.150, 0.047, 0.009, 0.004, 0.003);
  }
  roundedCase(g, m.cream, [0, 0.273, 0.014], [0.230, 0.045, 0.152], 0.017, 0.007);
  for (const x of [-0.115, 0.115]) cylinderY(g, m.brass, [x, 0.145, -0.019], 0.018, 0.115, 12);
}

function designOpenFrame(g: THREE.Group, m: PocketPalMaterials): void {
  const outline: Vec2[] = [
    [-0.078, 0.045], [0.078, 0.045], [0.113, 0.095], [0.160, 0.206], [0.141, 0.269],
    [0.061, 0.304], [-0.061, 0.304], [-0.141, 0.269], [-0.160, 0.206], [-0.113, 0.095],
  ];
  const opening: Vec2[] = [
    [-0.048, 0.087], [0.048, 0.087], [0.076, 0.120], [0.114, 0.209], [0.102, 0.240],
    [0.053, 0.262], [-0.053, 0.262], [-0.102, 0.240], [-0.114, 0.209], [-0.076, 0.120],
  ];
  // Stagger the frames in depth and width to clear the forearm shells and rear arm spines.
  castPlate(g, m.orange, outline, 0.102, 0.146, 0.007, opening);
  castPlate(g, m.teal, outline, -0.123, -0.087, 0.006, opening).scale.x = 0.80;

  for (const side of [-1, 1]) {
    for (const [x, y] of ([[0.095, 0.275], [0.080, 0.105]] as Vec2[])) {
      cylinderZ(g, m.charcoal, [side * x, y, 0.011], 0.011, 0.238, 12);
      cylinderZ(g, m.silver, [side * x, y, -0.004], 0.015, 0.074, 12);
      cylinderZ(g, m.brass, [side * x, y, 0.147], 0.009, 0.006, 12);
    }
    roundedCase(g, m.charcoal, [side * 0.120, 0.292, -0.028], [0.094, 0.024, 0.093], 0.010, 0.004);
  }
  roundedCase(g, m.cream, [0, 0.287, 0.008], [0.174, 0.030, 0.233], 0.012, 0.005);
  roundedCase(g, m.charcoal, [0, 0.060, 0.009], [0.138, 0.033, 0.219], 0.014, 0.005);
  frontPanel(g, m.charcoal, 0, 0.274, 0.141, 0.076, 0.030, 0.028, 0.010);
  for (const x of [-0.021, 0, 0.021]) {
    frontPanel(g, m.cyan, x, 0.273, 0.156, 0.011, 0.008, 0.006, 0.003);
  }
}

function designShield(g: THREE.Group, m: PocketPalMaterials): void {
  // A tapered, badge-like shield with diagonal racing stripes and a low belt.
  roundedCase(g, m.charcoal, [0, 0.182, -0.031], [0.128, 0.180, 0.176], 0.028, 0.008);
  for (const x of [-0.036, 0, 0.036]) rib(g, m.silver, x, 0.186, -0.126, 0.008, 0.110, 0.006);
  const shieldShape = new THREE.Shape();
  shieldShape.moveTo(-0.145, 0.302);
  shieldShape.quadraticCurveTo(0, 0.333, 0.145, 0.302);
  shieldShape.lineTo(0.167, 0.184);
  shieldShape.quadraticCurveTo(0.148, 0.112, 0, 0.073);
  shieldShape.quadraticCurveTo(-0.148, 0.112, -0.167, 0.184);
  shieldShape.closePath();
  const shieldGeo = new THREE.ExtrudeGeometry(shieldShape, { depth: 0.174, bevelEnabled: true, bevelSegments: 3, bevelSize: 0.012, bevelThickness: 0.012, curveSegments: 5 });
  shieldGeo.translate(0, 0, -0.087);
  mesh(g, shieldGeo, m.teal, [0, 0, 0]);
  frontPanel(g, m.charcoal, 0, 0.190, 0.103, 0.203, 0.099, 0.017, 0.036);
  frontPanel(g, m.glass, 0, 0.190, 0.115, 0.171, 0.069, 0.010, 0.027);
  for (let i = 0; i < 4; i += 1) {
    const stripe = rib(g, i % 2 ? m.orange : m.cream, -0.079 + i * 0.052, 0.201, 0.125, 0.020, 0.121, 0.009, 0.16);
    stripe.position.y += (i - 1.5) * -0.004;
  }
  roundedCase(g, m.orange, [0, 0.054, 0], [0.225, 0.043, 0.145], 0.020, 0.007);
  for (const x of [-0.135, 0.135]) ball(g, m.brass, [x, 0.287, 0.025], [0.013, 0.013, 0.013]);
}

function designTwinModule(g: THREE.Group, m: PocketPalMaterials): void {
  // Offset side pods and a compact bridge create a lopsided, instrumented silhouette.
  roundedCase(g, m.charcoal, [0, 0.168, -0.005], [0.236, 0.228, 0.166], 0.028, 0.008);
  roundedCase(g, m.cream, [-0.088, 0.165, 0.025], [0.134, 0.234, 0.203], 0.054, 0.010);
  roundedCase(g, m.orange, [0.088, 0.169, 0.016], [0.142, 0.212, 0.185], 0.032, 0.009);
  for (const [x, material] of [[-0.088, m.teal], [0.088, m.charcoal]] as [number, THREE.Material][]) {
    frontPanel(g, material, x, 0.181, 0.136, 0.092, 0.136, 0.013, 0.030);
  }
  frontPanel(g, m.glass, -0.088, 0.184, 0.146, 0.060, 0.081, 0.009, 0.023);
  for (let i = 0; i < 4; i += 1) rib(g, m.cyan, -0.112 + i * 0.016, 0.184, 0.153, 0.006, 0.055, 0.004);
  cylinderZ(g, m.brass, [0.088, 0.169, 0.124], 0.040, 0.028, 16);
  cylinderZ(g, m.glass, [0.088, 0.169, 0.143], 0.027, 0.014, 16);
  roundedCase(g, m.teal, [0, 0.282, 0.002], [0.270, 0.037, 0.151], 0.015, 0.006);
  roundedCase(g, m.silver, [0, 0.060, 0.005], [0.250, 0.038, 0.150], 0.014, 0.006);
}

function designBellows(g: THREE.Group, m: PocketPalMaterials): void {
  const coreProfile = [
    [0, 0.038], [0.073, 0.038], [0.108, 0.061], [0.108, 0.090], [0.097, 0.133],
    [0.084, 0.175], [0.070, 0.221], [0.061, 0.249], [0, 0.249],
  ];
  const core = new THREE.LatheGeometry(coreProfile.map(([r, y]) => new THREE.Vector2(r, y)), 12);
  mesh(g, core, m.charcoal, [0, 0, -0.003], [1, 1, 0.84]);
  for (const [index, radius] of [0.145, 0.129, 0.113, 0.097].entries()) {
    const profile = [
      [0, 0], [radius - 0.013, 0], [radius - 0.005, 0.006], [radius, 0.013],
      [radius - 0.003, 0.020], [radius - 0.020, 0.032], [0, 0.032],
    ];
    const flange = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 12);
    mesh(g, flange, index === 0 ? m.cream : m.teal, [0, 0.057 + index * 0.043, -0.003], [1, 1, 0.90]);
  }

  castPlate(g, m.orange, [
    [-0.149, 0.281], [-0.120, 0.301], [0.120, 0.301], [0.149, 0.281],
    [0.096, 0.253], [0.064, 0.227], [-0.064, 0.227], [-0.096, 0.253],
  ], -0.081, 0.088, 0.007);
  frontPanel(g, m.charcoal, 0, 0.260, 0.086, 0.126, 0.029, 0.017, 0.010);
  for (const x of [-0.040, 0, 0.040]) {
    cylinderZ(g, m.brass, [x, 0.260, 0.094], 0.009, 0.008, 12);
    cylinderZ(g, m.cyan, [x, 0.260, 0.099], 0.004, 0.003, 10);
  }
}

function designCrossbrace(g: THREE.Group, m: PocketPalMaterials): void {
  roundedCase(g, m.charcoal, [0, 0.177, -0.079], [0.116, 0.259, 0.124], 0.027, 0.007);
  for (const x of [-0.029, 0, 0.029]) {
    rib(g, m.silver, x, 0.177, -0.143, 0.008, 0.145, 0.006);
  }

  castPlate(g, m.teal, [
    [-0.145, 0.285], [-0.109, 0.303], [0, 0.210], [0.109, 0.303], [0.145, 0.285],
    [0.139, 0.260], [0.058, 0.177], [0.130, 0.098], [0.119, 0.073], [0.092, 0.065],
    [0, 0.140], [-0.092, 0.065], [-0.119, 0.073], [-0.130, 0.098], [-0.058, 0.177], [-0.139, 0.260],
  ], -0.074, 0.110, 0.007);
  for (const side of [-1, 1]) {
    rib(g, m.cream, side * 0.085, 0.248, 0.111, 0.083, 0.014, 0.011, side * 0.73);
    rib(g, m.cream, side * 0.077, 0.114, 0.111, 0.065, 0.014, 0.011, -side * 0.77);
    for (const [x, y] of ([[0.124, 0.279], [0.107, 0.088]] as Vec2[])) {
      cylinderZ(g, m.brass, [side * x, y, 0.110], 0.008, 0.011, 12);
    }
  }
  frontPanel(g, m.orange, 0, 0.176, 0.123, 0.094, 0.094, 0.034, 0.013).rotation.z = Math.PI / 4;
  frontPanel(g, m.charcoal, 0, 0.176, 0.140, 0.064, 0.064, 0.014, 0.010).rotation.z = Math.PI / 4;
  rib(g, m.cyan, 0, 0.176, 0.147, 0.047, 0.010, 0.006);
}

function designGyroscope(g: THREE.Group, m: PocketPalMaterials): void {
  castPlate(g, m.charcoal, [
    [-0.154, 0.268], [-0.145, 0.289], [-0.050, 0.309], [0.050, 0.309],
    [0.145, 0.289], [0.154, 0.268], [0.096, 0.256], [-0.096, 0.256],
  ], -0.055, 0.050, 0.007);
  roundedCase(g, m.charcoal, [0, 0.059, 0.001], [0.149, 0.053, 0.122], 0.021, 0.007);
  roundedCase(g, m.silver, [0, 0.054, 0.059], [0.103, 0.025, 0.024], 0.011, 0.005);

  // The outer gimbal tilts across the chassis and leaves space around the rotor.
  const gimbal = new THREE.Group();
  gimbal.position.set(0, 0.174, 0.003);
  gimbal.rotation.set(0.10, -0.48, -0.36);
  gimbal.scale.set(1.17, 0.93, 1);
  g.add(gimbal);
  mesh(gimbal, new THREE.TorusGeometry(0.125, 0.019, 12, 48), m.teal, [0, 0, 0]);
  const accent = new THREE.TorusGeometry(0.125, 0.008, 8, 16, Math.PI / 2);
  mesh(gimbal, accent, m.cream, [0, 0, 0.014]).rotation.z = 0.24;
  mesh(gimbal, accent, m.cream, [0, 0, 0.014]).rotation.z = Math.PI + 0.24;

  for (const side of [-1, 1]) {
    const trunnion = cylinderY(gimbal, m.charcoal, [side * 0.087, 0, 0], 0.014, 0.076);
    trunnion.rotation.z = Math.PI / 2;
    const bearing = cylinderY(gimbal, m.brass, [side * 0.126, 0, 0], 0.024, 0.021);
    bearing.rotation.z = Math.PI / 2;
  }

  const innerRing = mesh(g, new THREE.TorusGeometry(0.069, 0.009, 10, 32), m.silver, [0, 0.174, 0.002]);
  innerRing.rotation.set(-0.20, 1.03, -0.31);
  ball(g, m.orange, [0, 0.174, 0.003], [0.062, 0.055, 0.088]);
  cylinderZ(g, m.charcoal, [0, 0.174, -0.098], 0.043, 0.049, 20);
  cylinderZ(g, m.silver, [0, 0.174, -0.122], 0.027, 0.012, 20);
  frontPanel(g, m.glass, 0, 0.174, 0.098, 0.091, 0.039, 0.028, 0.016);
  for (const x of [-0.023, 0, 0.023]) {
    frontPanel(g, m.cyan, x, 0.174, 0.114, 0.010, 0.021, 0.006, 0.004);
  }
}

function designMantle(g: THREE.Group, m: PocketPalMaterials): void {
  roundedCase(g, m.charcoal, [0, 0.117, -0.006], [0.117, 0.147, 0.124], 0.025, 0.008);
  frontPanel(g, m.teal, 0, 0.113, 0.058, 0.055, 0.100, 0.017, 0.016);
  for (const x of [-0.040, 0.040]) {
    cylinderY(g, m.silver, [x, 0.115, 0.051], 0.010, 0.133);
    cylinderY(g, m.brass, [x, 0.084, 0.051], 0.015, 0.067);
    cylinderY(g, m.charcoal, [x, 0.136, 0.051], 0.013, 0.015);
  }

  // A broad cowl puts the mass high and tapers into the exposed pistons.
  const cowl = new THREE.Shape();
  cowl.moveTo(-0.143, 0.301);
  cowl.quadraticCurveTo(-0.158, 0.298, -0.142, 0.285);
  cowl.quadraticCurveTo(-0.100, 0.266, -0.090, 0.230);
  cowl.quadraticCurveTo(-0.080, 0.206, -0.063, 0.183);
  cowl.quadraticCurveTo(0, 0.169, 0.063, 0.183);
  cowl.quadraticCurveTo(0.080, 0.206, 0.090, 0.230);
  cowl.quadraticCurveTo(0.100, 0.266, 0.142, 0.285);
  cowl.quadraticCurveTo(0.158, 0.298, 0.143, 0.301);
  cowl.quadraticCurveTo(0.074, 0.308, 0, 0.294);
  cowl.quadraticCurveTo(-0.074, 0.308, -0.143, 0.301);
  cowl.closePath();
  extrudePlate(g, m.cream, cowl, -0.124, 0.119, 0.014);

  castPlate(g, m.teal, [
    [-0.121, 0.277], [-0.075, 0.277], [-0.044, 0.245], [0.044, 0.245],
    [0.075, 0.277], [0.121, 0.277], [0.100, 0.248], [0.054, 0.217],
    [-0.054, 0.217], [-0.100, 0.248],
  ], 0.114, 0.133, 0.005);
  frontPanel(g, m.charcoal, 0, 0.231, 0.134, 0.072, 0.014, 0.006, 0.005);
  frontPanel(g, m.cyan, 0, 0.231, 0.137, 0.052, 0.005, 0.003, 0.002);
  frontPanel(g, m.charcoal, 0, 0.251, -0.124, 0.172, 0.056, 0.019, 0.016);
  for (const x of [-0.056, -0.028, 0, 0.028, 0.056]) {
    rib(g, m.orange, x, 0.252, -0.133, 0.013, 0.031, 0.008, -0.27);
  }
}

function designKeel(g: THREE.Group, m: PocketPalMaterials): void {
  // Build the low hull in plan, with a flat stern and a prow that projects forward.
  const hull = new THREE.Group();
  hull.position.y = 0.148;
  hull.rotation.x = Math.PI / 2;
  g.add(hull);
  const outline: Vec2[] = [
    [-0.083, -0.124], [0.083, -0.124], [0.110, -0.073], [0.104, 0.024],
    [0.067, 0.090], [0, 0.147], [-0.067, 0.090], [-0.104, 0.024], [-0.110, -0.073],
  ];
  castPlate(hull, m.teal, outline, -0.001, 0.073, 0.011);
  const skid = castPlate(hull, m.charcoal, outline, 0.060, 0.105, 0.010);
  skid.scale.set(0.83, 0.83, 1);
  castPlate(hull, m.cream, [
    [-0.058, -0.024], [0.058, -0.024], [0.051, 0.065], [0, 0.123], [-0.051, 0.065],
  ], -0.010, 0.009, 0.004);
  castPlate(hull, m.orange, [
    [-0.025, 0.046], [0, 0.063], [0.025, 0.046], [0.022, 0.073], [0, 0.099], [-0.022, 0.073],
  ], -0.014, -0.007, 0.002);

  for (const x of [-0.049, 0.049]) {
    cylinderZ(g, m.charcoal, [x, 0.105, -0.128], 0.015, 0.024);
    cylinderZ(g, m.brass, [x, 0.105, -0.138], 0.010, 0.008);
  }
  roundedCase(g, m.charcoal, [0, 0.211, -0.044], [0.084, 0.148, 0.072], 0.022, 0.008);
  for (const x of [-0.032, 0.032]) {
    cylinderY(g, m.silver, [x, 0.212, 0.014], 0.009, 0.127);
    cylinderY(g, m.brass, [x, 0.167, 0.014], 0.014, 0.041);
  }
  cylinderY(g, m.silver, [0, 0.283, 0], 0.010, 0.313).rotation.z = Math.PI / 2;
  castPlate(g, m.orange, [
    [-0.111, 0.278], [-0.090, 0.294], [-0.048, 0.301], [0.048, 0.301],
    [0.090, 0.294], [0.111, 0.278], [0.076, 0.266], [0.045, 0.255],
    [-0.045, 0.255], [-0.076, 0.266],
  ], -0.059, 0.038, 0.007);
  frontPanel(g, m.charcoal, 0, 0.279, 0.040, 0.064, 0.021, 0.015, 0.007);
  frontPanel(g, m.cyan, 0, 0.279, 0.048, 0.040, 0.008, 0.004, 0.003);
}

function designConduit(g: THREE.Group, m: PocketPalMaterials): void {
  roundedCase(g, m.charcoal, [0, 0.291, -0.046], [0.110, 0.037, 0.181], 0.016, 0.007);
  for (const side of [-1, 1]) {
    const brace = cylinderY(g, m.silver, [side * 0.092, 0.287, 0], 0.010, 0.135);
    brace.rotation.z = side * -1.49;
  }
  roundedCase(g, m.teal, [0, 0.053, -0.025], [0.121, 0.035, 0.109], 0.016, 0.006);

  // The manifold sweeps out from the rear yoke, across the chest, and back to the waist.
  const path = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.020, 0.281, -0.088),
    new THREE.Vector3(0.072, 0.246, -0.030),
    new THREE.Vector3(0.077, 0.215, 0.050),
    new THREE.Vector3(0.028, 0.177, 0.093),
    new THREE.Vector3(-0.063, 0.131, 0.085),
    new THREE.Vector3(-0.073, 0.089, 0.029),
    new THREE.Vector3(-0.017, 0.060, -0.034),
  ]);
  mesh(g, new THREE.TubeGeometry(path, 44, 0.034, 14), m.orange, [0, 0, 0]);

  const up = new THREE.Vector3(0, 1, 0);
  for (const [at, radius, length, material] of [
    [0, 0.038, 0.021, m.charcoal],
    [0.186, 0.040, 0.016, m.brass],
    [0.480, 0.041, 0.021, m.charcoal],
    [0.480, 0.043, 0.005, m.cyan],
    [0.810, 0.039, 0.015, m.cream],
    [1, 0.037, 0.017, m.charcoal],
  ] as [number, number, number, THREE.Material][]) {
    const cuff = cylinderY(g, material, path.getPointAt(at).toArray(), radius, length);
    cuff.quaternion.setFromUnitVectors(up, path.getTangentAt(at));
  }
}

const designs = [
  designBulwark,
  designCourier,
  designReactor,
  designSplitArmor,
  designPackframe,
  designOpenFrame,
  designShield,
  designTwinModule,
  designBellows,
  designCrossbrace,
  designGyroscope,
  designMantle,
  designKeel,
  designConduit,
];

/** Create a Pocket Pal torso silhouette. */
export function createTorsoDesign(materials: PocketPalMaterials, variantIndex: number): ComponentGroup {
  if (!Number.isInteger(variantIndex) || variantIndex < 0 || variantIndex >= designs.length) {
    throw new RangeError(`Torso variant index must be an integer from 0 to ${designs.length - 1}`);
  }
  const group = new THREE.Group();
  group.name = `Pocket Pal torso ${String(variantIndex + 1).padStart(2, '0')}`;
  group.userData = {
    slotId: 'torso',
    rootAnchor: [...rootAnchor],
    sockets: Object.fromEntries(Object.entries(sockets).map(([id, socket]) => [id, {
      position: [...socket.position],
      profile: socket.profile,
      role: socket.role,
    }])),
  };
  makeBase(group, materials);
  designs[variantIndex]!(group, materials);
  return group as ComponentGroup;
}
