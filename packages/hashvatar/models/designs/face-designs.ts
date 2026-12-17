import * as THREE from 'three';
import type { ComponentGroup, ComponentSocket, MaterialSlot, HashvatarMaterials, SocketRole, Vec2, Vec3 } from './types.js';

export type FaceDesignSlot = 'hairstyle' | 'robot-eyes' | 'nose' | 'mouth' | 'ears';

const PROFILE = 'face-mount-v1';
const EAR_X = 0.150;

function component(slotId: string, rootAnchor: Vec3, sockets: Record<string, ComponentSocket>): ComponentGroup {
  const root = new THREE.Group();
  root.name = slotId;
  root.userData = { slotId, rootAnchor, sockets };
  return root as ComponentGroup;
}

function mount(role: SocketRole, position: Vec3 = [0, 0, 0]): ComponentSocket {
  return { position, profile: PROFILE, role };
}

function mesh(parent: THREE.Object3D, name: string, geometry: THREE.BufferGeometry, material: THREE.Material, position: Vec3 = [0, 0, 0], scale?: Vec3, rotation?: Vec3): THREE.Mesh {
  const object = new THREE.Mesh(geometry, material);
  object.name = name;
  object.position.set(...position);
  if (scale) object.scale.set(...scale);
  if (rotation) object.rotation.set(...rotation);
  parent.add(object);
  return object;
}

function box(parent: THREE.Object3D, name: string, material: THREE.Material, size: Vec3, position: Vec3, radius = 0.002): THREE.Mesh {
  const bevel = Math.min(radius, ...size.map(dimension => dimension * 0.42));
  const segments = 5;
  const geometry = new THREE.BoxGeometry(2, 2, 2, segments, segments, segments);
  const positions = geometry.getAttribute('position');
  const normals = geometry.getAttribute('normal');
  const radii = new THREE.Vector3(...size.map(() => bevel));
  const flat = new THREE.Vector3(...size).multiplyScalar(0.5).sub(radii);
  const flatSpan = 1 / segments;
  const direction = new THREE.Vector3();
  for (let i = 0; i < positions.count; i += 1) {
    const x=positions.getX(i), y=positions.getY(i), z=positions.getZ(i);
    direction.set(
      Math.sign(x)*Math.max(0,Math.abs(x)-flatSpan),
      Math.sign(y)*Math.max(0,Math.abs(y)-flatSpan),
      Math.sign(z)*Math.max(0,Math.abs(z)-flatSpan),
    ).normalize();
    positions.setXYZ(i,
      Math.sign(x)*flat.x+direction.x*radii.x,
      Math.sign(y)*flat.y+direction.y*radii.y,
      Math.sign(z)*flat.z+direction.z*radii.z,
    );
    direction.divide(radii).normalize();
    normals.setXYZ(i,direction.x,direction.y,direction.z);
  }
  geometry.computeBoundingSphere();
  return mesh(parent, name, geometry, material, position);
}

function ball(parent: THREE.Object3D, name: string, material: THREE.Material, position: Vec3, size: Vec3, segments = 12): THREE.Mesh {
  return mesh(parent, name, new THREE.SphereGeometry(1, segments, Math.max(6, Math.floor(segments * 0.65))), material, position, size);
}

function cone(parent: THREE.Object3D, name: string, material: THREE.Material, position: Vec3, radius: number, height: number, radial = 8, rotation: Vec3 = [0, 0, 0]): THREE.Mesh {
  return mesh(parent, name, new THREE.ConeGeometry(radius, height, radial), material, position, undefined, rotation);
}

function tube(parent: THREE.Object3D, name: string, material: THREE.Material, points: readonly Vec3[], radius: number, tubularSegments = 20): THREE.Mesh {
  const curve = new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(...point)));
  return mesh(parent, name, new THREE.TubeGeometry(curve, tubularSegments, radius, 6, false), material);
}

function torus(parent: THREE.Object3D, name: string, material: THREE.Material, position: Vec3, radius: number, tubeRadius: number, rotation: Vec3 = [0, 0, 0]): THREE.Mesh {
  return mesh(parent, name, new THREE.TorusGeometry(radius, tubeRadius, 8, 20), material, position, undefined, rotation);
}

function outline(points: readonly Vec2[]): THREE.Shape {
  return new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
}

function sculptedPlate(parent: THREE.Object3D, name: string, material: THREE.Material, shape: THREE.Shape, depth: number, position: Vec3, bevel = .001): THREE.Mesh {
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geometry.translate(0, 0, -depth / 2);
  return mesh(parent, name, geometry, material, position);
}

function faceRoot(slotId: FaceDesignSlot, anchor: Vec3, socketName: string): ComponentGroup {
  return component(slotId, anchor, { [socketName]: mount('child') });
}

