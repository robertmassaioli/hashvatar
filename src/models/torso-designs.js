import * as THREE from 'three';

const rootAnchor = [0, 0.405, 0];
const sockets = {
  'hip.left': { position: [0.075, 0, 0], profile: 'joint-large-v1', role: 'parent' },
  'hip.right': { position: [-0.075, 0, 0], profile: 'joint-large-v1', role: 'parent' },
  'shoulder.left': { position: [0.165, 0.280, 0], profile: 'joint-medium-v1', role: 'parent' },
  'shoulder.right': { position: [-0.165, 0.280, 0], profile: 'joint-medium-v1', role: 'parent' },
  neck: { position: [0, 0.330, 0], profile: 'joint-small-v1', role: 'parent' },
};

const sphere = new THREE.SphereGeometry(1, 14, 10);
const cylinder = new THREE.CylinderGeometry(1, 1, 1, 16);

function mesh(parent, geometry, material, position, scale) {
  const result = new THREE.Mesh(geometry, material);
  result.position.set(...position);
  if (scale) result.scale.set(...scale);
  parent.add(result);
  return result;
}

function ball(parent, material, position, size) {
  return mesh(parent, sphere, material, position, size);
}

function cylinderY(parent, material, position, radius, height, segments = 16) {
  const geometry = segments === 16 ? cylinder : new THREE.CylinderGeometry(1, 1, 1, segments);
  return mesh(parent, geometry, material, position, [radius, height, radius]);
}

function cylinderZ(parent, material, position, radius, depth, segments = 16) {
  const result = cylinderY(parent, material, position, radius, depth, segments);
  result.rotation.x = Math.PI / 2;
  return result;
}

// A rounded front silhouette extruded through Z. Dimensions include the bevel.
function roundedCase(parent, material, [x, y, z], [width, height, depth], corner = 0.025, bevel = 0.006) {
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

function frontPanel(parent, material, x, y, z, width, height, depth = 0.012, corner = 0.012) {
  return roundedCase(parent, material, [x, y, z], [width, height, depth], corner, Math.min(0.004, depth / 4));
}

function rib(parent, material, x, y, z, width, height, depth, angle = 0) {
  const part = roundedCase(parent, material, [x, y, z], [width, height, depth], Math.min(width, height) * 0.35, 0.002);
  part.rotation.z = angle;
  return part;
}

function makeBase(group, materials) {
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

function designBulwark(g, m) {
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

function designCourier(g, m) {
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

function designReactor(g, m) {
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

function designSplitArmor(g, m) {
  // Two offset chest shields frame an exposed, ribbed center spine.
  roundedCase(g, m.charcoal, [0, 0.167, -0.005], [0.224, 0.239, 0.174], 0.035, 0.010);
  roundedCase(g, m.silver, [0, 0.177, -0.037], [0.172, 0.178, 0.168], 0.025, 0.007);
  for (const y of [0.128, 0.160, 0.192, 0.224]) rib(g, m.charcoal, 0, y, -0.127, 0.112, 0.008, 0.006);
  for (const side of [-1, 1]) {
    const plate = roundedCase(g, side < 0 ? m.orange : m.cream,
      [side * 0.075, 0.190, 0.099], [0.148, 0.210, 0.040], 0.045, 0.008);
    plate.rotation.z = side * -0.10;
    frontPanel(g, side < 0 ? m.cream : m.teal, side * 0.075, 0.186, 0.124, 0.098, 0.061, 0.012, 0.024);
    for (let i = 0; i < 3; i += 1) rib(g, m.charcoal, side * (0.075 + i * 0.014), 0.186, 0.133, 0.006, 0.040, 0.004);
    cylinderZ(g, m.brass, [side * 0.126, 0.271, 0.132], 0.009, 0.009, 12);
  }
  roundedCase(g, m.teal, [0, 0.252, 0.037], [0.245, 0.050, 0.160], 0.022, 0.007);
  roundedCase(g, m.orange, [0, 0.067, 0.017], [0.219, 0.040, 0.147], 0.015, 0.005);
  for (const x of [-0.018, 0.018]) rib(g, m.silver, x, 0.156, 0.121, 0.011, 0.135, 0.010);
}

function designPackframe(g, m) {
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

function designOpenFrame(g, m) {
  // Twin armored uprights leave an unmistakable open window through the chest.
  roundedCase(g, m.charcoal, [0, 0.170, -0.008], [0.302, 0.229, 0.156], 0.030, 0.008);
  for (const x of [-0.105, 0.105]) {
    roundedCase(g, m.orange, [x, 0.174, 0.032], [0.094, 0.221, 0.205], 0.041, 0.011);
    frontPanel(g, m.teal, x, 0.195, 0.143, 0.064, 0.120, 0.012, 0.026);
    for (let i = 0; i < 3; i += 1) rib(g, m.cream, x, 0.143 + i * 0.034, 0.153, 0.043, 0.009, 0.006);
  }
  roundedCase(g, m.cream, [0, 0.272, 0.030], [0.270, 0.050, 0.199], 0.023, 0.008);
  roundedCase(g, m.teal, [0, 0.064, 0.025], [0.257, 0.044, 0.184], 0.017, 0.006);
  cylinderZ(g, m.brass, [0, 0.169, 0.092], 0.047, 0.031, 16);
  cylinderZ(g, m.charcoal, [0, 0.169, 0.111], 0.036, 0.019, 16);
  cylinderZ(g, m.glass, [0, 0.169, 0.126], 0.025, 0.014, 16);
  cylinderZ(g, m.cyan, [0, 0.169, 0.135], 0.012, 0.008, 12);
}

function designShield(g, m) {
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

function designTwinModule(g, m) {
  // Offset side pods and a compact bridge create a lopsided, instrumented silhouette.
  roundedCase(g, m.charcoal, [0, 0.168, -0.005], [0.236, 0.228, 0.166], 0.028, 0.008);
  roundedCase(g, m.cream, [-0.088, 0.165, 0.025], [0.134, 0.234, 0.203], 0.054, 0.010);
  roundedCase(g, m.orange, [0.088, 0.169, 0.016], [0.142, 0.212, 0.185], 0.032, 0.009);
  for (const [x, material] of [[-0.088, m.teal], [0.088, m.charcoal]]) {
    frontPanel(g, material, x, 0.181, 0.136, 0.092, 0.136, 0.013, 0.030);
  }
  frontPanel(g, m.glass, -0.088, 0.184, 0.146, 0.060, 0.081, 0.009, 0.023);
  for (let i = 0; i < 4; i += 1) rib(g, m.cyan, -0.112 + i * 0.016, 0.184, 0.153, 0.006, 0.055, 0.004);
  cylinderZ(g, m.brass, [0.088, 0.169, 0.124], 0.040, 0.028, 16);
  cylinderZ(g, m.glass, [0.088, 0.169, 0.143], 0.027, 0.014, 16);
  roundedCase(g, m.teal, [0, 0.282, 0.002], [0.270, 0.037, 0.151], 0.015, 0.006);
  roundedCase(g, m.silver, [0, 0.060, 0.005], [0.250, 0.038, 0.150], 0.014, 0.006);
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
];

/** Create one of eight original Pocket Pal torso silhouettes. */
export function createTorsoDesign(materials, variantIndex) {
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
  designs[variantIndex](group, materials);
  return group;
}
