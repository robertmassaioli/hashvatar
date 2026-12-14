import * as THREE from 'three';

const FACE_MOUNT = 'face-mount-v1';
const sphere = new THREE.SphereGeometry(1, 14, 10);

function createRoot() {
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
  return group;
}

function roundedBox(parent, material, [width, height, depth], [x, y, z], radius = 0.025) {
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

function orb(parent, material, position, scale, segments = 14) {
  const geometry = segments === 14 ? sphere : new THREE.SphereGeometry(1, segments, 9);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...position);
  mesh.scale.set(...scale);
  parent.add(mesh);
  return mesh;
}

function cylinder(parent, material, position, radius, height, axis = 'y', segments = 12) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, segments), material);
  mesh.position.set(...position);
  if (axis === 'z') mesh.rotation.x = Math.PI / 2;
  if (axis === 'x') mesh.rotation.z = Math.PI / 2;
  parent.add(mesh);
  return mesh;
}

function neckRing(group, materials, style = 0) {
  const width = style === 2 ? 0.214 : 0.194;
  roundedBox(group, materials.charcoal, [width, 0.035, 0.178], [0, 0.020, -0.004], 0.032);
  roundedBox(group, materials.silver, [width - 0.025, 0.018, 0.180], [0, 0.041, -0.003], 0.027);
  for (const x of [-0.071, 0.071]) {
    cylinder(group, materials.brass, [x, 0.026, 0.091], 0.008, 0.004, 'z', 8);
  }
}

function frontFrame(group, materials, width = 0.270, height = 0.168, y = 0.132) {
  // Four separate rails leave every eye, nose and mouth datum clear for its module.
  const rail = 0.020;
  roundedBox(group, materials.charcoal, [width, rail, 0.020], [0, y + height / 2, 0.104], 0.009);
  roundedBox(group, materials.charcoal, [width, rail, 0.020], [0, y - height / 2, 0.104], 0.009);
  for (const side of [-1, 1]) {
    roundedBox(group, materials.charcoal, [rail, height, 0.020], [side * (width / 2 - rail / 2), y, 0.104], 0.009);
  }
}

function designRoundHelmet(g, m) {
  orb(g, m.orange, [0, 0.132, -0.002], [0.146, 0.118, 0.112], 18);
  roundedBox(g, m.cream, [0.246, 0.172, 0.034], [0, 0.130, 0.090], 0.046);
  frontFrame(g, m, 0.278, 0.188, 0.132);
  for (const side of [-1, 1]) {
    cylinder(g, m.teal, [side * 0.137, 0.128, 0], 0.038, 0.018, 'x', 12);
    cylinder(g, m.brass, [side * 0.148, 0.128, 0], 0.022, 0.005, 'x', 10);
  }
}

function designBucket(g, m) {
  roundedBox(g, m.orange, [0.294, 0.209, 0.218], [0, 0.132, -0.002], 0.018);
  roundedBox(g, m.teal, [0.288, 0.034, 0.219], [0, 0.229, 0], 0.014);
  roundedBox(g, m.cream, [0.228, 0.166, 0.022], [0, 0.130, 0.108], 0.009);
  frontFrame(g, m, 0.268, 0.184, 0.130);
  for (const side of [-1, 1]) {
    roundedBox(g, m.charcoal, [0.030, 0.125, 0.150], [side * 0.132, 0.130, -0.004], 0.010);
    roundedBox(g, m.silver, [0.010, 0.064, 0.008], [side * 0.143, 0.132, 0.062], 0.004);
  }
}

function designDome(g, m) {
  orb(g, m.cream, [0, 0.131, 0.003], [0.143, 0.119, 0.112], 20);
  orb(g, m.orange, [0, 0.154, -0.005], [0.145, 0.094, 0.116], 20);
  roundedBox(g, m.teal, [0.252, 0.024, 0.102], [0, 0.211, 0.070], 0.010);
  roundedBox(g, m.cream, [0.230, 0.148, 0.027], [0, 0.127, 0.098], 0.036);
  frontFrame(g, m, 0.276, 0.180, 0.131);
  for (const side of [-1, 1]) {
    orb(g, m.charcoal, [side * 0.127, 0.070, 0.057], [0.019, 0.035, 0.025], 10);
    orb(g, m.brass, [side * 0.130, 0.069, 0.080], [0.006, 0.010, 0.006], 8);
  }
}