// Keep a shared, narrow capsule-shaped eye band so each eye design reads as a
// face detail instead of a second square face shell.
function makeEyes(materials: HashvatarMaterials, index: number): ComponentGroup {
  const root = faceRoot('robot-eyes', [0, 0.875, 0.125], 'head.eyes');
  box(root, 'Rounded charcoal eye band', materials.charcoal, [0.184, 0.058, 0.030], [0, 0, 0.001], 0.024);
  box(root, 'Smoked-glass eye band', materials.glass, [0.168, 0.046, 0.020], [0, 0, 0.009], 0.020);
  if (index === 1 || index >= 8) {
    box(root, 'Visor mounting pad', materials.charcoal, [.090, .026, .040], [0, 0, -.030], .008);
  }
  if (index === 1 || index === 8 || index === 10) {
    for (const side of [-1, 1]) {
      box(root, 'Visor retention tab', materials.charcoal, [.016, .008, .011], [side * .070, side * .027, .009]);
    }
  }
  const xs = [-0.052, 0.052];
  const glow = materials.cyan;
  const dark = materials.charcoal;
  const brass = materials.brass;
  switch (index) {
    case 0: // paired arched eyes
      for (const x of xs) {
        tube(root, 'Arched cyan eye', materials.cyan, [[x - .021,-.008,.021],[x-.018,.008,.023],[x,.014,.024],[x+.018,.008,.023],[x+.021,-.008,.021]], .0042);
      }
      break;
    case 1: { // luminous crescents with their tips turned inwards
      const crescent = new THREE.Shape();
      crescent.moveTo(.017, .020);
      crescent.bezierCurveTo(-.027, .027, -.027, -.027, .017, -.020);
      crescent.bezierCurveTo(-.001, -.013, -.005, .008, .017, .020);
      for (const side of [-1, 1]) {
        const x = side * .046;
        const lens = sculptedPlate(root, 'Crescent eye', glow, crescent, .006, [x, 0, .022], .0011);
        lens.rotation.y = side === 1 ? Math.PI : 0;
        tube(root, 'Crescent highlight', materials.cream, [
          [x + side * .006, .015, .025],
          [x + side * .013, .011, .026],
          [x + side * .016, .004, .025],
        ], .0015, 8);
      }
      break;
    }
    case 2: // one broad panoramic lens with twin pupils
      box(root, 'Panoramic lens rim', brass, [.145,.038,.006], [0,0,.020]);
      box(root, 'Panoramic cyan lens', glow, [.132,.027,.004], [0,0,.024]);
      for (const x of [-.032,.032]) ball(root, 'Panoramic pupil', dark, [x,0,.027], [.009,.016,.002]);
      break;
    case 3: {
      const heart = new THREE.Shape();
      heart.moveTo(0, -.019);
      heart.bezierCurveTo(-.005, -.013, -.023, -.003, -.023, .006);
      heart.bezierCurveTo(-.023, .019, -.008, .023, 0, .011);
      heart.bezierCurveTo(.008, .023, .023, .019, .023, .006);
      heart.bezierCurveTo(.023, -.003, .005, -.013, 0, -.019);
      for (const x of xs) {
        sculptedPlate(root, 'Glowing heart eye', glow, heart, .006, [x,0,.022], .0016);
        tube(root, 'Heart lens glint', materials.cream, [[x-.016,.005,.0255],[x-.014,.010,.026],[x-.010,.012,.0255]], .0018, 8);
      }
      break;
    }
    case 4: // narrow focused slits
      for (const x of xs) {
        box(root, 'Brass slit surround', brass, [.043,.018,.005], [x,0,.020]);
        box(root, 'Focused cyan slit', glow, [.034,.006,.004], [x,0,.024]);
      }
      break;
    case 5: // night watch segmented bars
      for (const x of [-.063,-.050,-.037,.037,.050,.063]) {
        box(root, 'Night-watch pixel', glow, [.006,.027,.004], [x,0,.023]);
      }
      ball(root, 'Amber watch light', brass, [0,0,.023], [.012,.012,.004]);
      break;
    case 6: {
      const pointer = outline([[-.014,-.012],[-.014,.014],[.016,.008]]);
      sculptedPlate(root, 'Tracking pointer', glow, pointer, .006, [-.053,-.003,.022], .0015);

      const corners = outline([[-.024,-.015],[-.016,-.023],[.024,-.023],[.024,.015],[.016,.023],[-.024,.023]]);
      corners.holes.push(outline([[-.017,-.016],[.017,-.016],[.017,.016],[-.017,.016]]));
      sculptedPlate(root, 'Square viewfinder frame', brass, corners, .008, [.044,.001,.022], .0012);
      const pupil = box(root, 'Viewfinder tracking pixel', glow, [.013,.012,.008], [.037,.007,.023]);
      pupil.rotation.z = Math.PI / 4;
      break;
    }
    case 7: // starfield constellation
      for (const [x,y,r] of ([[-.073,.010,.004],[-.050,-.009,.006],[-.027,.009,.003],[0,-.004,.007],[.027,.011,.004],[.051,-.010,.005],[.075,.005,.003]] as [number, number, number][])) {
        ball(root, 'Starfield light', glow, [x,y,.024], [r,r,.003], 8);
      }
      for (const x of [-.052,.052]) {
        const star = new THREE.OctahedronGeometry(.009, 0);
        mesh(root, 'Brass star', star, brass, [x,0,.022], [1,.8,.4]);
      }
      break;
    case 8: { // hourglass frames with cyan sand at the waist and foot
      const frame = outline([
        [-.021, .022], [.021, .022], [.021, .014], [.008, 0], [.021, -.014], [.021, -.022],
        [-.021, -.022], [-.021, -.014], [-.008, 0], [-.021, .014],
      ]);
      frame.holes.push(outline([
        [-.015, .015], [0, .003], [.015, .015], [.015, .017], [-.015, .017],
      ]));
      frame.holes.push(outline([
        [-.015, -.017], [.015, -.017], [.015, -.015], [0, -.003], [-.015, -.015],
      ]));
      const sand = outline([[-.012, -.015], [-.004, -.009], [.004, -.009], [.012, -.015]]);
      for (const x of xs) {
        sculptedPlate(root, 'Hourglass frame', materials.orange, frame, .007, [x, 0, .021], .0008);
        sculptedPlate(root, 'Settled luminous sand', glow, sand, .003, [x, 0, .021]);
        box(root, 'Falling luminous sand', glow, [.006, .018, .003], [x, .002, .024], .0012);
        box(root, 'Hourglass end cap', materials.silver, [.031, .004, .003], [x, .023, .024]);
      }
      break;
    }
    case 9: { // one continuous display with a luminous crossover
      const trace: Vec3[] = [
        [0, 0, .026], [-.020, .015, .024], [-.042, .018, .023], [-.060, .010, .024],
        [-.066, 0, .024], [-.060, -.010, .024], [-.042, -.018, .023], [-.020, -.015, .024],
        [0, 0, .020], [.020, .015, .024], [.042, .018, .023], [.060, .010, .024],
        [.066, 0, .024], [.060, -.010, .024], [.042, -.018, .023], [.020, -.015, .024],
        [0, 0, .026],
      ];
      tube(root, 'Infinity display', glow, trace, .0028, 72);
      ball(root, 'Infinity crossover', glow, trace[0]!, [.0028, .0028, .0028]);
      for (const side of [-1, 1]) {
        box(root, 'Display retaining clip', brass, [.019, .008, .010], [side * .040, side * .027, .009]);
        ball(root, 'Display pupil', materials.cream, [side * .042, 0, .020], [.007, .005, .003]);
      }
      break;
    }
    case 10: { // a square pixel pupil and a staggered closed wink
      const pixel = outline([
        [-.020, -.011], [-.020, .011], [-.013, .011], [-.013, .019], [.013, .019],
        [.013, .011], [.020, .011], [.020, -.011], [.013, -.011], [.013, -.019], [-.013, -.019], [-.013, -.011],
      ]);
      pixel.holes.push(outline([[-.006, -.009], [-.006, .009], [.007, .009], [.007, -.009]]));
      sculptedPlate(root, 'Open pixel eye', glow, pixel, .007, [-.047, 0, .022], .0009);
      box(root, 'Pixel eye reflection', materials.cream, [.006, .006, .004], [-.057, .010, .026], .0007);
      const wink = outline([
        [-.023, -.011], [-.023, -.004], [-.015, -.004], [-.015, .004], [-.007, .004],
        [-.007, .011], [.011, .011], [.011, .004], [.019, .004], [.019, -.004], [.027, -.004],
        [.027, -.011], [.013, -.011], [.013, -.004], [.005, -.004], [.005, .004],
        [-.001, .004], [-.001, -.004], [-.009, -.004], [-.009, -.011],
      ]);
      sculptedPlate(root, 'Stepped pixel wink', glow, wink, .006, [.043, 0, .022], .0009);
      break;
    }
    default: throw new RangeError(`Invalid robot-eyes variant: ${index}`);
  }
  return root;
}

