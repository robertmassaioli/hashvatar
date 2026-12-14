import * as THREE from 'three';

const FACE_MOUNT = 'face-mount-v1';
const sphere = new THREE.SphereGeometry(1, 12, 8);

function component(slotId, rootAnchor, sockets) {
  const group = new THREE.Group();
  group.name = `Pocket Pal ${slotId}`;
  group.userData = { slotId, rootAnchor, sockets };
  return group;
}

function faceSocket(role, position = [0, 0, 0]) {
  return { position, profile: FACE_MOUNT, role };
}

function box(parent, material, size, position) {
  const geometry = new THREE.BoxGeometry(...size);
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

function rod(parent, material, start, end, radius = 0.004, radialSegments = 8) {
  const a = new THREE.Vector3(...start);
  const b = new THREE.Vector3(...end);
  const direction = b.clone().sub(a);
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, direction.length(), radialSegments),
    material,
  );
  mesh.position.copy(a.add(b).multiplyScalar(0.5));
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  parent.add(mesh);
  return mesh;
}

function ring(parent, material, radius, tube, position, rotation = [0, 0, 0]) {
  const mesh = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 6, 14), material);
  mesh.position.set(...position);
  mesh.rotation.set(...rotation);
  parent.add(mesh);
  return mesh;
}

function cylinderX(parent, material, radius, depth, position, segments = 12) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, depth, segments), material);
  mesh.rotation.z = Math.PI / 2;
  mesh.position.set(...position);
  parent.add(mesh);
  return mesh;
}

function antennaRoot(materials) {
  const group = component('antennae', [0, 0.985, 0], {
    'head.hair': faceSocket('child'),
  });
  // The adapter stays below the top datum; all silhouettes finish at or below
  // avatar Y = 1.000 m (the canonical top of the one-metre Pocket Pal).
  box(group, materials.orange, [0.050, 0.012, 0.050], [0, -0.018, 0]);
  box(group, materials.charcoal, [0.036, 0.008, 0.036], [0, -0.008, 0]);
  return group;
}

function makeAntennaVariant(group, materials, index) {
  const dark = materials.charcoal;
  const accent = materials.orange;
  const light = materials.cream;
  const signal = materials.cyan;
  const metal = materials.silver;
  switch (index) {
    case 0: // A clean short whip with a large orange signal bead.
      rod(group, dark, [0, -0.008, 0], [0, 0.009, 0], 0.004);
      ball(group, accent, [0, 0.008, 0], [0.008, 0.006, 0.008]);
      break;
    case 1: // Forked aerial, like a tiny tuning fork.
      rod(group, metal, [0, -0.010, 0], [0, 0.004, 0], 0.004);
      rod(group, accent, [0, 0.002, 0], [-0.020, 0.010, 0.005], 0.0035);
      rod(group, accent, [0, 0.002, 0], [0.020, 0.010, 0.005], 0.0035);
      ball(group, signal, [0, 0.003, 0.009], [0.006, 0.006, 0.004]);
      break;
    case 2: { // Forward-facing satellite bowl on a short offset neck.
      rod(group, dark, [0, -0.012, 0], [0.006, -0.002, 0.018], 0.004);
      const dish = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.48), light);
      dish.position.set(0.006, -0.003, 0.023);
      dish.rotation.x = Math.PI * 0.82;
      group.add(dish);
      ball(group, signal, [0.006, -0.003, 0.037], [0.004, 0.004, 0.004]);
      break;
    }
    case 3: // Sculptural halo loop, held by two visible support arms.
      rod(group, metal, [-0.018, -0.010, 0], [-0.018, 0.005, 0], 0.003);
      rod(group, metal, [0.018, -0.010, 0], [0.018, 0.005, 0], 0.003);
      ring(group, accent, 0.020, 0.0035, [0, -0.012, 0.006]);
      ball(group, signal, [0, -0.012, 0.009], [0.006, 0.006, 0.004]);
      break;
    case 4: // Three-prong antenna cluster with contrasting coloured tips.
      for (const [x, h, material] of [[-0.018, 0.005, light], [0, 0.011, signal], [0.018, 0.006, accent]]) {
        rod(group, dark, [x, -0.010, 0], [x, h - 0.003, 0], 0.003);
        ball(group, material, [x, h - 0.001, 0], [0.0045, 0.0035, 0.0045]);
      }
      break;
    case 5: // Stacked beacon with a wide collar and two glowing windows.
      box(group, metal, [0.040, 0.010, 0.031], [0, -0.003, 0.002]);
      box(group, dark, [0.025, 0.014, 0.025], [0, 0.001, 0.002]);
      ball(group, accent, [0, 0.007, 0.002], [0.012, 0.006, 0.012]);
      ball(group, signal, [-0.006, 0.004, 0.016], [0.003, 0.003, 0.002]);
      ball(group, signal, [0.006, 0.004, 0.016], [0.003, 0.003, 0.002]);
      break;
    case 6: // Radar cross: a horizontal bar and a turning-looking dish.
      rod(group, dark, [0, -0.009, 0], [0, 0.006, 0], 0.004);
      rod(group, accent, [-0.029, 0.009, 0.004], [0.029, 0.009, 0.004], 0.003);
      ring(group, signal, 0.013, 0.003, [0.025, -0.009, 0.006], [0.3, 0.2, 0.5]);
      ball(group, light, [-0.030, 0.009, 0.004], [0.004, 0.004, 0.004]);
      break;
    default: // Asymmetric twin sensors: one mast, one large offset orb.
      rod(group, metal, [-0.015, -0.008, 0], [-0.015, 0.009, 0], 0.0035);
      ball(group, accent, [-0.015, 0.009, 0], [0.007, 0.005, 0.007]);
      rod(group, dark, [0.012, -0.009, 0], [0.020, 0.001, 0.005], 0.004);
      ball(group, signal, [0.023, 0.002, 0.008], [0.010, 0.010, 0.008]);
  }
}