function designSplitArmor(g, m) {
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

function designTallCrown(g, m) {
  roundedBox(g, m.orange, [0.272, 0.184, 0.205], [0, 0.104, 0], 0.050);
  roundedBox(g, m.teal, [0.224, 0.044, 0.190], [0, 0.216, -0.003], 0.018);
  roundedBox(g, m.cream, [0.250, 0.146, 0.028], [0, 0.113, 0.094], 0.033);
  roundedBox(g, m.charcoal, [0.254, 0.024, 0.022], [0, 0.200, 0.095], 0.009);
  for (const side of [-1, 1]) {
    roundedBox(g, m.silver, [0.035, 0.121, 0.143], [side * 0.116, 0.092, -0.012], 0.014);
    roundedBox(g, m.orange, [0.010, 0.063, 0.008], [side * 0.117, 0.094, 0.064], 0.004);
  }
  frontFrame(g, m, 0.276, 0.171, 0.116);
}

function designCheekGuards(g, m) {
  roundedBox(g, m.charcoal, [0.272, 0.198, 0.210], [0, 0.128, -0.004], 0.048);
  roundedBox(g, m.orange, [0.206, 0.166, 0.025], [0, 0.132, 0.096], 0.031);
  frontFrame(g, m, 0.280, 0.185, 0.130);
  for (const side of [-1, 1]) {
    const cheek = roundedBox(g, m.teal, [0.052, 0.156, 0.158], [side * 0.118, 0.101, 0.008], 0.018);
    cheek.rotation.z = side * -0.08;
    roundedBox(g, m.cream, [0.020, 0.099, 0.013], [side * 0.118, 0.100, 0.091], 0.007);
    cylinder(g, m.brass, [side * 0.135, 0.188, -0.008], 0.024, 0.014, 'x', 10);
  }
}

function designRadio(g, m) {
  roundedBox(g, m.cream, [0.264, 0.211, 0.214], [0, 0.130, -0.003], 0.019);
  roundedBox(g, m.orange, [0.294, 0.056, 0.218], [0, 0.214, -0.001], 0.024);
  roundedBox(g, m.charcoal, [0.226, 0.157, 0.020], [0, 0.121, 0.108], 0.008);
  frontFrame(g, m, 0.278, 0.182, 0.131);
  for (const side of [-1, 1]) {
    cylinder(g, m.teal, [side * 0.138, 0.119, -0.004], 0.036, 0.014, 'x', 10);
    cylinder(g, m.cream, [side * 0.148, 0.119, -0.004], 0.022, 0.005, 'x', 10);
  }
  for (const y of [0.062, 0.078, 0.094]) roundedBox(g, m.silver, [0.104, 0.006, 0.006], [0, y, 0.120], 0.002);
}

function designAsymmetric(g, m) {
  roundedBox(g, m.orange, [0.282, 0.219, 0.214], [0, 0.130, -0.002], 0.052);
  roundedBox(g, m.cream, [0.230, 0.158, 0.027], [0, 0.132, 0.095], 0.030);
  frontFrame(g, m, 0.274, 0.178, 0.131);
  // Offset maintenance pod and opposite sculpted fin make the profile read differently.
  roundedBox(g, m.teal, [0.083, 0.131, 0.154], [-0.098, 0.142, -0.003], 0.022);
  roundedBox(g, m.charcoal, [0.064, 0.164, 0.152], [0.102, 0.112, -0.008], 0.021);
  for (let y = 0.064; y < 0.200; y += 0.032) {
    roundedBox(g, m.silver, [0.028, 0.008, 0.012], [0.102, y, 0.072], 0.003);
  }
  cylinder(g, m.brass, [-0.139, 0.203, 0], 0.018, 0.020, 'x', 10);
  orb(g, m.cyan, [-0.146, 0.203, 0], [0.004, 0.011, 0.011], 8);
}

const designs = [
  designRoundHelmet,
  designBucket,
  designDome,
  designSplitArmor,
  designTallCrown,
  designCheekGuards,
  designRadio,
  designAsymmetric,
];

/** Build one of eight Pocket Pal head-shell silhouettes with shared face mounts. */
export function createHeadShellDesign(materials, variantIndex) {
  if (!Number.isInteger(variantIndex) || variantIndex < 0 || variantIndex >= designs.length) {
    throw new RangeError(`Head shell variant index must be an integer from 0 to ${designs.length - 1}`);
  }
  for (const key of ['orange', 'teal', 'cream', 'charcoal', 'brass', 'glass', 'cyan', 'silver']) {
    if (!materials?.[key]) throw new Error(`Missing head-shell material: ${key}`);
  }
  const group = createRoot();
  group.name = `Pocket Pal head shell ${String(variantIndex + 1).padStart(2, '0')}`;
  group.userData.variantIndex = variantIndex;
  neckRing(group, materials, variantIndex % 3);
  designs[variantIndex](group, materials);
  return group;
}
