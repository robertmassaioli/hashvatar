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

function outline(PathType, points) {
  const path = new PathType(points.map(([x, y]) => new THREE.Vector2(x, y)));
  path.closePath();
  return path;
}

function extrudeProfile(parent, material, shape, depth, bevel) {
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

function turnedProfile(parent, material, section, position) {
  const points = section.map(([radius, height]) => new THREE.Vector2(radius, height));
  const mesh = new THREE.Mesh(new THREE.LatheGeometry(points, 24), material);
  mesh.position.set(...position);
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

function rescueJaws(parent, materials, side) {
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
  for (const [x, y, angle] of [[0.098, -0.233, -0.30], [0.090, -0.248, -0.70], [0.078, -0.262, -0.90]]) {
    const tooth = box(parent, materials.charcoal, [0.013, 0.009, 0.054],
      [side * x, y, 0.047], 0.002);
    tooth.rotation.z = side * angle;
  }
  cyl(parent, materials.charcoal, 0.024, 0.019, [side * 0.049, -0.174, 0.077], 12, 'z');
  cyl(parent, materials.brass, 0.017, 0.008, [side * 0.049, -0.174, 0.089], 8, 'z');
  box(parent, materials.charcoal, [0.019, 0.004, 0.004], [side * 0.049, -0.174, 0.093]);
}

function shieldedPaddle(parent, materials, side) {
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
  for (const [dx, dy] of [[0, 0.050], [0.050, 0], [0, -0.050], [-0.050, 0]]) {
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

function armVariant(parent, materials, side, index) {
  receiver(parent, materials, shoulder, side);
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

function harborBoot(leg, materials, side) {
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

function stabilizer(leg, materials, side) {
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
  for (const [x, z] of [[side * -0.025, 0.066], [side * 0.025, -0.066]]) {
    turnedProfile(leg, materials.charcoal, [
      [0, -0.405], [0.035, -0.405], [0.042, -0.397], [0.042, -0.389], [0.036, -0.382], [0, -0.382],
    ], [x, 0, z]).scale.z = 1.27;
    turnedProfile(leg, materials.teal, [
      [0.035, -0.388], [0.036, -0.375], [0.023, -0.366], [0.019, -0.352], [0, -0.350],
    ], [x, 0, z]).scale.z = 1.25;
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
    case 4:
      harborBoot(leg, materials, side);
      break;
    case 5: // Spring suspension leg with exposed rods and compact foot.
      cyl(leg, materials.charcoal, 0.030, 0.060, [0, -0.036, 0], 10);
      cyl(leg, materials.cream, 0.023, 0.164, [0, -0.130, 0], 10);
      for (let n = 0; n < 5; n += 1) ring(leg, materials.teal, 0.033, 0.006, [0, -0.091 - n * 0.022, 0], 'y');
      box(leg, materials.orange, [0.089, 0.086, 0.105], [0, -0.262, -0.002], 0.013);
      foot(leg, materials, 0.112, 0.205, -0.385, 'plain');
      break;
    case 6:
      stabilizer(leg, materials, side);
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
