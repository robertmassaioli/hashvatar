import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createHeadBase } from './models/face-components.js';
import {
  POCKET_PAL_CATALOG,
  POCKET_PAL_PALETTE_IDS,
  createPaletteMaterials,
} from './models/component-catalog.js';
import { selectHashvatar } from '../packages/hashvatar/index.js';
import { cameraPresets } from './poses/index.js';
import './styles.css';

const canvas = document.querySelector('#avatar-canvas');
const stage = document.querySelector('#stage');
const loading = document.querySelector('#loading');

const materials = {
  orange: new THREE.MeshStandardMaterial({ color: '#f36e18', metalness: 0.19, roughness: 0.25 }),
  teal: new THREE.MeshStandardMaterial({ color: '#2faaa1', metalness: 0.22, roughness: 0.24 }),
  cream: new THREE.MeshStandardMaterial({ color: '#f0dfbf', metalness: 0.08, roughness: 0.34 }),
  charcoal: new THREE.MeshStandardMaterial({ color: '#292c2c', metalness: 0.42, roughness: 0.29 }),
  brass: new THREE.MeshStandardMaterial({ color: '#c89b52', metalness: 0.72, roughness: 0.25 }),
  glass: new THREE.MeshStandardMaterial({ color: '#172b31', metalness: 0.38, roughness: 0.16 }),
  cyan: new THREE.MeshStandardMaterial({
    color: '#6eece2', emissive: '#139f96', emissiveIntensity: 0.8, metalness: 0.14, roughness: 0.2,
  }),
  silver: new THREE.MeshStandardMaterial({ color: '#aebbb6', metalness: 0.77, roughness: 0.28 }),
};

const scene = new THREE.Scene();
scene.background = new THREE.Color('#e8eee8');

const camera = new THREE.PerspectiveCamera(33, 1, 0.1, 30);

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: false,
  preserveDrawingBuffer: true,
  powerPreference: 'high-performance',
});
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.13;
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = false;
controls.enablePan = false;
controls.minDistance = 1.25;
controls.maxDistance = 4.8;
controls.minPolarAngle = 0.18;
controls.maxPolarAngle = Math.PI * 0.88;
controls.update();

scene.add(new THREE.HemisphereLight('#fff8ed', '#657b7a', 2.0));

const keyLight = new THREE.DirectionalLight('#fff1d7', 3.2);
keyLight.position.set(-2.4, 3.4, 3.0);
scene.add(keyLight);

const fillLight = new THREE.DirectionalLight('#b9e6e1', 1.5);
fillLight.position.set(2.6, 1.9, 1.1);
scene.add(fillLight);

const rimLight = new THREE.DirectionalLight('#ffad67', 2.1);
rimLight.position.set(0.5, 2.9, -2.5);
scene.add(rimLight);

const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(8, 8),
  new THREE.MeshStandardMaterial({ color: '#e8eee8', roughness: 0.9, metalness: 0 }),
);
floor.rotation.x = -Math.PI / 2;
floor.position.y = -0.008;
scene.add(floor);

const contactShadow = new THREE.Mesh(
  new THREE.CircleGeometry(0.23, 40),
  new THREE.MeshBasicMaterial({ color: '#344846', transparent: true, opacity: 0.12, depthWrite: false }),
);
contactShadow.rotation.x = -Math.PI / 2;
contactShadow.scale.set(1.8, 0.67, 1);
contactShadow.position.set(0, -0.005, 0.015);
scene.add(contactShadow);

const displaySlots = [
  { id: 'legs', catalogSlot: 'legs', title: 'Leg set', color: '#ed781f' },
  { id: 'torso', catalogSlot: 'torso', title: 'Torso', color: '#319e96' },
  { id: 'arms', catalogSlot: 'arms', title: 'Arm set', color: '#ed781f' },
  { id: 'head-base', title: 'Head shell', color: '#ef771d', fixed: true },
  { id: 'hairstyle', catalogSlot: 'hairstyle', title: 'Crown crest', color: '#319e96' },
  { id: 'robot-eyes', catalogSlot: 'robot-eyes', selectionKey: 'robotEyes', title: 'Eyes + visor', color: '#283639' },
  { id: 'nose', catalogSlot: 'nose', title: 'Sensor nose', color: '#319e96' },
  { id: 'mouth', catalogSlot: 'mouth', title: 'Speaker mouth', color: '#283639' },
  { id: 'ears', catalogSlot: 'ears', title: 'Ear set', color: '#319e96' },
];

