import * as THREE from 'three';

const PROFILE = 'face-mount-v1';
const EAR_X = 0.150;

function component(slotId, rootAnchor, sockets) {
  const root = new THREE.Group();
  root.name = slotId;
  root.userData = { slotId, rootAnchor, sockets };
  return root;
}

function mount(role, position = [0, 0, 0]) {
  return { position, profile: PROFILE, role };
}

function mesh(parent, name, geometry, material, position = [0, 0, 0], scale, rotation) {
  const object = new THREE.Mesh(geometry, material);
  object.name = name;
  object.position.set(...position);
  if (scale) object.scale.set(...scale);
  if (rotation) object.rotation.set(...rotation);
  parent.add(object);
  return object;
}

function box(parent, name, material, size, position, radius = 0.002) {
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

function ball(parent, name, material, position, size, segments = 12) {
  return mesh(parent, name, new THREE.SphereGeometry(1, segments, Math.max(6, Math.floor(segments * 0.65))), material, position, size);
}

function cone(parent, name, material, position, radius, height, radial = 8, rotation = [0, 0, 0]) {
  return mesh(parent, name, new THREE.ConeGeometry(radius, height, radial), material, position, undefined, rotation);
}

function tube(parent, name, material, points, radius, tubularSegments = 20) {
  const curve = new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(...point)));
  return mesh(parent, name, new THREE.TubeGeometry(curve, tubularSegments, radius, 6, false), material);
}

function torus(parent, name, material, position, radius, tubeRadius, rotation = [0, 0, 0]) {
  return mesh(parent, name, new THREE.TorusGeometry(radius, tubeRadius, 8, 20), material, position, undefined, rotation);
}

function faceRoot(slotId, anchor, socketName) {
  return component(slotId, anchor, { [socketName]: mount('child') });
}

// The outer visor is intentionally identical in every eye option. Designs only
// replace the lenses and illuminated details inside its fixed 218 × 74 mm frame.
function makeEyes(materials, index) {
  const root = faceRoot('robot-eyes', [0, 0.875, 0.125], 'head.eyes');
  box(root, 'Fixed charcoal faceplate', materials.charcoal, [0.218, 0.074, 0.030], [0, 0, 0.001]);
  box(root, 'Fixed smoked-glass faceplate', materials.glass, [0.204, 0.062, 0.020], [0, 0, 0.009]);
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
    case 1: // twin round lamps
      for (const x of [-.052,.052]) {
        ball(root, 'Brass lamp bezel', brass, [x,0,.021], [.022,.022,.005]);
        ball(root, 'Round cyan eye', glow, [x,0,.025], [.015,.015,.004]);
        ball(root, 'Dark pupil', dark, [x,0,.028], [.005,.009,.002]);
      }
      break;
    case 2: // one broad panoramic lens with twin pupils
      box(root, 'Panoramic lens rim', brass, [.145,.038,.006], [0,0,.020]);
      box(root, 'Panoramic cyan lens', glow, [.132,.027,.004], [0,0,.024]);
      for (const x of [-.032,.032]) ball(root, 'Panoramic pupil', dark, [x,0,.027], [.009,.016,.002]);
      break;
    case 3: // softened kindly eyes
      for (const x of xs) {
        ball(root, 'Cream eye surround', materials.cream, [x,0,.020], [.027,.024,.005]);
        ball(root, 'Kind cyan eye', glow, [x,.001,.024], [.020,.016,.004]);
        ball(root, 'Kind pupil', dark, [x,-.002,.027], [.005,.009,.002]);
      }
      break;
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
    case 6: // curious unequal eyes and lifted brows
      for (const [x,r] of [[-.055,.012],[.047,.019]]) {
        ball(root, 'Curious eye bezel', brass, [x,0,.020], [r*1.45,r*1.4,.004]);
        ball(root, 'Curious cyan lens', glow, [x,0,.024], [r,r,.004]);
        ball(root, 'Curious pupil', dark, [x+.002,-.002,.027], [r*.30,r*.48,.002]);
      }
      tube(root, 'Raised left brow', materials.cream, [[-.077,.018,.022],[-.055,.025,.023],[-.034,.020,.022]], .0025, 10);
      tube(root, 'Raised right brow', materials.cream, [[.028,.020,.022],[.049,.026,.023],[.072,.018,.022]], .0025, 10);
      break;
    case 7: // starfield constellation
      for (const [x,y,r] of [[-.073,.010,.004],[-.050,-.009,.006],[-.027,.009,.003],[0,-.004,.007],[.027,.011,.004],[.051,-.010,.005],[.075,.005,.003]]) {
        ball(root, 'Starfield light', glow, [x,y,.024], [r,r,.003], 8);
      }
      for (const x of [-.052,.052]) {
        const star = new THREE.OctahedronGeometry(.009, 0);
        mesh(root, 'Brass star', star, brass, [x,0,.022], [1,.8,.4]);
      }
      break;
    default: throw new RangeError(`Invalid robot-eyes variant: ${index}`);
  }
  return root;
}

