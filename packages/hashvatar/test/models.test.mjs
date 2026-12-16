import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import {
  createHashvatarAvatar,
  loadHashvatarModels,
  POCKET_PAL_MODEL_CATALOG,
  POCKET_PAL_PALETTE_IDS,
} from '../dist/models/index.js';

const selection = {
  components: {
    legs: 'legs-06',
    torso: 'torso-08',
    arms: 'arms-07',
    headShell: 'head-shell-15',
    antennae: 'antennae-04',
    hairstyle: 'hairstyle-14',
    robotEyes: 'robot-eyes-03',
    nose: 'nose-03',
    mouth: 'mouth-10',
    ears: 'ears-09',
  },
  palette: 'palette-01',
};

test('model metadata covers the bundled component IDs without loading model factories', () => {
  assert.equal(Object.values(POCKET_PAL_MODEL_CATALOG).reduce((sum, models) => sum + models.length, 0), 119);
  assert.equal(POCKET_PAL_PALETTE_IDS.length, 8);
  assert.deepEqual(POCKET_PAL_MODEL_CATALOG.legs[0], 'legs-01');
});

test('selection-aware model loader returns exactly one factory for each selected slot', async () => {
  const factories = await loadHashvatarModels(selection);
  assert.deepEqual(Object.keys(factories), ['legs', 'torso', 'arms', 'head-shell', 'antennae', 'hairstyle', 'robot-eyes', 'nose', 'mouth', 'ears']);
  const materials = Object.fromEntries(['orange', 'teal', 'cream', 'charcoal', 'brass', 'glass', 'cyan', 'silver']
    .map((slot) => [slot, new THREE.MeshStandardMaterial()]))
    ;
  const leg = factories.legs(materials);
  assert.equal(leg.userData.slotId, 'legs');
  assert.equal(leg.userData.variantIndex, 5);
  assert.equal(leg.userData.componentId, 'legs-06');
  leg.traverse((object) => { if (object instanceof THREE.Mesh) object.geometry.dispose(); });
  Object.values(materials).forEach((material) => material.dispose());
});

test('every catalog ID has a working lazy import target', async () => {
  const selectionKeys = {
    legs: 'legs', torso: 'torso', arms: 'arms', 'head-shell': 'headShell',
    antennae: 'antennae', hairstyle: 'hairstyle', 'robot-eyes': 'robotEyes',
    nose: 'nose', mouth: 'mouth', ears: 'ears',
  };
  for (const [slot, ids] of Object.entries(POCKET_PAL_MODEL_CATALOG)) {
    const selectionKey = selectionKeys[slot];
    for (const id of ids) {
      const loaded = await loadHashvatarModels({
        ...selection,
        components: { ...selection.components, [selectionKey]: id },
      });
      assert.equal(typeof loaded[slot], 'function', `${slot}/${id} should resolve a factory`);
    }
  }
});

test('convenience helper assembles a full avatar and rejects unsupported IDs', async () => {
  const avatar = await createHashvatarAvatar(selection);
  assert.equal(avatar.group.children.length, 10);
  assert.equal(avatar.group.children.find((part) => part.userData.slotId === 'head-shell').userData.variantIndex, 14);
  const bounds = new THREE.Box3().setFromObject(avatar.group);
  const size = bounds.getSize(new THREE.Vector3());
  assert.ok(size.x < 0.8 && size.y < 1.1 && size.z < 0.8, 'serialized geometry should preserve authored component scales');
  assert.ok(bounds.min.y > -0.03 && bounds.max.y < 1.1, 'the full avatar should remain within its one-metre design envelope');
  avatar.dispose();

  await assert.rejects(
    loadHashvatarModels({ ...selection, components: { ...selection.components, legs: 'legs-99' } }),
    /Unknown bundled Hashvatar model ID/,
  );
});