const selectionCatalog = {
  slots: {
    legs: POCKET_PAL_CATALOG.legs.map(({ id }) => id),
    torso: POCKET_PAL_CATALOG.torso.map(({ id }) => id),
    arms: POCKET_PAL_CATALOG.arms.map(({ id }) => id),
    hairstyle: POCKET_PAL_CATALOG.hairstyle.map(({ id }) => id),
    robotEyes: POCKET_PAL_CATALOG['robot-eyes'].map(({ id }) => id),
    nose: POCKET_PAL_CATALOG.nose.map(({ id }) => id),
    mouth: POCKET_PAL_CATALOG.mouth.map(({ id }) => id),
    ears: POCKET_PAL_CATALOG.ears.map(({ id }) => id),
  },
  palettes: [...POCKET_PAL_PALETTE_IDS],
};

const visibility = new Map(displaySlots.map(({ id }) => [id, true]));
const partRows = new Map();
let avatar = null;
let currentPaletteMaterials = null;
let currentHash = '';

const socketPairs = [
  ['torso', 'hip.left', 'legs', 'leg.left'],
  ['torso', 'hip.right', 'legs', 'leg.right'],
  ['torso', 'shoulder.left', 'arms', 'arm.left'],
  ['torso', 'shoulder.right', 'arms', 'arm.right'],
  ['torso', 'neck', 'head-base', 'head.neck'],
  ['head-base', 'head.hair', 'hairstyle', 'head.hair'],
  ['head-base', 'head.eyes', 'robot-eyes', 'head.eyes'],
  ['head-base', 'head.nose', 'nose', 'head.nose'],
  ['head-base', 'head.mouth', 'mouth', 'head.mouth'],
  ['head-base', 'head.ear.left', 'ears', 'head.ear.left'],
  ['head-base', 'head.ear.right', 'ears', 'head.ear.right'],
];

function socketWorldPosition(parts, slotId, socketId) {
  const part = parts.get(slotId);
  const socket = part?.userData.sockets?.[socketId];
  if (!socket) throw new Error(`Missing ${slotId}.${socketId} socket.`);
  return new THREE.Vector3(...part.userData.rootAnchor).add(new THREE.Vector3(...socket.position));
}

function validateInterfaces(parts) {
  for (const [parentSlot, parentId, childSlot, childId] of socketPairs) {
    const parent = parts.get(parentSlot).userData.sockets[parentId];
    const child = parts.get(childSlot).userData.sockets[childId];
    if (parent.role !== 'parent' || child.role !== 'child') {
      throw new Error(`Invalid socket roles: ${parentSlot}.${parentId} → ${childSlot}.${childId}`);
    }
    if (parent.profile !== child.profile) {
      throw new Error(`Socket profiles differ: ${parent.profile} vs ${child.profile}`);
    }
    if (socketWorldPosition(parts, parentSlot, parentId).distanceTo(socketWorldPosition(parts, childSlot, childId)) > 0.001) {
      throw new Error(`Socket positions exceed the 1 mm tolerance: ${parentSlot}.${parentId} → ${childSlot}.${childId}`);
    }
  }
}

function disposeAvatar(group) {
  if (!group) return;
  group.traverse((object) => {
    if (object.isMesh) object.geometry.dispose();
  });
  scene.remove(group);
}

function buildAvatar(hash) {
  const recipe = selectHashvatar(hash, selectionCatalog);
  const paletteMaterials = createPaletteMaterials(materials, recipe.palette);
  const nextAvatar = new THREE.Group();
  nextAvatar.name = `Pocket Pal · ${hash.slice(0, 8)}`;
  const parts = new Map();

  try {
    for (const slot of displaySlots) {
      let group;
      let choiceId = 'shared';
      let choiceName = 'Shared base';

      if (slot.fixed) {
        group = createHeadBase(paletteMaterials);
      } else {
        const selectionKey = slot.selectionKey ?? slot.catalogSlot;
        choiceId = recipe.components[selectionKey];
        const option = POCKET_PAL_CATALOG[slot.catalogSlot].find(({ id }) => id === choiceId);
        if (!option) throw new Error(`Catalog has no ${slot.id} option ${choiceId}.`);
        group = option.create(paletteMaterials);
        choiceName = option.name;
      }

      const anchor = group.userData.rootAnchor;
      if (!Array.isArray(anchor) || anchor.length !== 3) throw new Error(`Component ${slot.id} has no valid rootAnchor.`);
      group.position.fromArray(anchor);
      group.visible = visibility.get(slot.id) ?? true;
      group.userData.componentId = choiceId;
      group.traverse((object) => {
        if (object.isMesh) {
          object.castShadow = true;
          object.receiveShadow = true;
          object.frustumCulled = true;
        }
      });
      nextAvatar.add(group);
      parts.set(slot.id, group);
      const row = partRows.get(slot.id);
      if (row) row.querySelector('.part-choice').textContent = slot.fixed ? 'Shared' : `${choiceName} · ${choiceId}`;
    }

    validateInterfaces(parts);
    scene.add(nextAvatar);
  } catch (error) {
    disposeAvatar(nextAvatar);
    for (const material of Object.values(paletteMaterials)) material.dispose();
    throw error;
  }

  disposeAvatar(avatar);
  if (currentPaletteMaterials) {
    for (const material of Object.values(currentPaletteMaterials)) material.dispose();
  }
  avatar = nextAvatar;
  currentPaletteMaterials = paletteMaterials;
  currentHash = hash.toLowerCase();
  document.querySelector('#avatar-id').textContent = `${currentHash.slice(0, 12)}…`;
  document.querySelector('#palette-name').textContent = recipe.palette;
  document.querySelector('#socket-status').textContent = `${socketPairs.length} / ${socketPairs.length} INTERFACES ALIGNED`;
  document.querySelector('#hash-status').textContent = 'Avatar selected locally from this SHA-256 digest.';
  document.querySelector('#hash-status').classList.remove('is-error');
  render();
  return recipe;
}