function makeHair(materials: HashvatarMaterials, index: number): ComponentGroup {
  const root = faceRoot('hairstyle', [0, 0.985, 0], 'head.hair');
  const dark = materials.charcoal;
  const teal = materials.teal;
  const orange = materials.orange;
  const cream = materials.cream;
  const brass = materials.brass;
  // Every style seats on the crown; all ornament stays inside the hair datum envelope.
  box(root, 'Crown mounting gasket', dark, [.112,.012,.145], [0,-.039,-.005]);
  switch (index) {
    case 0: { // an offset barrette with folded enamel ribbon and forked tails
      box(root, 'Barrette clasp', dark, [.066, .018, .038], [.035, -.032, .064], .005);
      const wing = new THREE.Shape();
      wing.moveTo(-.003, -.006);
      wing.bezierCurveTo(.011, -.008, .033, -.019, .038, -.014);
      wing.quadraticCurveTo(.042, -.011, .039, .003);
      wing.quadraticCurveTo(.042, .018, .034, .018);
      wing.quadraticCurveTo(.023, .018, -.003, .005);
      wing.closePath();
      const fold = outline([[.007, -.001], [.032, .009], [.029, -.002], [.034, -.007]]);
      for (const side of [-1, 1]) {
        const position: Vec3 = [.038, -.007, .074];
        const ribbon = sculptedPlate(root, 'Folded enamel ribbon', orange, wing, .012, position, .002);
        const inlay = sculptedPlate(root, 'Ribbon fold inlay', cream, fold, .002, [.038, -.007, .081], .0007);
        if (side === -1) {
          ribbon.rotation.y = Math.PI;
          inlay.rotation.y = Math.PI;
        }
        sculptedPlate(root, 'Forked ribbon tail', teal, outline([
          [0, .003], [side * .012, -.006], [side * .018, -.026],
          [side * .010, -.022], [side * .004, -.027],
        ]), .009, [.038, -.007, .071]);
      }
      box(root, 'Ribbon knot', brass, [.017, .020, .017], [.038, -.007, .082], .005);
      break;
    }
    case 1: // twin fins
      for (const x of [-.040,.040]) {
        box(root, 'Fin collar', dark, [.045,.009,.054], [x,-.031,0]);
        cone(root, 'Enamel fin', teal, [x,-.012,.004], .027,.040,5,[0,0,x < 0 ? -.24 : .24]);
      }
      break;
    case 2: {
      box(root, 'Spring cradle', brass, [.126,.012,.025], [0,-.035,-.053]);
      const turns: Vec3[] = Array.from({ length: 49 }, (_, step) => {
        const progress = step / 48;
        const angle = Math.PI * 6 * progress - Math.PI / 2;
        return [-.066 + .132 * progress, -.012 + .020 * Math.sin(angle), -.053 + .022 * Math.cos(angle)];
      });
      tube(root, 'Transverse crown spring', teal, turns, .005, 72);
      for (const end of [turns[0]!, turns[turns.length - 1]!]) ball(root, 'Spring end cap', cream, end, [.007,.007,.007]);
      break;
    }
    case 3: // halo with side terminals
      torus(root, 'Halo hoop', materials.teal, [0,-.018,.002], .044,.006,[Math.PI/2,0,0]);
      for (const x of [-.044,.044]) ball(root, 'Halo terminal', cream, [x,-.018,.002], [.010,.010,.010]);
      break;
    case 4: // antenna mast and beacon
      box(root, 'Antenna foot', teal, [.042,.010,.048], [0,-.031,0]);
      tube(root, 'Antenna mast', materials.silver, [[0,-.027,0],[0,-.013,.004],[0,.004,.010]], .003, 8);
      ball(root, 'Beacon', orange, [0,.006,.010], [.011,.009,.011]);
      ball(root, 'Beacon lamp', cream, [0,.006,.019], [.004,.004,.003]);
      break;
    case 5: // three-point crown
      box(root, 'Crown band', teal, [.115,.018,.075], [0,-.030,0]);
      for (const x of [-.043,0,.043]) cone(root, 'Crown point', brass, [x,-.008,.006], .018,.033,5);
      for (const x of [-.043,0,.043]) ball(root, 'Crown jewel', cream, [x,-.005,.018], [.005,.005,.003], 8);
      break;
    case 6: // mohawk spikes
      box(root, 'Mohawk rail', dark, [.034,.012,.131], [0,-.032,0]);
      for (const z of [-.045,-.012,.021,.054]) cone(root, 'Mohawk spike', orange, [0,-.010,z], .014,.033,5,[0,0,z > .02 ? -.12 : .12]);
      break;
    case 7: // rounded bun and pin
      ball(root, 'Bun base', teal, [0,-.025,-.020], [.045,.020,.046]);
      torus(root, 'Bun band', brass, [0,-.013,-.020], .025,.004,[Math.PI/2,0,0]);
      ball(root, 'Bun pin', cream, [0,-.009,.010], [.009,.007,.010]);
      break;
    case 8: // layered fringe
      box(root, 'Fringe cap', orange, [.119,.021,.126], [0,-.026,.006]);
      for (const x of [-.047,-.023,0,.023,.047]) cone(root, 'Fringe lock', teal, [x,-.014,.064], .014,.033,5,[0,0,x*.9]);
      break;
    case 9: { // a lacquered folding fan pinned off-center beside the brow
      const x = -.068;
      const z = .071;
      box(root, 'Fan clip', dark, [.040, .016, .035], [x, -.034, z], .004);
      const fan = new THREE.Shape();
      fan.moveTo(-.008, -.036);
      fan.lineTo(-.056, -.012);
      fan.quadraticCurveTo(-.052, .002, -.032, .003);
      fan.quadraticCurveTo(-.020, .015, -.006, .011);
      fan.quadraticCurveTo(.013, .016, .027, .008);
      fan.quadraticCurveTo(.046, .006, .052, -.010);
      fan.lineTo(.008, -.036);
      fan.closePath();
      sculptedPlate(root, 'Lacquered folding fan', teal, fan, .020, [x, 0, z], .0012);
      for (const [ribX, y] of ([[-.045, -.008], [-.024, .003], [0, .008], [.025, .003], [.044, -.008]] as Vec2[])) {
        tube(root, 'Raised fan rib', cream, [
          [x + ribX * .13, -.030, z + .011],
          [x + ribX * .60, -.016, z + .014],
          [x + ribX, y, z + .011],
        ], .0026, 10);
      }
      ball(root, 'Fan pivot rivet', brass, [x, -.030, z + .014], [.010, .007, .005]);
      break;
    }
    case 10: {
      const lock = new THREE.Shape();
      lock.moveTo(-.036, -.035);
      lock.quadraticCurveTo(-.042, -.024, -.028, -.015);
      lock.quadraticCurveTo(-.003, -.003, .030, .014);
      lock.bezierCurveTo(.028, -.002, .021, -.023, .002, -.034);
      lock.quadraticCurveTo(-.011, -.039, -.036, -.035);
      // Stagger the swept locks behind the shared antenna seat.
      for (const [x, y, z, material] of [[-.049,-.005,-.035,teal], [.003,-.0015,-.052,orange], [.051,-.003,-.076,teal]] as [number, number, number, THREE.Material][]) {
        sculptedPlate(root, 'Swept tuft blade', material, lock, .032, [x,y,z], .0015);
        tube(root, 'Tuft ridge', cream, [[x-.025,y-.026,z+.016],[x-.007,y-.014,z+.018],[x+.017,y+.001,z+.016]], .0022, 12);
      }
      break;
    }
    case 11: // low shell cap with side vents
      ball(root, 'Pilot cap shell', teal, [0,-.024,-.002], [.073,.021,.102], 10);
      box(root, 'Cap visor', orange, [.126,.008,.039], [0,-.020,.060]);
      for (const x of [-.043,-.028,.028,.043]) box(root, 'Cap vent', dark, [.006,.003,.018], [x,-.004,-.004]);
      ball(root, 'Cap badge', cream, [0,-.004,.038], [.014,.010,.004]);
      break;
    case 12: { // a raised three-strand braid across the back of the crown
      ball(root, 'Braid seat', dark, [0, -.033, -.052], [.078, .010, .024]);
      for (const [strand, material] of [[0, teal], [1, cream], [2, orange]] as [number, THREE.Material][]) {
        const crossings: Vec3[] = Array.from({ length: 25 }, (_, step) => {
          const progress = step / 24;
          const phase = progress * Math.PI * 4 + strand * Math.PI * 2 / 3;
          return [-.075 + .150 * progress, -.012 + .010 * Math.sin(phase), -.059 + .013 * Math.cos(phase)];
        });
        tube(root, 'Braided lock', material, crossings, .0075, 52);
      }
      for (const x of [-.076, .076]) {
        ball(root, 'Braid clasp', brass, [x, -.019, -.059], [.010, .019, .023]);
      }
      break;
    }
    case 13: { // overlapping petals form an off-center rosette
      const x = .063;
      const y = -.017;
      const z = -.045;
      ball(root, 'Rosette foundation', teal, [.035, -.032, -.042], [.057, .011, .029]);
      for (let petal = 0; petal < 7; petal += 1) {
        const angle = petal * Math.PI * 2 / 7;
        const leaf = ball(root, 'Rosette petal', petal % 2 === 0 ? orange : cream,
          [x + .017 * Math.cos(angle), y + .014 * Math.sin(angle), z - .004 * Math.sin(angle)],
          [.014, .008, .010]);
        leaf.rotation.z = angle + .28;
      }
      ball(root, 'Rosette pin', brass, [x, y, z + .010], [.011, .010, .008]);
      ball(root, 'Rosette setting', teal, [x, y, z + .017], [.006, .005, .003]);
      break;
    }
    case 14: { // tinted map-reading goggles worn on the crown
      box(root, 'Goggle strap', dark, [.133, .015, .056], [0, -.036, .056], .006);
      box(root, 'Goggle bridge', brass, [.031, .011, .018], [0, -.011, .071], .004);
      const housing = outline([
        [-.030, -.012], [-.023, -.023], [.020, -.022], [.027, -.012],
        [.027, .008], [.016, .020], [-.021, .019], [-.030, .008],
      ]);
      const lens = outline([
        [-.022, -.010], [-.017, -.016], [.014, -.016], [.020, -.010],
        [.020, .006], [.012, .013], [-.017, .013], [-.022, .006],
      ]);
      for (const side of [-1, 1]) {
        const x = side * .037;
        box(root, 'Goggle strap buckle', materials.silver, [.014, .013, .024], [side * .067, -.023, .061], .003);
        const rim = sculptedPlate(root, 'Enameled goggle housing', orange, housing, .020, [x, -.008, .072], .0017);
        const glass = sculptedPlate(root, 'Tinted goggle lens', materials.glass, lens, .006, [x, -.008, .083], .0014);
        rim.rotation.y = side === 1 ? Math.PI : 0;
        glass.rotation.y = rim.rotation.y;
        tube(root, 'Goggle lens reflection', cream, [
          [x + side * .017, -.006, .086],
          [x + side * .014, .001, .087],
          [x + side * .008, .004, .087],
        ], .0017, 8);
      }
      break;
    }
    default: throw new RangeError(`Invalid hairstyle variant: ${index}`);
  }
  return root;
}

