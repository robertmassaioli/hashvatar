import * as THREE from 'three';
import { markSharedGeometry, type ComponentGroup, type ComponentSocket, type MaterialSlot, type PocketPalMaterials, type SocketRole, type Vec2, type Vec3 } from './types.js';

const FACE_MOUNT = 'face-mount-v1';
const sphere = markSharedGeometry(new THREE.SphereGeometry(1, 12, 8));

function component(slotId: string, rootAnchor: Vec3, sockets: Record<string, ComponentSocket>): ComponentGroup {
  const group = new THREE.Group();
  group.name = `Pocket Pal ${slotId}`;
  group.userData = { slotId, rootAnchor, sockets };
  return group as ComponentGroup;
}

function faceSocket(role: SocketRole, position: Vec3 = [0, 0, 0]): ComponentSocket {
  return { position, profile: FACE_MOUNT, role };
}

function box(parent: THREE.Object3D, material: THREE.Material, size: Vec3, position: Vec3, _bevel = 0): THREE.Mesh {
  const geometry = new THREE.BoxGeometry(...size);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...position);
  parent.add(mesh);
  return mesh;
}

function plate(parent: THREE.Object3D, material: THREE.Material, profile: readonly Vec2[], depth: number, position: Vec3, bevel = 0.001): THREE.Mesh {
  const shape = new THREE.Shape(profile.map(([x, y]) => new THREE.Vector2(x, y)));
  return shapedPlate(parent, material, shape, depth, position, bevel);
}

function shapedPlate(parent: THREE.Object3D, material: THREE.Material, shape: THREE.Shape, depth: number, position: Vec3, bevel: number): THREE.Mesh {
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 2,
  });
  geometry.translate(0, 0, -depth / 2);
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

function rod(parent: THREE.Object3D, material: THREE.Material, start: Vec3, end: Vec3, radius = 0.004, radialSegments = 8): THREE.Mesh {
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

function ring(parent: THREE.Object3D, material: THREE.Material, radius: number, tube: number, position: Vec3, rotation: Vec3 = [0, 0, 0]): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 6, 14), material);
  mesh.position.set(...position);
  mesh.rotation.set(...rotation);
  parent.add(mesh);
  return mesh;
}

function cylinderX(parent: THREE.Object3D, material: THREE.Material, radius: number, depth: number, position: Vec3, segments = 12): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, depth, segments), material);
  mesh.rotation.z = Math.PI / 2;
  mesh.position.set(...position);
  parent.add(mesh);
  return mesh;
}

function antennaRoot(materials: PocketPalMaterials): ComponentGroup {
  const group = component('antennae', [0, 0.985, 0], {
    'head.hair': faceSocket('child'),
  });
  // The adapter stays below the top datum; all silhouettes finish at or below
  // avatar Y = 1.000 m (the canonical top of the one-metre Pocket Pal).
  box(group, materials.orange, [0.050, 0.012, 0.050], [0, -0.018, 0]);
  box(group, materials.charcoal, [0.036, 0.008, 0.036], [0, -0.008, 0]);
  return group as ComponentGroup;
}