const partList = document.querySelector('#part-list');
for (const part of displaySlots) {
  const row = document.createElement('label');
  row.className = 'part-row';
  row.htmlFor = `show-${part.id}`;
  row.innerHTML = `
    <span class="part-name"><i style="--part-color:${part.color}"></i><span class="part-text"><span>${part.title}</span><small class="part-choice">—</small></span></span>
    <span class="toggle-control"><input id="show-${part.id}" type="checkbox" checked><span class="toggle-track"><span></span></span></span>
  `;
  const checkbox = row.querySelector('input');
  checkbox.setAttribute('aria-label', `Show ${part.title}`);
  checkbox.addEventListener('change', () => {
    visibility.set(part.id, checkbox.checked);
    const group = avatar?.children.find((child) => child.userData.slotId === part.id);
    if (group) group.visible = checkbox.checked;
    render();
  });
  partRows.set(part.id, row);
  partList.append(row);
}

const cameraPresetById = Object.fromEntries(Object.values(cameraPresets).map((preset) => [preset.id, preset]));
function setCameraPreset(id) {
  const preset = cameraPresetById[id];
  if (!preset) return;
  camera.position.fromArray(preset.position);
  camera.fov = preset.fovDegrees;
  camera.updateProjectionMatrix();
  controls.target.fromArray(preset.target);
  controls.update();
  render();
}

const cameraSelect = document.querySelector('#camera-view');
for (const preset of Object.values(cameraPresets)) {
  const option = document.createElement('option');
  option.value = preset.id;
  option.textContent = preset.label;
  cameraSelect.append(option);
}
cameraSelect.addEventListener('change', () => setCameraPreset(cameraSelect.value));

document.querySelector('#reset-view').addEventListener('click', () => {
  cameraSelect.value = 'three-quarter';
  setCameraPreset(cameraSelect.value);
});

const hashInput = document.querySelector('#hash-input');
const hashStatus = document.querySelector('#hash-status');
function submitHash() {
  try {
    const recipe = buildAvatar(hashInput.value.trim());
    const url = new URL(window.location.href);
    url.searchParams.set('hash', currentHash);
    window.history.replaceState({}, '', url);
    return recipe;
  } catch (error) {
    hashStatus.textContent = error.message;
    hashStatus.classList.add('is-error');
    return null;
  }
}

const queryHash = new URLSearchParams(window.location.search).get('hash');
hashInput.value = queryHash ?? '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
document.querySelector('#hash-form').addEventListener('submit', (event) => {
  event.preventDefault();
  submitHash();
});

const randomHashButton = document.querySelector('#random-hash');
randomHashButton.addEventListener('click', async () => {
  randomHashButton.disabled = true;
  hashStatus.textContent = 'Generating a random SHA-256 digest…';
  hashStatus.classList.remove('is-error');
  try {
    const entropy = crypto.getRandomValues(new Uint8Array(32));
    const digest = await crypto.subtle.digest('SHA-256', entropy);
    hashInput.value = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
    submitHash();
  } catch (error) {
    hashStatus.textContent = `Could not generate a hash: ${error.message}`;
    hashStatus.classList.add('is-error');
  } finally {
    randomHashButton.disabled = false;
  }
});

document.querySelector('#save-image').addEventListener('click', () => {
  render();
  renderer.domElement.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const download = document.createElement('a');
    download.href = url;
    download.download = `hashvatar-${currentHash.slice(0, 8)}.png`;
    download.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, 'image/png');
});

const resizeObserver = new ResizeObserver(() => {
  const { width, height } = stage.getBoundingClientRect();
  if (!width || !height) return;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
  renderer.setSize(width, height, false);
  render();
});
resizeObserver.observe(stage);
controls.addEventListener('change', render);
cameraSelect.value = 'three-quarter';
setCameraPreset(cameraSelect.value);
submitHash();

function render() {
  renderer.render(scene, camera);
}

render();
loading.classList.add('is-hidden');