function makeHair(materials, index) {
  const root = faceRoot('hairstyle', [0, 0.985, 0], 'head.hair');
  const dark = materials.charcoal;
  const teal = materials.teal;
  const orange = materials.orange;
  const cream = materials.cream;
  const brass = materials.brass;
  // Every style seats on the crown; all ornament stays inside the hair datum envelope.
  box(root, 'Crown mounting gasket', dark, [.112,.012,.145], [0,-.039,-.005]);
  switch (index) {
    case 0: // swept quiff
      ball(root, 'Quiff base', teal, [0,-.024,.008], [.060,.018,.070]);
      cone(root, 'Swept quiff', orange, [.004,-.018,.030], .024,.035,8,[0,0,-.42]);
      ball(root, 'Cream quiff stripe', cream, [-.018,-.008,.031], [.008,.004,.038]);
      break;
    case 1: // twin fins
      for (const x of [-.040,.040]) {
        box(root, 'Fin collar', dark, [.045,.009,.054], [x,-.031,0]);
        cone(root, 'Enamel fin', teal, [x,-.012,.004], .027,.040,5,[0,0,x < 0 ? -.24 : .24]);
      }
      break;
    case 2: // coiled crest
      ball(root, 'Coil cushion', orange, [0,-.029,0], [.051,.014,.066]);
      torus(root, 'Teal hair coil', teal, [0,-.010,.005], .027,.008,[Math.PI/2,0,0]);
      ball(root, 'Coil center cap', cream, [0,-.010,.032], [.012,.012,.005]);
      break;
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
    case 9: // side-parted wave
      ball(root, 'Wave cushion', teal, [0,-.028,0], [.062,.016,.077]);
      tube(root, 'Raised wave ridge', cream, [[-.055,-.014,-.025],[-.030,-.005,.004],[.010,-.003,.032],[.045,-.012,.039]], .008, 16);
      box(root, 'Side part', dark, [.004,.004,.083], [.012,-.009,.004]);
      break;
    case 10: // clustered tufts
      for (const [x,z,s] of [[-.043,-.018,.034],[-.020,.012,.041],[.010,-.014,.033],[.040,.022,.045]]) {
        ball(root, 'Tuft base', orange, [x,-.030,z], [s,.012,s*1.05]);
        cone(root, 'Pointed tuft', teal, [x,-.014,z+.008], s*.48,.031,5,[0,0,x*.7]);
      }
      break;
    case 11: // low shell cap with side vents
      ball(root, 'Pilot cap shell', teal, [0,-.024,-.002], [.073,.021,.102], 10);
      box(root, 'Cap visor', orange, [.126,.008,.039], [0,-.020,.060]);
      for (const x of [-.043,-.028,.028,.043]) box(root, 'Cap vent', dark, [.006,.003,.018], [x,-.004,-.004]);
      ball(root, 'Cap badge', cream, [0,-.004,.038], [.014,.010,.004]);
      break;
    default: throw new RangeError(`Invalid hairstyle variant: ${index}`);
  }
  return root;
}