function makeAntennaVariant(group: THREE.Group, materials: PocketPalMaterials, index: number): void {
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
    case 1: { // A transverse roller with a molded center barrel and metal shoulders.
      box(group, dark, [0.034, 0.010, 0.037], [0, -0.009, 0.024]);
      const profile = [
        [0, -0.040], [0.007, -0.040], [0.010, -0.037], [0.010, -0.030],
        [0.012, -0.027], [0.013, -0.022], [0.013, 0.022], [0.012, 0.027],
        [0.010, 0.030], [0.010, 0.037], [0.007, 0.040], [0, 0.040],
      ];
      const roller = new THREE.Mesh(new THREE.LatheGeometry(
        profile.map(([radius, x]) => new THREE.Vector2(radius, x)), 24,
      ), accent);
      roller.rotation.z = -Math.PI / 2;
      roller.position.set(0, 0.001, 0.040);
      group.add(roller);
      for (const x of [-0.030, 0.030]) {
        cylinderX(group, metal, 0.011, 0.008, [x, 0.001, 0.040], 24);
        cylinderX(group, light, 0.006, 0.004, [Math.sign(x) * 0.040, 0.001, 0.040], 16);
      }
      ball(group, dark, [0, 0.003, 0.051], [0.015, 0.007, 0.003]);
      ball(group, signal, [0, 0.004, 0.053], [0.009, 0.004, 0.0015]);
      break;
    }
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
    case 4: {
      // The raised bridge clears the horizontal crown hoop while keeping the
      // comb inside the antenna depth envelope.
      box(group, dark, [0.035, 0.008, 0.050], [0, -0.0068, 0.021]);
      const comb: Vec2[] = [
        [-0.036, -0.009], [-0.036, 0.008], [-0.020, 0.008], [-0.020, -0.003],
        [-0.009, -0.003], [-0.009, 0.013], [0.009, 0.013], [0.009, -0.003],
        [0.020, -0.003], [0.020, 0.008], [0.036, 0.008], [0.036, -0.009],
      ];
      plate(group, metal, comb, 0.011, [0, 0, 0.045], 0.0012);
      for (const [x, y, material] of [[-0.028, 0.003, accent], [0, 0.005, signal], [0.028, 0.003, accent]] as [number, number, THREE.Material][]) {
        box(group, material, [0.010, 0.005, 0.003], [x, y, 0.0525]);
      }
      break;
    }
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
    case 7: {
      const vane = new THREE.Group();
      vane.position.z = 0.031;
      vane.rotation.y = -0.24;
      group.add(vane);
      box(group, dark, [0.029, 0.007, 0.030], [0, -0.009, 0.018]);
      const fin: Vec2[] = [
        [-0.022, -0.009], [-0.018, -0.004], [0.012, 0.011], [0.055, 0.013],
        [0.041, 0.000], [0.024, -0.003], [0.014, -0.009],
      ];
      plate(vane, accent, fin, 0.012, [0, 0, 0]);
      plate(vane, dark, [[-0.013, -0.007], [0.014, 0.005], [0.041, 0.008], [0.030, 0.002], [0.013, 0.000], [0.004, -0.007]],
        0.003, [0, 0, 0.007], 0.0006);
      rod(vane, signal, [0.016, 0.002, 0.009], [0.034, 0.004, 0.009], 0.0015);
      break;
    }
    case 8: { // A single enamel crescent with unequal tips and an inset accent.
      box(group, dark, [0.030, 0.010, 0.037], [0, -0.013, 0.024]);
      const crescent = new THREE.Shape();
      crescent.moveTo(-0.040, 0.007);
      crescent.bezierCurveTo(-0.033, 0.003, -0.025, -0.001, -0.013, -0.002);
      crescent.bezierCurveTo(0.008, -0.005, 0.025, 0.001, 0.031, 0.010);
      crescent.quadraticCurveTo(0.035, 0.016, 0.038, 0.011);
      crescent.bezierCurveTo(0.047, -0.001, 0.025, -0.014, 0.004, -0.014);
      crescent.bezierCurveTo(-0.018, -0.016, -0.041, -0.008, -0.043, 0.003);
      crescent.quadraticCurveTo(-0.044, 0.008, -0.040, 0.007);
      shapedPlate(group, light, crescent, 0.017, [0, 0, 0.040], 0.0015);

      const stripe = new THREE.Shape();
      stripe.moveTo(-0.025, -0.006);
      stripe.bezierCurveTo(-0.004, -0.014, 0.022, -0.009, 0.032, 0.001);
      stripe.bezierCurveTo(0.018, -0.006, -0.005, -0.010, -0.025, -0.006);
      shapedPlate(group, accent, stripe, 0.0015, [0, 0, 0.049], 0.0005);
      ball(group, signal, [-0.031, -0.001, 0.049], [0.003, 0.0025, 0.002]);
      break;
    }
    case 9: { // A flat rectangular spiral with a contrasting terminal.
      box(group, dark, [0.022, 0.006, 0.028], [0, -0.007, 0.016]);
      const spiral: Vec3[] = [
        [0, -0.006, 0.019], [0, 0.010, 0.031], [-0.029, 0.010, 0.031],
        [-0.029, 0.010, -0.014], [0.030, 0.010, -0.014],
        [0.030, 0.010, 0.020], [0.010, 0.010, 0.020], [0.010, 0.010, -0.002],
        [0.021, 0.010, -0.002],
      ];
      for (let step = 1; step < spiral.length; step += 1) {
        rod(group, metal, spiral[step - 1]!, spiral[step]!, 0.0025);
        ball(group, step === spiral.length - 1 ? signal : accent, spiral[step]!, [0.003, 0.003, 0.003]);
      }
      break;
    }
    case 10: { // A tilted receiver with open gaps between three diagonal louvers.
      box(group, dark, [0.032, 0.010, 0.041], [0, -0.010, 0.020]);
      const panel = new THREE.Group();
      panel.position.set(0, 0.001, 0.040);
      panel.rotation.x = -0.45;
      group.add(panel);

      const frame = new THREE.Shape();
      frame.moveTo(-0.031, -0.011);
      frame.quadraticCurveTo(-0.042, -0.011, -0.039, -0.002);
      frame.lineTo(-0.034, 0.005);
      frame.quadraticCurveTo(-0.031, 0.010, -0.024, 0.010);
      frame.lineTo(0.030, 0.010);
      frame.quadraticCurveTo(0.041, 0.010, 0.038, 0.002);
      frame.lineTo(0.033, -0.006);
      frame.quadraticCurveTo(0.030, -0.011, 0.023, -0.011);
      frame.closePath();
      const opening = new THREE.Path();
      opening.moveTo(-0.033, -0.006);
      opening.lineTo(0.027, -0.006);
      opening.lineTo(0.032, 0.005);
      opening.lineTo(-0.027, 0.005);
      opening.closePath();
      frame.holes.push(opening);
      shapedPlate(panel, dark, frame, 0.013, [0, 0, 0], 0.0014);

      const louver: Vec2[] = [[-0.007, -0.007], [0.002, -0.007], [0.007, 0.006], [-0.002, 0.006]];
      for (const [x, material] of [[-0.018, metal], [0, light], [0.018, accent]] as [number, THREE.Material][]) {
        plate(panel, material, louver, 0.008, [x, 0, 0.004], 0.0008);
      }
      ball(panel, signal, [0.026, -0.0085, 0.0075], [0.0025, 0.0012, 0.0015]);
      break;
    }
  }
}

