import * as THREE from 'three';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outputRoot = resolve(packageRoot, 'models/generated');
await mkdir(outputRoot, { recursive: true });

const [limbs, torsos, faces, heads, antennaEars] = await Promise.all([
  import('../build-assets/limb-designs.js'),
  import('../build-assets/torso-designs.js'),
  import('../build-assets/face-designs.js'),
  import('../build-assets/head-shell-designs.js'),
  import('../build-assets/antenna-ear-designs.js'),
]);

const definitions = [
  ['legs', 11, (index, materials) => limbs.createLegDesign(materials, index)],
  ['torso', 14, (index, materials) => torsos.createTorsoDesign(materials, index)],
  ['arms', 11, (index, materials) => limbs.createArmDesign(materials, index)],
  ['head-shell', 15, (index, materials) => heads.createHeadShellDesign(materials, index)],
  ['antennae', 11, (index, materials) => antennaEars.createAntennaDesign(materials, index)],
  ['hairstyle', 15, (index, materials) => faces.createFaceDesign('hairstyle', materials, index)],
  ['robot-eyes', 11, (index, materials) => faces.createFaceDesign('robot-eyes', materials, index)],
  ['nose', 9, (index, materials) => faces.createFaceDesign('nose', materials, index)],
  ['mouth', 11, (index, materials) => faces.createFaceDesign('mouth', materials, index)],
  ['ears', 11, (index, materials) => antennaEars.createEarDesign(materials, index)],
];

const materialSlots = ['orange', 'teal', 'cream', 'charcoal', 'brass', 'glass', 'cyan', 'silver'];
const materials = Object.fromEntries(materialSlots.map((slot) => {
  const material = new THREE.MeshStandardMaterial({ color: '#ffffff', metalness: 0.2, roughness: 0.3 });
  material.name = slot;
  return [slot, material];
}));

for (const [slot, count, create] of definitions) {
  for (let index = 0; index < count; index += 1) {
    const id = `${slot}-${String(index + 1).padStart(2, '0')}`;
    const group = create(index, materials);
    group.userData.componentId = id;
    group.userData.variantIndex = index;
    group.updateMatrixWorld(true);
    group.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.geometry = new THREE.BufferGeometry().copy(object.geometry);
      }
    });
    const json = JSON.stringify(group.toJSON());
    await writeFile(resolve(outputRoot, `${id}.ts`), `const asset: object = ${json};\nexport default asset;\n`);
    const geometries = new Set();
    group.traverse((object) => { if (object instanceof THREE.Mesh) geometries.add(object.geometry); });
    geometries.forEach((geometry) => geometry.dispose());
  }
}

Object.values(materials).forEach((material) => material.dispose());
console.log(`Generated ${definitions.reduce((sum, [, count]) => sum + count, 0)} per-ID geometry payloads.`);
