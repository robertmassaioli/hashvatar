import * as THREE from 'three';

const shoulder = { id: 'joint-medium-v1', opening: 0.043, depth: 0.015 };
const hip = { id: 'joint-large-v1', opening: 0.052, depth: 0.018 };
const sphere = new THREE.SphereGeometry(1, 12, 8);

function root(slotId, anchor) {
  const group = new THREE.Group();
  group.name = `Pocket Pal ${slotId}`;
  group.userData = { slotId, rootAnchor: anchor, sockets: {} };
  return group;
}

function socket(group, id, position, profile) {
  group.userData.sockets[id] = { position, profile: profile.id, role: 'child' };
}

function box(parent, material, size, position, bevel = 0) {
  let geometry = new THREE.BoxGeometry(...size);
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

function ball(parent, material, position, scale) {
  const mesh = new THREE.Mesh(sphere, material);
  mesh.position.set(...position);
  mesh.scale.set(...scale);
  parent.add(mesh);
  return mesh;
}

function cyl(parent, material, radius, height, position, radial = 10, axis = 'y') {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, radial), material);
  mesh.position.set(...position);
  if (axis === 'x') mesh.rotation.z = Math.PI / 2;
  if (axis === 'z') mesh.rotation.x = Math.PI / 2;
  parent.add(mesh);
  return mesh;
}

function ring(parent, material, radius, tube, position, axis = 'x') {
  const mesh = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 6, 12), material);
  mesh.position.set(...position);
  if (axis === 'x') mesh.rotation.y = Math.PI / 2;
  if (axis === 'y') mesh.rotation.x = Math.PI / 2;
  parent.add(mesh);
  return mesh;
}

function receiver(parent, materials, profile, side) {
  const x = 0;
  cyl(parent, materials.charcoal, profile.opening * 0.54, 0.020, [x, 0, 0], 12, 'x');
  cyl(parent, materials.silver, profile.opening * 0.46, 0.004, [side * 0.010, 0, 0], 12, 'x');
  ring(parent, materials.charcoal, profile.opening * 0.44, 0.003, [side * 0.013, 0, 0]);
}

function armJoint(parent, materials, side, y) {
  ball(parent, materials.charcoal, [side * 0.002, y, 0], [0.033, 0.032, 0.034]);
  cyl(parent, materials.brass, 0.013, 0.006, [side * 0.035, y, 0], 10, 'x');
}

function armShell(parent, materials, side, kind, y) {
  const [w, h, d] = kind;
  const shell = box(parent, materials.orange, [w, h, d], [side * 0.012, y, 0.005], 0.012);
  shell.rotation.z = side * -0.06;
  box(parent, materials.teal, [w * 0.60, h * 0.19, 0.009], [side * 0.012, y, d * 0.50 + 0.004], 0.006);
  return shell;
}

function addHand(parent, materials, side, style, y = -0.261) {
  const cx = side * 0.012;
  if (style === 'mitten') {
    cyl(parent, materials.charcoal, 0.032, 0.022, [cx, y + 0.010, 0.008]);
    box(parent, materials.cream, [0.071, 0.062, 0.063], [cx, y - 0.018, 0.018], 0.015);
    ball(parent, materials.cream, [cx - side * 0.044, y - 0.020, 0.024], [0.020, 0.031, 0.025]);
  } else if (style === 'pincer') {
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
  } else if (style === 'paddle') {
    box(parent, materials.charcoal, [0.052, 0.038, 0.049], [cx, y + 0.004, 0.014], 0.010);
    box(parent, materials.cream, [0.096, 0.074, 0.027], [cx + side * 0.006, y - 0.050, 0.026], 0.015);
    box(parent, materials.orange, [0.060, 0.009, 0.006], [cx + side * 0.006, y - 0.050, 0.042], 0.003);
  }
}