/** Create a small, individually shaped crown antenna. */
export function createAntennaDesign(materials: PocketPalMaterials, variantIndex: number): ComponentGroup {
  if (!Number.isInteger(variantIndex) || variantIndex < 0 || variantIndex > 10) {
    throw new RangeError('Antenna variantIndex must be 0–10');
  }
  if (!materials?.orange || !materials?.charcoal || !materials?.cream || !materials?.cyan || !materials?.silver) {
    throw new Error('Antenna design is missing a required material slot.');
  }
  const group = antennaRoot(materials);
  makeAntennaVariant(group, materials, variantIndex);
  group.userData.variantIndex = variantIndex;
  return group;
}

function earRoot(): ComponentGroup {
  return component('ears', [0, 0.855, 0], {
    'head.ear.left': faceSocket('child', [0.150, 0, 0]),
    'head.ear.right': faceSocket('child', [-0.150, 0, 0]),
  });
}

function earPod(parent: THREE.Object3D, materials: PocketPalMaterials, side: number, style: string, y = 0, z = 0.005): void {
  const pod = new THREE.Group();
  pod.position.set(side * 0.018, y, z);
  parent.add(pod);
  if (style === 'disc') {
    cylinderX(pod, materials.charcoal, 0.031, 0.028, [0, 0, 0]);
    cylinderX(pod, materials.orange, 0.024, 0.020, [side * 0.006, 0, 0.004]);
    ring(pod, materials.cream, 0.021, 0.003, [side * 0.014, 0, 0.004], [0, Math.PI / 2, 0]);
    ball(pod, materials.cyan, [side * 0.017, 0, 0.004], [0.004, 0.007, 0.007]);
  } else if (style === 'clamp') {
    cylinderX(pod, materials.charcoal, 0.022, 0.045, [-side * 0.015, 0, 0]);
    const clamp = new THREE.Group();
    clamp.scale.x = side;
    pod.add(clamp);

    const jaws = new THREE.Shape();
    jaws.moveTo(-0.019, -0.011);
    jaws.bezierCurveTo(-0.021, 0.008, -0.012, 0.023, 0.004, 0.030);
    jaws.bezierCurveTo(0.014, 0.035, 0.027, 0.055, 0.044, 0.050);
    jaws.bezierCurveTo(0.063, 0.046, 0.065, 0.027, 0.054, 0.025);
    jaws.bezierCurveTo(0.048, 0.024, 0.040, 0.035, 0.034, 0.025);
    jaws.bezierCurveTo(0.024, 0.007, 0.037, -0.009, 0.051, 0.001);
    jaws.bezierCurveTo(0.062, 0.009, 0.065, -0.005, 0.053, -0.018);
    jaws.bezierCurveTo(0.033, -0.041, -0.014, -0.029, -0.019, -0.011);
    shapedPlate(clamp, materials.orange, jaws, 0.042, [0, 0, 0.004], 0.003);
    ball(clamp, materials.cream, [0.049, 0.030, 0.024], [0.010, 0.006, 0.006]);
    ball(clamp, materials.cream, [0.048, -0.005, 0.024], [0.009, 0.006, 0.006]);
    ball(clamp, materials.charcoal, [0.010, 0.005, 0.026], [0.009, 0.016, 0.004]);
    ball(clamp, materials.cyan, [0.010, 0.005, 0.029], [0.004, 0.010, 0.003]);
  } else if (style === 'cup') {
    const speaker = new THREE.Group();
    speaker.scale.x = side;
    speaker.rotation.y = side * 0.26;
    pod.add(speaker);
    const housing: Vec2[] = [[-0.021, 0.009], [-0.007, 0.023], [0.028, 0.014], [0.046, -0.009],
      [0.035, -0.053], [0.018, -0.073], [0.001, -0.066], [-0.015, -0.037]];
    plate(speaker, materials.teal, housing, 0.046, [0, 0, 0.006], 0.003);
    const grille: Vec2[] = [[-0.007, 0.005], [0.021, 0.003], [0.033, -0.013], [0.025, -0.044],
      [0.013, -0.060], [0.002, -0.050], [-0.009, -0.026]];
    plate(speaker, materials.charcoal, grille, 0.008, [0, 0, 0.033], 0.0015);
  for (const [x, y, height] of ([[0, -0.023, 0.043], [0.008, -0.026, 0.052],
      [0.016, -0.027, 0.052], [0.024, -0.023, 0.034]] as [number, number, number][])) {
      box(speaker, materials.cream, [0.003, height, 0.004], [x, y, 0.039]);
    }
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
    const fan = new THREE.Group();
    fan.scale.x = side;
    pod.add(fan);
    ball(fan, materials.charcoal, [-0.006, 0, 0.006], [0.025, 0.024, 0.023]);
    const blades: { tip: Vec2; profile: Vec2[]; z: number; material: THREE.Material }[] = [
      { tip: [0.050, 0.062], profile: [[-0.012, 0.005], [0.004, 0.039], [0.050, 0.062], [0.043, 0.036], [0.006, 0.001]], z: -0.006, material: materials.orange },
      { tip: [0.059, 0.027], profile: [[-0.009, -0.006], [0.014, 0.019], [0.059, 0.027], [0.051, 0.006], [0.006, -0.014]], z: 0.010, material: materials.teal },
      { tip: [0.051, -0.011], profile: [[-0.010, -0.012], [0.014, -0.004], [0.051, -0.011], [0.039, -0.030], [0.004, -0.027]], z: 0.024, material: materials.orange },
    ];
    for (const { tip: [tipX, tipY], profile, z, material } of blades) {
      plate(fan, material, profile, 0.021, [0, 0, z], 0.0018);
      rod(fan, materials.cream, [0.004, -0.006, z + 0.012], [tipX * 0.76, tipY - 0.013, z + 0.012], 0.0018);
    }
    ball(fan, materials.silver, [-0.009, -0.004, 0.033], [0.013, 0.016, 0.009]);
  } else if (style === 'piston') {
    cylinderX(pod, materials.charcoal, 0.022, 0.052, [-side * 0.012, 0, 0]);
    rod(pod, materials.charcoal, [side * 0.004, -0.017, 0.026], [side * 0.033, 0.018, -0.018], 0.010);
    const dampers = [
      { x: 0.010, y: -0.019, z: 0.026, radius: 0.012, length: 0.031, material: materials.orange },
      { x: 0.033, y: 0.012, z: -0.018, radius: 0.015, length: 0.051, material: materials.teal },
    ];
    for (const { x, y, z, radius, length, material } of dampers) {
      const piston = new THREE.Group();
      piston.position.set(side * x, y, z);
      piston.rotation.z = -side * 0.19;
      pod.add(piston);

      const barrel = new THREE.Mesh(new THREE.CapsuleGeometry(radius, length, 6, 16), material);
      piston.add(barrel);
      for (const direction of [-1, 1]) {
        const end = direction * length / 2;
        rod(piston, materials.silver, [0, end, 0], [0, end + direction * (radius + 0.009), 0], 0.005, 12);
        rod(piston, materials.cream, [0, end - direction * 0.001, 0], [0, end + direction * 0.004, 0], radius + 0.001, 16);
      }
      ball(piston, materials.charcoal, [0, 0, radius], [0.006, 0.015, 0.003]);
      ball(piston, materials.cyan, [0, 0.003, radius + 0.002], [0.003, 0.008, 0.002]);
    }
  } else if (style === 'bellows') {
    box(pod, materials.charcoal, [0.076, 0.042, 0.034], [-side * 0.008, 0, 0]);
    const fold: Vec2[] = [[-0.023, -0.012], [-0.013, -0.024], [0.014, -0.024], [0.023, -0.013],
      [0.023, 0.013], [0.014, 0.024], [-0.013, 0.024], [-0.023, 0.012]];
    for (const offset of [-0.012, 0.004, 0.020, 0.036]) {
      const lip = plate(pod, materials.orange, fold, 0.007, [side * offset, 0, 0]);
      lip.rotation.y = Math.PI / 2;
    }
    box(pod, materials.silver, [0.012, 0.027, 0.027], [side * 0.044, 0, 0]);
    for (const y of [-0.007, 0.007]) {
      ball(pod, materials.cyan, [side * 0.046, y, 0.014], [0.003, 0.003, 0.003]);
    }
  } else if (style === 'pendulum') {
    const pivot: Vec3 = [side * 0.026, 0.030, 0.008];
    cylinderX(pod, materials.charcoal, 0.017, 0.062, [-side * 0.017, 0, 0]);
    for (const z of [-0.011, 0.017]) {
      rod(pod, materials.teal, [-side * 0.005, 0.005, z], [pivot[0], pivot[1], z], 0.005);
    }
    ball(pod, materials.silver, pivot, [0.008, 0.008, 0.018]);
    rod(pod, materials.cream, pivot, [side * 0.039, -0.022, 0.008], 0.003);
    const weight: Vec3 = [side * 0.039, -0.035, 0.008];
    const drop: Vec2[] = [[0, -0.017], [-0.015, 0.003], [-0.011, 0.013], [0.011, 0.013], [0.015, 0.003]];
    plate(pod, materials.orange, drop, 0.026, weight, 0.002);
    ball(pod, materials.cyan, [weight[0], weight[1], 0.023], [0.006, 0.006, 0.004]);
  } else if (style === 'kite') {
    cylinderX(pod, materials.charcoal, 0.019, 0.049, [-side * 0.014, 0, 0]);
    const frame = new THREE.Group();
    frame.position.x = -side * 0.004;
    frame.scale.x = side;
    frame.rotation.y = side * 0.26;
    pod.add(frame);

    const kite = new THREE.Shape();
    kite.moveTo(-0.012, 0.013);
    kite.lineTo(0.025, 0.060);
    kite.quadraticCurveTo(0.033, 0.070, 0.039, 0.057);
    kite.lineTo(0.058, 0.018);
    kite.quadraticCurveTo(0.061, 0.011, 0.056, 0.003);
    kite.lineTo(0.017, -0.048);
    kite.quadraticCurveTo(0.010, -0.057, 0.004, -0.044);
    kite.lineTo(-0.014, 0.001);
    kite.quadraticCurveTo(-0.017, 0.007, -0.012, 0.013);
    const opening = new THREE.Path();
    opening.moveTo(0, 0.006);
    opening.lineTo(0.028, 0.042);
    opening.quadraticCurveTo(0.032, 0.047, 0.035, 0.041);
    opening.lineTo(0.046, 0.017);
    opening.quadraticCurveTo(0.048, 0.012, 0.045, 0.008);
    opening.lineTo(0.017, -0.029);
    opening.quadraticCurveTo(0.013, -0.033, 0.010, -0.026);
    opening.lineTo(0, 0.006);
    kite.holes.push(opening);

    shapedPlate(frame, materials.cream, kite, 0.032, [0, 0, 0.009], 0.003);
    plate(frame, materials.teal, [[0.023, 0.050], [0.031, 0.060], [0.038, 0.048], [0.034, 0.043]],
      0.005, [0, 0, 0.027], 0.001);
    rod(frame, materials.silver, [-0.001, 0.008, 0.021], [0.047, 0.015, 0.021], 0.003);
    ball(frame, materials.cyan, [0.024, 0.012, 0.021], [0.007, 0.005, 0.005]);
  }
}