function makeNose(materials: HashvatarMaterials, index: number): ComponentGroup {
  const root = faceRoot('nose', [0, 0.835, 0.135], 'head.nose');
  switch (index) {
    case 0: { // a carry-handle sensor with a clear opening
      box(root, 'Handle socket', materials.charcoal, [.050, .014, .051], [0, -.019, -.011], .005);
      const handle = new THREE.Shape();
      handle.moveTo(-.026, -.019);
      handle.lineTo(-.026, -.005);
      handle.bezierCurveTo(-.026, .018, .026, .018, .026, -.005);
      handle.lineTo(.026, -.019);
      handle.closePath();
      const aperture = new THREE.Path();
      aperture.moveTo(-.015, -.012);
      aperture.lineTo(.015, -.012);
      aperture.lineTo(.015, -.005);
      aperture.bezierCurveTo(.015, .005, -.015, .005, -.015, -.005);
      aperture.closePath();
      handle.holes.push(aperture);
      sculptedPlate(root, 'Open enamel pull handle', materials.orange, handle, .017, [0, -.004, .021], .002);
      for (const x of [-.019, .019]) {
        ball(root, 'Handle attachment rivet', materials.brass, [x, -.018, .030], [.004, .004, .002]);
      }
      box(root, 'Handle signal inlay', materials.cream, [.015, .004, .003], [0, .005, .031], .0012);
      break;
    }
    case 1: // beacon stack
      box(root, 'Beacon foot', materials.charcoal, [.034,.011,.018], [0,-.021,.003]);
      cone(root, 'Beacon housing', materials.orange, [0,-.008,.008], .016,.027,7);
      ball(root, 'Beacon lens', materials.cyan, [0,-.004,.019], [.008,.007,.004]);
      break;
    case 2: {
      box(root, 'Push-button housing', materials.charcoal, [.038,.028,.027], [0,-.011,.001], .006);
      const cross = outline([[-.018,-.005],[-.006,-.005],[-.006,-.014],[.006,-.014],
        [.006,-.005],[.018,-.005],[.018,.005],[.006,.005],[.006,.014],[-.006,.014],[-.006,.005],[-.018,.005]]);
      sculptedPlate(root, 'Cross-shaped push button', materials.orange, cross, .016, [0,-.011,.020], .0015);
      box(root, 'Push-button indicator', materials.cream, [.007,.005,.002], [0,-.011,.030]);
      break;
    }
    case 3: // faceted prism
      mesh(root, 'Prism nose', new THREE.OctahedronGeometry(.020,0), materials.teal, [0,-.013,.010], [1,.8,.85], [0,0,Math.PI/4]);
      box(root, 'Prism face', materials.cyan, [.013,.011,.003], [0,-.011,.026]);
      break;
    case 4: {
      const bill = new THREE.Shape();
      bill.moveTo(-.019, -.019);
      bill.lineTo(-.019, -.005);
      bill.quadraticCurveTo(.005, .002, .015, -.009);
      bill.quadraticCurveTo(.021, -.015, .031, -.014);
      bill.quadraticCurveTo(.032, -.024, .025, -.025);
      bill.quadraticCurveTo(.007, -.028, -.019, -.019);
      const snout = sculptedPlate(root, 'Downturned bill', materials.cream, bill, .039, [0,0,0], .002);
      snout.rotation.y = -Math.PI / 2;
      box(root, 'Bill intake slit', materials.charcoal, [.029,.004,.007], [0,-.019,.031], .0015);
      break;
    }
    case 5: { // a small diagonal toggle with its pivot and keeper exposed
      box(root, 'Toggle mounting socket', materials.charcoal, [.042, .030, .052], [0, -.010, -.013], .005);
      const guard = outline([[-.027, -.014], [-.022, .006], [.019, .004], [.026, -.010], [.019, -.023], [-.019, -.025]]);
      sculptedPlate(root, 'Toggle guard', materials.teal, guard, .011, [0, 0, .013], .0015);
      box(root, 'Toggle pivot', materials.brass, [.018, .018, .014], [-.012, -.008, .019], .004);
      tube(root, 'Raised toggle arm', materials.silver, [[-.013, -.008, .024], [0, -.012, .025], [.012, -.017, .026]], .004, 8);
      const paddle = box(root, 'Toggle paddle', materials.orange, [.018, .014, .010], [.014, -.017, .028], .003);
      paddle.rotation.z = -.32;
      box(root, 'Toggle status marker', materials.cyan, [.004, .009, .003], [.015, -.006, .020], .001);
      break;
    }
    case 6: { // split intake ports in a single tapered housing
      const intake = outline([[-.026, -.010], [-.020, -.025], [.020, -.025], [.026, -.010],
        [.016, .008], [-.016, .008]]);
      box(root, 'Intake mounting pad', materials.charcoal, [.028, .021, .044], [0, -.010, -.018], .005);
      sculptedPlate(root, 'Intake housing', materials.charcoal, intake, .020, [0, 0, .006], .002);
      for (const side of [-1, 1]) {
        const x = side * .011;
        intake.holes.push(outline([[x - .006, -.016], [x + .006, -.016], [x + .005, -.003], [x - .005, -.003]]));
        box(root, 'Intake indicator', materials.cyan, [.007, .003, .004], [x, -.014, .019]);
      }
      sculptedPlate(root, 'Split intake face', materials.teal, intake, .008, [0, 0, .020], .0014);
      break;
    }
    case 7: { // exposed grooved roller between two axle caps
      box(root, 'Roller mount', materials.charcoal, [.043, .025, .056], [0, -.010, -.012], .006);
      const axleRotation: Vec3 = [0, 0, Math.PI / 2];
      mesh(root, 'Sensor roller', new THREE.CylinderGeometry(.011, .011, .039, 14),
        materials.teal, [0, -.010, .018], undefined, axleRotation);
      for (const x of [-.019, -.006, .006, .019]) {
        const cap = Math.abs(x) > .010;
        mesh(root, cap ? 'Roller axle cap' : 'Roller tread',
          new THREE.CylinderGeometry(.013, .013, cap ? .006 : .003, 14),
          cap ? materials.brass : materials.silver, [x, -.010, .018], undefined, axleRotation);
      }
      box(root, 'Roller index', materials.cyan, [.007, .004, .002], [0, -.010, .029]);
      break;
    }
    case 8: { // stacked bellows with visible dark folds
      box(root, 'Bellows anchor', materials.charcoal, [.040, .027, .054], [0, -.010, -.014], .006);
      box(root, 'Flexible bellows core', materials.charcoal, [.031, .019, .027], [0, -.010, .016], .004);
      for (const [width, height, z] of ([[.052, .033, .006], [.046, .029, .015], [.039, .025, .024]] as [number, number, number][])) {
        box(root, 'Enameled bellows rib', materials.teal, [width, height, .005], [0, -.010, z], .002);
      }
      box(root, 'Bellows end plate', materials.brass, [.027, .015, .005], [0, -.010, .028], .003);
      box(root, 'Bellows end inlay', materials.charcoal, [.015, .004, .003], [0, -.009, .031], .001);
      break;
    }
    default: throw new RangeError(`Invalid nose variant: ${index}`);
  }
  return root;
}