function armVariant(parent, materials, side, index) {
  receiver(parent, materials, shoulder, side);
  // The dark rear spine fills the minimum arm depth and protects the slider rails.
  box(parent, materials.charcoal, [0.054, 0.132, 0.050], [0, -0.150, -0.086], 0.008);
  box(parent, materials.silver, [0.023, 0.076, 0.006], [0, -0.149, -0.114], 0.002);
  switch (index) {
    case 0: // Classic segmented helper arm and broad mitten.
      armShell(parent, materials, side, [0.075, 0.104, 0.115], -0.074);
      box(parent, materials.cream, [0.057, 0.055, 0.079], [side * 0.014, -0.145, 0.006], 0.012);
      armJoint(parent, materials, side, -0.176);
      armShell(parent, materials, side, [0.098, 0.112, 0.137], -0.218);
      addHand(parent, materials, side, 'mitten', -0.239);
      break;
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
    case 3: // Short, heavy gauntlet ending in a broad paddle mitten.
      armShell(parent, materials, side, [0.106, 0.092, 0.132], -0.055);
      armJoint(parent, materials, side, -0.115);
      armShell(parent, materials, side, [0.132, 0.130, 0.165], -0.174);
      box(parent, materials.cream, [0.077, 0.073, 0.012], [0, -0.170, 0.091], 0.012);
      cyl(parent, materials.charcoal, 0.034, 0.020, [0, -0.242, 0.012]);
      addHand(parent, materials, side, 'paddle', -0.190);
      break;
    case 4: // Rescue arm: armored upper segment, long opposed jaws.
      armShell(parent, materials, side, [0.090, 0.115, 0.130], -0.077);
      armJoint(parent, materials, side, -0.147);
      cyl(parent, materials.silver, 0.025, 0.088, [0, -0.190, 0.004], 10);
      cyl(parent, materials.charcoal, 0.032, 0.018, [0, -0.236, 0.004], 10);
      addHand(parent, materials, side, 'pincer', -0.190);
      break;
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
    case 6: // Shielded forearm with side-mounted service panel and paddle hand.
      armShell(parent, materials.teal, side, [0.106, 0.158, 0.140], -0.134);
      box(parent, materials.cream, [0.018, 0.085, 0.071], [side * 0.058, -0.134, 0.012], 0.008);
      for (const y of [-0.095, -0.123, -0.151]) box(parent, materials.brass, [0.034, 0.006, 0.008], [0, y, 0.078]);
      cyl(parent, materials.charcoal, 0.027, 0.034, [0, -0.231, 0.005]);
      addHand(parent, materials, side, 'paddle', -0.190);
      break;
    default: // Long tapered shell and an open forked explorer hand.
      armShell(parent, materials, side, [0.070, 0.120, 0.097], -0.075);
      cyl(parent, materials.charcoal, 0.022, 0.035, [0, -0.156, 0], 10);
      armShell(parent, materials.orange, side, [0.095, 0.112, 0.128], -0.211);
      box(parent, materials.teal, [0.052, 0.065, 0.012], [0, -0.211, 0.070], 0.006);
      addHand(parent, materials, side, 'fork', -0.188);
  }
}

export function createArmDesign(materials, variantIndex) {
  if (!Number.isInteger(variantIndex) || variantIndex < 0 || variantIndex > 7) throw new RangeError('Arm variantIndex must be 0–7');
  const group = root('arms', [0, 0.685, 0]);
  for (const [sideName, side] of [['left', 1], ['right', -1]]) {
    socket(group, `arm.${sideName}`, [side * 0.165, 0, 0], shoulder);
    const arm = new THREE.Group();
    arm.name = `${sideName} arm design ${variantIndex + 1}`;
    arm.position.x = side * 0.165;
    group.add(arm);
    armVariant(arm, materials, side, variantIndex);
  }
  return group;
}

function foot(parent, materials, width, length, y, style) {
  const z = style === 'toe-forward' ? 0.057 : 0.028;
  box(parent, materials.charcoal, [width + 0.010, 0.020, length + 0.010], [0, y - 0.010, z], 0.008);
  box(parent, materials.cream, [width, 0.030, length], [0, y + 0.009, z], 0.010);
  if (style === 'boot' || style === 'toe-forward') {
    box(parent, materials.orange, [width * 0.90, 0.048, length * 0.53], [0, y + 0.032, z + length * 0.19], 0.012);
  }
}