function makeNose(materials, index) {
  const root = faceRoot('nose', [0, 0.835, 0.135], 'head.nose');
  switch (index) {
    case 0: // classic button sensor
      ball(root, 'Button bezel', materials.brass, [0,-.009,.009], [.025,.022,.009]);
      ball(root, 'Button lens', materials.glass, [0,-.009,.016], [.017,.015,.006]);
      ball(root, 'Button glint', materials.cyan, [-.004,-.005,.020], [.004,.004,.002]);
      break;
    case 1: // beacon stack
      box(root, 'Beacon foot', materials.charcoal, [.034,.011,.018], [0,-.021,.003]);
      cone(root, 'Beacon housing', materials.orange, [0,-.008,.008], .016,.027,7);
      ball(root, 'Beacon lens', materials.cyan, [0,-.004,.019], [.008,.007,.004]);
      break;
    case 2: // dual sensor nostrils
      box(root, 'Dual sensor bridge', materials.teal, [.045,.013,.020], [0,-.013,.006]);
      for (const x of [-.012,.012]) {
        ball(root, 'Brass sensor rim', materials.brass, [x,-.010,.017], [.010,.010,.005]);
        ball(root, 'Dark sensor aperture', materials.charcoal, [x,-.010,.021], [.005,.006,.003]);
      }
      break;
    case 3: // faceted prism
      mesh(root, 'Prism nose', new THREE.OctahedronGeometry(.020,0), materials.teal, [0,-.013,.010], [1,.8,.85], [0,0,Math.PI/4]);
      box(root, 'Prism face', materials.cyan, [.013,.011,.003], [0,-.011,.026]);
      break;
    case 4: // friendly snout with twin ports
      ball(root, 'Snout housing', materials.orange, [0,-.015,.006], [.027,.019,.016]);
      ball(root, 'Snout pad', materials.cream, [0,-.013,.017], [.020,.013,.006]);
      for (const x of [-.008,.008]) ball(root, 'Snout port', materials.charcoal, [x,-.017,.021], [.003,.004,.002], 8);
      break;
    case 5: // tiny periscope optic
      box(root, 'Optic base', materials.teal, [.023,.010,.018], [0,-.024,.003]);
      box(root, 'Optic stem', materials.brass, [.010,.022,.010], [0,-.009,.009]);
      ball(root, 'Optic lens rim', materials.charcoal, [0,.002,.014], [.017,.014,.006]);
      ball(root, 'Optic lens', materials.cyan, [0,.002,.019], [.010,.009,.004]);
      break;
    default: throw new RangeError(`Invalid nose variant: ${index}`);
  }
  return root;
}

function makeMouth(materials, index) {
  const root = faceRoot('mouth', [0, 0.785, 0.125], 'head.mouth');
  switch (index) {
    case 0: // horizontal speaker with vertical ribs
      box(root, 'Speaker bezel', materials.teal, [.106,.034,.018], [0,0,.003]);
      box(root, 'Speaker cavity', materials.charcoal, [.090,.021,.009], [0,0,.014]);
      for (let i=-3;i<=3;i++) box(root, 'Speaker rib', materials.cream, [.003,.012-Math.abs(i)*.001,.002], [i*.011,0,.020]);
      break;
    case 1: // curved smile
      tube(root, 'Smile outline', materials.brass, [[-.047,.007,.007],[-.034,-.010,.014],[0,-.016,.017],[.034,-.010,.014],[.047,.007,.007]], .004, 18);
      tube(root, 'Smile light', materials.cyan, [[-.036,.002,.014],[-.022,-.009,.019],[0,-.012,.021],[.022,-.009,.019],[.036,.002,.014]], .0025, 16);
      break;
    case 2: // broad grille and cross slats
      box(root, 'Grille surround', materials.orange, [.116,.042,.020], [0,0,.003]);
      box(root, 'Dark grille', materials.charcoal, [.096,.026,.009], [0,0,.015]);
      for (const y of [-.007,0,.007]) box(root, 'Grille slat', materials.silver, [.084,.002,.002], [0,y,.021]);
      break;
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
    case 5: // radio grille with side dials
      box(root, 'Radio panel', materials.charcoal, [.085,.032,.015], [0,0,.006]);
      for (const x of [-.026,-.013,0,.013,.026]) ball(root, 'Radio grille dot', materials.cream, [x,0,.016], [.003,.006,.002], 8);
      for (const x of [-.050,.050]) ball(root, 'Radio dial', materials.brass, [x,0,.012], [.009,.012,.005]);
      break;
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
    default: throw new RangeError(`Invalid mouth variant: ${index}`);
  }
  return root;
}

function makeEars(materials, index) {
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

const factories = {
  hairstyle: [12, makeHair],
  'robot-eyes': [8, makeEyes],
  nose: [6, makeNose],
  mouth: [8, makeMouth],
  ears: [6, makeEars],
};

/** Create a face component with its canonical root datum and socket metadata. */
export function createFaceDesign(slotId, materials, variantIndex) {
  const definition = factories[slotId];
  if (!definition) throw new RangeError(`Unknown face design slot: ${slotId}`);
  const [count, factory] = definition;
  if (!Number.isInteger(variantIndex) || variantIndex < 0 || variantIndex >= count) {
    throw new RangeError(`Invalid ${slotId} variant index: ${variantIndex}`);
  }
  for (const key of ['orange','teal','cream','charcoal','brass','glass','cyan','silver']) {
    if (!materials?.[key]) throw new Error(`Missing face design material: ${key}`);
  }
  const design = factory(materials, variantIndex);
  design.userData.variantIndex = variantIndex;
  return design;
}