/** Create one of eight small, individually shaped crown antennae. */
export function createAntennaDesign(materials, variantIndex) {
  if (!Number.isInteger(variantIndex) || variantIndex < 0 || variantIndex > 7) {
    throw new RangeError('Antenna variantIndex must be 0–7');
  }
  if (!materials?.orange || !materials?.charcoal || !materials?.cream || !materials?.cyan || !materials?.silver) {
    throw new Error('Antenna design is missing a required material slot.');
  }
  const group = antennaRoot(materials);
  makeAntennaVariant(group, materials, variantIndex);
  group.userData.variantIndex = variantIndex;
  return group;
}

function earRoot() {
  return component('ears', [0, 0.855, 0], {
    'head.ear.left': faceSocket('child', [0.150, 0, 0]),
    'head.ear.right': faceSocket('child', [-0.150, 0, 0]),
  });
}

function earPod(parent, materials, side, style, y = 0, z = 0.005) {
  const pod = new THREE.Group();
  pod.position.set(side * 0.018, y, z);
  parent.add(pod);
  if (style === 'disc') {
    cylinderX(pod, materials.charcoal, 0.031, 0.028, [0, 0, 0]);
    cylinderX(pod, materials.orange, 0.024, 0.020, [side * 0.006, 0, 0.004]);
    ring(pod, materials.cream, 0.021, 0.003, [side * 0.014, 0, 0.004], [0, Math.PI / 2, 0]);
    ball(pod, materials.cyan, [side * 0.017, 0, 0.004], [0.004, 0.007, 0.007]);
  } else if (style === 'cup') {
    box(pod, materials.charcoal, [0.034, 0.063, 0.060], [0, 0, 0], 0.012);
    box(pod, materials.teal, [0.021, 0.047, 0.050], [side * 0.006, 0, 0.009], 0.008);
    box(pod, materials.cream, [0.009, 0.028, 0.032], [side * 0.013, 0, 0.014], 0.006);
  } else if (style === 'fin') {
    const fin = box(pod, materials.orange, [0.032, 0.100, 0.080], [side * 0.010, 0.018, 0], 0.010);
    fin.rotation.z = side * -0.12;
    box(pod, materials.cream, [0.009, 0.068, 0.014], [side * 0.030, 0.022, 0.043], 0.004);
    ball(pod, materials.cyan, [side * 0.032, -0.020, 0.043], [0.005, 0.008, 0.008]);
  } else if (style === 'stalk') {
    rod(pod, materials.charcoal, [0, 0, 0], [side * 0.022, 0.045, 0.008], 0.005);
    rod(pod, materials.silver, [side * 0.022, 0.045, 0.008], [side * 0.030, 0.087, 0.018], 0.0035);
    ball(pod, materials.cyan, [side * 0.030, 0.088, 0.018], [0.013, 0.013, 0.013]);
    ball(pod, materials.orange, [0, -0.008, 0.012], [0.025, 0.022, 0.019]);
  } else if (style === 'dish') {
    rod(pod, materials.charcoal, [0, 0, 0], [side * 0.016, 0.012, 0.015], 0.005);
    const dish = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), materials.silver);
    dish.position.set(side * 0.020, 0.018, 0.020);
    dish.rotation.z = side * -0.20;
    pod.add(dish);
    ball(pod, materials.cyan, [side * 0.020, 0.018, 0.051], [0.007, 0.007, 0.005]);
  } else if (style === 'horn') {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.039, 0.100, 8, 1, true), materials.orange);
    horn.position.set(side * 0.012, 0.006, 0.006);
    horn.rotation.z = side * -Math.PI / 2.8;
    pod.add(horn);
    ring(pod, materials.charcoal, 0.030, 0.004, [0, -0.010, 0.006], [0, Math.PI / 2, 0]);
    ball(pod, materials.cream, [side * 0.037, 0.006, 0.006], [0.006, 0.008, 0.008]);
  } else if (style === 'flare') {
    box(pod, materials.charcoal, [0.045, 0.050, 0.055], [0, 0, 0], 0.010);
    for (const spread of [-1, 0, 1]) {
      const plate = box(pod, spread === 0 ? materials.orange : materials.teal, [0.022, 0.076, 0.090], [side * (0.025 + Math.abs(spread) * 0.008), spread * 0.018, 0.010], 0.006);
      plate.rotation.z = side * (spread * 0.20 - 0.08);
    }
  } else { // radar hoop pod
    cylinderX(pod, materials.charcoal, 0.027, 0.030, [0, 0, 0]);
    ring(pod, materials.orange, 0.047, 0.004, [side * 0.019, 0.006, 0.004], [0, Math.PI / 2, side * 0.18]);
    rod(pod, materials.silver, [side * 0.018, -0.010, 0.004], [side * 0.036, 0.029, 0.004], 0.003);
    ball(pod, materials.cyan, [side * 0.038, 0.031, 0.004], [0.008, 0.008, 0.008]);
  }
}