function legVariant(leg, materials, side, index) {
  receiver(leg, materials, hip, side);
  switch (index) {
    case 0: // Classic two-piece scout boot.
      box(leg, materials.cream, [0.082, 0.132, 0.103], [0, -0.094, -0.006], 0.014);
      cyl(leg, materials.charcoal, 0.032, 0.018, [0, -0.176, 0], 10);
      box(leg, materials.teal, [0.106, 0.136, 0.123], [0, -0.246, -0.010], 0.016);
      box(leg, materials.cream, [0.044, 0.040, 0.009], [0, -0.244, 0.054], 0.004);
      foot(leg, materials, 0.118, 0.219, -0.385, 'boot');
      break;
    case 1: // Low crawler tread legs with broad, ribbed tracks.
      box(leg, materials.orange, [0.073, 0.120, 0.088], [0, -0.083, -0.005], 0.012);
      cyl(leg, materials.charcoal, 0.030, 0.020, [0, -0.156, 0], 10);
      box(leg, materials.charcoal, [0.128, 0.156, 0.216], [0, -0.275, 0.026], 0.025);
      box(leg, materials.teal, [0.102, 0.115, 0.190], [0, -0.273, 0.030], 0.020);
      for (const y of [-0.327, -0.301, -0.275, -0.249, -0.223]) box(leg, materials.cream, [0.109, 0.009, 0.014], [0, y, 0.128], 0.003);
      foot(leg, materials, 0.128, 0.226, -0.385, 'plain');
      break;
    case 2: // Slim piston limb with a small forward toe.
      cyl(leg, materials.cream, 0.034, 0.101, [0, -0.071, 0], 10);
      ring(leg, materials.brass, 0.035, 0.005, [0, -0.123, 0], 'y');
      cyl(leg, materials.silver, 0.021, 0.122, [0, -0.196, 0.006], 10);
      box(leg, materials.teal, [0.075, 0.100, 0.086], [0, -0.268, -0.008], 0.012);
      foot(leg, materials, 0.097, 0.218, -0.385, 'toe-forward');
      break;
    case 3: // Split shin with two parallel armored rails and visible center piston.
      box(leg, materials.orange, [0.093, 0.111, 0.098], [0, -0.077, 0], 0.014);
      cyl(leg, materials.silver, 0.016, 0.197, [0, -0.208, -0.002], 8);
      for (const s of [-1, 1]) {
        box(leg, materials.teal, [0.036, 0.190, 0.108], [s * 0.030, -0.241, -0.002], 0.008);
        box(leg, materials.cream, [0.020, 0.080, 0.009], [s * 0.030, -0.247, 0.056], 0.004);
      }
      foot(leg, materials, 0.123, 0.220, -0.385, 'plain');
      break;
    case 4: // Oversized deep-toed harbor boot.
      box(leg, materials.cream, [0.096, 0.133, 0.115], [0, -0.085, -0.008], 0.016);
      box(leg, materials.orange, [0.116, 0.171, 0.137], [0, -0.229, -0.006], 0.020);
      box(leg, materials.teal, [0.076, 0.052, 0.010], [0, -0.217, 0.066], 0.006);
      foot(leg, materials, 0.138, 0.267, -0.385, 'boot');
      break;
    case 5: // Spring suspension leg with exposed rods and compact foot.
      cyl(leg, materials.charcoal, 0.030, 0.060, [0, -0.036, 0], 10);
      cyl(leg, materials.cream, 0.023, 0.164, [0, -0.130, 0], 10);
      for (let n = 0; n < 5; n += 1) ring(leg, materials.teal, 0.033, 0.006, [0, -0.091 - n * 0.022, 0], 'y');
      box(leg, materials.orange, [0.089, 0.086, 0.105], [0, -0.262, -0.002], 0.013);
      foot(leg, materials, 0.112, 0.205, -0.385, 'plain');
      break;
    case 6: // Angular split knee and oversized sole with side stabilizers.
      box(leg, materials.orange, [0.110, 0.104, 0.111], [0, -0.071, -0.003], 0.016);
      ball(leg, materials.charcoal, [0, -0.143, 0], [0.038, 0.032, 0.038]);
      box(leg, materials.teal, [0.082, 0.166, 0.105], [0, -0.244, -0.002], 0.010);
      for (const s of [-1, 1]) box(leg, materials.cream, [0.018, 0.096, 0.085], [s * 0.047, -0.250, 0.006], 0.005);
      foot(leg, materials, 0.137, 0.246, -0.385, 'plain');
      break;
    default: // Digitigrade explorer leg with a raised heel and long toe.
      box(leg, materials.cream, [0.074, 0.104, 0.087], [0, -0.067, -0.008], 0.012);
      cyl(leg, materials.charcoal, 0.027, 0.018, [0, -0.135, 0], 10);
      box(leg, materials.orange, [0.084, 0.145, 0.105], [0, -0.220, -0.012], 0.010);
      box(leg, materials.silver, [0.020, 0.084, 0.012], [0, -0.216, 0.044]);
      box(leg, materials.teal, [0.098, 0.044, 0.174], [0, -0.363, 0.047], 0.009);
      box(leg, materials.charcoal, [0.105, 0.018, 0.178], [0, -0.396, 0.047], 0.006);
  }
}

export function createLegDesign(materials, variantIndex) {
  if (!Number.isInteger(variantIndex) || variantIndex < 0 || variantIndex > 7) throw new RangeError('Leg variantIndex must be 0–7');
  const group = root('legs', [0, 0.405, 0]);
  for (const [sideName, side] of [['left', 1], ['right', -1]]) {
    socket(group, `leg.${sideName}`, [side * 0.075, 0, 0], hip);
    const leg = new THREE.Group();
    leg.name = `${sideName} leg design ${variantIndex + 1}`;
    leg.position.x = side * 0.075;
    group.add(leg);
    legVariant(leg, materials, side, variantIndex);
  }
  return group;
}