function makeMouth(materials: HashvatarMaterials, index: number): ComponentGroup {
  const root = faceRoot('mouth', [0, 0.785, 0.125], 'head.mouth');
  switch (index) {
    case 0: { // sculpted two-piece moustache above a small mouth slit
      box(root, 'Moustache mount', materials.charcoal, [.057, .023, .050], [0, -.002, -.022], .006);
      box(root, 'Moustache mouth slit', materials.charcoal, [.038, .009, .014], [0, -.011, .013], .004);
      const curl = new THREE.Shape();
      curl.moveTo(-.003, -.003);
      curl.bezierCurveTo(.009, .017, .022, .016, .033, .005);
      curl.quadraticCurveTo(.044, -.004, .055, .007);
      curl.bezierCurveTo(.048, -.013, .029, -.017, .015, -.010);
      curl.quadraticCurveTo(.005, -.007, -.003, -.003);
      curl.closePath();
      for (const side of [-1, 1]) {
        const lip = sculptedPlate(root, 'Enameled moustache curl', materials.teal, curl, .017, [0, .001, .010], .0018);
        lip.rotation.y = side === -1 ? Math.PI : 0;
        tube(root, 'Moustache inlay', materials.brass, [
          [side * .012, .005, .020],
          [side * .024, .007, .022],
          [side * .034, .001, .020],
        ], .002, 10);
      }
      break;
    }
    case 1: // curved smile
      tube(root, 'Smile outline', materials.brass, [[-.047,.007,.007],[-.034,-.010,.014],[0,-.016,.017],[.034,-.010,.014],[.047,.007,.007]], .004, 18);
      tube(root, 'Smile light', materials.cyan, [[-.036,.002,.014],[-.022,-.009,.019],[0,-.012,.021],[.022,-.009,.019],[.036,.002,.014]], .0025, 16);
      break;
    case 2: { // a speech bubble with an enameled tail and three lit dots
      box(root, 'Speech bubble mounting pad', materials.charcoal, [.054, .022, .052], [0, -.002, -.023], .006);
      const bubble = new THREE.Shape();
      bubble.moveTo(-.035, -.012);
      bubble.quadraticCurveTo(-.056, -.011, -.056, .004);
      bubble.quadraticCurveTo(-.056, .018, -.032, .019);
      bubble.lineTo(.032, .019);
      bubble.quadraticCurveTo(.055, .018, .055, .003);
      bubble.quadraticCurveTo(.055, -.013, .032, -.014);
      bubble.lineTo(-.012, -.014);
      bubble.quadraticCurveTo(-.025, -.022, -.038, -.024);
      bubble.quadraticCurveTo(-.034, -.017, -.035, -.012);
      bubble.closePath();
      sculptedPlate(root, 'Speech bubble enamel', materials.orange, bubble, .017, [0, 0, .009], .0015);
      box(root, 'Speech bubble display', materials.glass, [.086, .022, .006], [0, .003, .018], .010);
      for (const x of [-.024, 0, .024]) {
        ball(root, 'Speech bubble dot', materials.cyan, [x, .003, .021], [.0055, .0055, .003]);
      }
      break;
    }
    case 3: // chirp, a little beak-like speaker
      mesh(root, 'Chirp horn', new THREE.ConeGeometry(.020,.045,6), materials.teal, [0,-.002,.010], [1,1,.35], [0,0,Math.PI]);
      ball(root, 'Chirp core', materials.cyan, [0,-.011,.020], [.008,.008,.003]);
      break;
    case 4: // laughing open mouth, dark cavity with upper teeth
      box(root, 'Laugh surround', materials.orange, [.080,.044,.012], [0,-.002,.003]);
      box(root, 'Laugh cavity', materials.charcoal, [.062,.030,.008], [0,-.003,.013]);
      box(root, 'Laugh tongue', materials.teal, [.026,.009,.003], [0,-.012,.018]);
      for (const x of [-.020,-.007,.007,.020]) box(root, 'Laugh tooth', materials.cream, [.010,.007,.003], [x,.008,.018]);
      break;
    case 5: {
      const radio = outline([[-.041,-.020],[-.056,-.008],[-.056,.008],[-.042,.021],[.047,.011],
        [.056,.005],[.056,-.008],[.046,-.014]]);
      sculptedPlate(root, 'Asymmetric radio housing', materials.teal, radio, .021, [0,0,.002], .002);
      const screen = outline([[-.015,-.011],[-.011,.012],[.045,.007],[.049,.003],[.049,-.006],[.044,-.009]]);
      sculptedPlate(root, 'Tuner display glass', materials.glass, screen, .006, [0,0,.015]);
      const trace: Vec2[] = [[-.008,-.003],[.002,-.003],[.008,.006],[.021,-.005],[.029,.002],[.041,.002]];
      tube(root, 'Radio signal trace', materials.cyan, trace.map(([x,y]) => [x,y,.020]), .0024, 16);
      mesh(root, 'Knurled tuning dial', new THREE.CylinderGeometry(.016,.016,.012,16),
        materials.brass, [-.035,.001,.016], undefined, [Math.PI / 2,0,0]);
      const indicator = box(root, 'Dial marker', materials.charcoal, [.003,.010,.002], [-.039,.005,.022]);
      indicator.rotation.z = Math.PI / 4;
      break;
    }
    case 6: // pout with raised corners
      tube(root, 'Pout rim', materials.teal, [[-.036,.006,.010],[-.025,-.006,.016],[0,-.010,.018],[.025,-.006,.016],[.036,.006,.010]], .006, 16);
      box(root, 'Pout dark opening', materials.charcoal, [.040,.007,.004], [0,-.006,.018]);
      ball(root, 'Pout lip', materials.orange, [0,-.014,.016], [.022,.006,.005]);
      break;
    case 7: // whistle aperture with radiating trim
      ball(root, 'Whistle bezel', materials.brass, [0,0,.008], [.020,.020,.009]);
      ball(root, 'Whistle opening', materials.charcoal, [0,0,.016], [.011,.011,.004]);
      for (const side of [-1,1]) {
        tube(root, 'Whistle wave', materials.cyan, [[side*.026,.009,.010],[side*.038,0,.013],[side*.026,-.009,.010]], .0025, 8);
      }
      break;
    case 8: { // paired, recessed hexagonal resonators
      box(root, 'Resonator mounting pad', materials.charcoal, [.054, .023, .050], [0, -.001, -.022], .007);
      box(root, 'Resonator bridge', materials.teal, [.106, .033, .020], [0, -.001, .003], .007);
      const rim = outline([[-.020, 0], [-.010, -.020], [.010, -.020], [.020, 0], [.010, .020], [-.010, .020]]);
      rim.holes.push(outline([[-.013, 0], [-.007, -.012], [.007, -.012], [.013, 0], [.007, .012], [-.007, .012]]));
      for (const x of [-.027, .027]) {
        ball(root, 'Resonator diaphragm', materials.charcoal, [x, 0, .013], [.015, .014, .006]);
        sculptedPlate(root, 'Hexagonal horn lip', materials.brass, rim, .010, [x, 0, .017], .0013);
        box(root, 'Resonator center reed', materials.cyan, [.004, .015, .003], [x, 0, .019]);
      }
      break;
    }
    case 9: { // interlocking teeth and a stepped zipper pull
      box(root, 'Zipper mounting pad', materials.charcoal, [.054, .022, .050], [0, -.001, -.022], .007);
      box(root, 'Zipper housing', materials.orange, [.104, .033, .018], [0, -.001, .004], .006);
      box(root, 'Zipper track', materials.charcoal, [.090, .022, .007], [0, -.001, .014]);
      for (const x of [-.036, -.027, -.018, -.009, 0, .009, .018]) {
        box(root, 'Upper zipper tooth', materials.silver, [.004, .012, .004], [x, .003, .018]);
        box(root, 'Lower zipper tooth', materials.cream, [.004, .012, .004], [x + .0045, -.005, .018]);
      }
      const pull = outline([[-.010, .009], [.006, .009], [.006, .002], [.012, -.003],
        [.010, -.015], [.001, -.015], [.001, -.005], [-.010, -.005]]);
      sculptedPlate(root, 'Zipper pull', materials.brass, pull, .007, [.031, 0, .020], .0009);
      break;
    }
    case 10: { // a substantial downturned lip around a sunken frown
      box(root, 'Frown mounting pad', materials.charcoal, [.061, .023, .050], [0, -.002, -.022], .006);
      const lip = new THREE.Shape();
      lip.moveTo(-.050, -.016);
      lip.quadraticCurveTo(-.046, .002, -.027, .013);
      lip.quadraticCurveTo(0, .022, .027, .013);
      lip.quadraticCurveTo(.046, .002, .050, -.016);
      lip.lineTo(.031, -.015);
      lip.quadraticCurveTo(.024, -.003, 0, -.002);
      lip.quadraticCurveTo(-.024, -.003, -.031, -.015);
      lip.closePath();
      const recess = new THREE.Path();
      recess.moveTo(-.032, -.004);
      recess.quadraticCurveTo(-.025, .009, 0, .012);
      recess.quadraticCurveTo(.025, .009, .032, -.004);
      recess.quadraticCurveTo(.021, .004, 0, .004);
      recess.quadraticCurveTo(-.021, .004, -.032, -.004);
      recess.closePath();
      sculptedPlate(root, 'Frown backing', materials.charcoal, lip, .019, [0, 0, .008], .001);
      lip.holes.push(recess);
      sculptedPlate(root, 'Frown surround', materials.brass, lip, .009, [0, 0, .018], .001);
      for (const side of [-1, 1]) {
        const corner = box(root, 'Frown corner caps', materials.cream, [.012, .005, .003], [side * .039, -.010, .023], .001);
        corner.rotation.z = side * -.70;
      }
      break;
    }
    default: throw new RangeError(`Invalid mouth variant: ${index}`);
  }
  return root;
}