function makeEars(group: THREE.Group, materials: PocketPalMaterials, index: number): void {
  const styles: readonly string[] = ['clamp', 'fin', 'dish', 'stalk', 'cup', 'horn', 'flare', 'piston', 'bellows', 'pendulum', 'kite'];
  for (const side of [-1, 1]) {
    const ear = new THREE.Group();
    ear.name = `${side < 0 ? 'right' : 'left'} ${styles[index]} ear`;
    ear.position.x = side * 0.150;
    // Keep the outer silhouette inside the 200 mm paired-set half-width while
    // preserving the exact ±150 mm attachment centers. This is authored into
    // the selected ear shape, not applied by the avatar assembly at runtime.
    ear.scale.x = 0.60;
    group.add(ear);

    // The comms horn set pairs one horn with a disc on the opposite mount.
    if (index === 5 && side > 0) earPod(ear, materials, side, 'disc', 0.002, 0.004);
    else earPod(ear, materials, side, styles[index]!, 0, 0.005);

    if (index === 2 && side < 0) {
      rod(ear, materials.charcoal, [0, 0, 0], [side * 0.014, -0.024, 0.012], 0.004);
      ball(ear, materials.orange, [side * 0.014, -0.028, 0.012], [0.008, 0.010, 0.008]);
    }
    if (index === 3 && side > 0) {
      ring(ear, materials.orange, 0.020, 0.004, [side * 0.030, 0.020, 0.012], [0.2, 0.4, 0.3]);
    }
  }
}

/** Create a paired, silhouette-first Pocket Pal ear set. */
export function createEarDesign(materials: PocketPalMaterials, variantIndex: number): ComponentGroup {
  if (!Number.isInteger(variantIndex) || variantIndex < 0 || variantIndex > 10) {
    throw new RangeError('Ear variantIndex must be 0–10');
  }
  const materialSlots: readonly MaterialSlot[] = ['orange', 'teal', 'cream', 'charcoal', 'silver', 'cyan'];
  for (const key of materialSlots) {
    if (!materials?.[key]) throw new Error(`Ear design is missing material slot: ${key}`);
  }
  const group = earRoot();
  makeEars(group, materials, variantIndex);
  group.userData.variantIndex = variantIndex;
  return group;
}