function makeEars(group, materials, index) {
  const styles = ['disc', 'fin', 'dish', 'stalk', 'cup', 'horn', 'flare', 'radar'];
  for (const side of [-1, 1]) {
    const ear = new THREE.Group();
    ear.name = `${side < 0 ? 'right' : 'left'} ${styles[index]} ear`;
    ear.position.x = side * 0.150;
    // Keep the outer silhouette inside the 200 mm paired-set half-width while
    // preserving the exact ±150 mm attachment centers. This is authored into
    // the selected ear shape, not applied by the avatar assembly at runtime.
    ear.scale.x = 0.60;
    group.add(ear);

    // The dish option is intentionally not mirrored: one receiver faces
    // forward while the other faces outward, giving the pair a curious look.
    if (index === 5 && side > 0) earPod(ear, materials, side, 'disc', 0.002, 0.004);
    else earPod(ear, materials, side, styles[index], 0, 0.005);

    if (index === 2 && side < 0) {
      rod(ear, materials.charcoal, [0, 0, 0], [side * 0.014, -0.024, 0.012], 0.004);
      ball(ear, materials.orange, [side * 0.014, -0.028, 0.012], [0.008, 0.010, 0.008]);
    }
    if (index === 3 && side > 0) {
      ring(ear, materials.orange, 0.020, 0.004, [side * 0.030, 0.020, 0.012], [0.2, 0.4, 0.3]);
    }
  }
}

/** Create one of eight paired, silhouette-first Pocket Pal ear sets. */
export function createEarDesign(materials, variantIndex) {
  if (!Number.isInteger(variantIndex) || variantIndex < 0 || variantIndex > 7) {
    throw new RangeError('Ear variantIndex must be 0–7');
  }
  for (const key of ['orange', 'teal', 'cream', 'charcoal', 'silver', 'cyan']) {
    if (!materials?.[key]) throw new Error(`Ear design is missing material slot: ${key}`);
  }
  const group = earRoot();
  makeEars(group, materials, variantIndex);
  group.userData.variantIndex = variantIndex;
  return group;
}