function makeEars(materials: HashvatarMaterials, index: number): ComponentGroup {
  const root = component('ears', [0,0.855,0], {
    'head.ear.left': mount('child',[EAR_X,0,0]),
    'head.ear.right': mount('child',[-EAR_X,0,0]),
  });
  for (const side of [1,-1]) {
    const ear = new THREE.Group();
    ear.name = side === 1 ? 'Left ear' : 'Right ear';
    ear.position.x = side * EAR_X;
    ear.scale.x = side;
    root.add(ear);
    switch (index) {
      case 0: // round speaker cups
        ball(ear,'Speaker mount',materials.charcoal,[0,0,0],[.020,.025,.020]);
        ball(ear,'Enamel speaker cup',materials.teal,[.016,0,.019],[.025,.032,.012]);
        torus(ear,'Brass speaker ring',materials.brass,[.016,0,.029],.017,.002,[0,0,0]);
        for (const y of [-.009,0,.009]) box(ear,'Speaker slot',materials.charcoal,[.019,.002,.002],[.016,y,.031]);
        break;
      case 1: // open satellite dishes
        ball(ear,'Dish swivel',materials.charcoal,[0,0,0],[.019,.020,.018]);
        ball(ear,'Dish back',materials.teal,[.019,0,.011],[.022,.038,.014]);
        torus(ear,'Dish lip',materials.brass,[.024,0,.023],.021,.003,[0,0,0]);
        ball(ear,'Dish feed',materials.cream,[.025,0,.030],[.008,.008,.006]);
        tube(ear,'Feed arm',materials.silver,[[.015,0,.018],[.024,0,.028]],.002,5);
        break;
      case 2: // comms stack with aerial
        box(ear,'Comms base',materials.charcoal,[.035,.045,.022],[.009,0,.002]);
        box(ear,'Comms enamel panel',materials.orange,[.027,.032,.012],[.016,0,.015]);
        ball(ear,'Comms lamp',materials.cyan,[.016,0,.023],[.010,.010,.004]);
        tube(ear,'Comms aerial',materials.brass,[[.012,.015,.005],[.012,.031,.005],[.018,.040,.008]],.002,8);
        break;
      case 3: // compact round ear caps
        ball(ear,'Ear gasket',materials.charcoal,[0,0,0],[.018,.022,.018]);
        ball(ear,'Round enamel cap',materials.cream,[.015,0,.012],[.025,.027,.018]);
        ball(ear,'Center medallion',materials.teal,[.027,0,.026],[.008,.010,.004]);
        break;
      case 4: // swept fins
        ball(ear,'Fin root',materials.charcoal,[0,0,0],[.018,.020,.018]);
        mesh(ear,'Swept ear fin',new THREE.ConeGeometry(.027,.058,5),materials.teal,[.020,0,.010],[.65,1,.35],[0,0,-Math.PI/2]);
        tube(ear,'Fin inlay',materials.cream,[[.012,-.012,.025],[.026,0,.028],[.041,.014,.022]],.0025,8);
        break;
      case 5: // radar dish with rotating cross and center beacon
        ball(ear,'Radar base',materials.charcoal,[0,0,0],[.020,.023,.020]);
        ball(ear,'Radar dish',materials.teal,[.018,0,.012],[.028,.040,.016]);
        torus(ear,'Radar rim',materials.brass,[.024,0,.023],.021,.0025,[0,0,0]);
        box(ear,'Radar sweep vertical',materials.cream,[.003,.033,.003],[.028,0,.027]);
        box(ear,'Radar sweep horizontal',materials.cream,[.033,.003,.003],[.028,0,.027]);
        ball(ear,'Radar beacon',materials.cyan,[.028,0,.030],[.007,.007,.004]);
        break;
      default: throw new RangeError(`Invalid ears variant: ${index}`);
    }
  }
  return root;
}

type FaceFactory = (materials: HashvatarMaterials, index: number) => ComponentGroup;
const factories: Record<FaceDesignSlot, readonly [number, FaceFactory]> = {
  hairstyle: [15, makeHair],
  'robot-eyes': [11, makeEyes],
  nose: [9, makeNose],
  mouth: [11, makeMouth],
  ears: [6, makeEars],
};

/** Create a face component with its canonical root datum and socket metadata. */
export function createFaceDesign(slotId: FaceDesignSlot, materials: HashvatarMaterials, variantIndex: number): ComponentGroup {
  const definition = factories[slotId];
  if (!definition) throw new RangeError(`Unknown face design slot: ${slotId}`);
  const [count, factory] = definition;
  if (!Number.isInteger(variantIndex) || variantIndex < 0 || variantIndex >= count) {
    throw new RangeError(`Invalid ${slotId} variant index: ${variantIndex}`);
  }
  const materialSlots: readonly MaterialSlot[] = ['orange','teal','cream','charcoal','brass','glass','cyan','silver'];
  for (const key of materialSlots) {
    if (!materials?.[key]) throw new Error(`Missing face design material: ${key}`);
  }
  const design = factory(materials, variantIndex);
  design.userData.variantIndex = variantIndex;
  return design;
}
