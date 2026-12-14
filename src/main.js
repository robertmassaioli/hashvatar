import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createLegs, createTorso, createArms } from './models/body-components.js';
import {
  createHeadBase,
  createHairstyle,
  createRobotEyes,
  createNose,
  createMouth,
  createEars,
} from './models/face-components.js';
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
const homeCameraPosition = new THREE.Vector3(1.42, 1.06, 2.53);
camera.position.copy(homeCameraPosition);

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
controls.target.set(0, 0.51, 0);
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

const avatar = new THREE.Group();
avatar.name = 'Pocket Pal · one of each component';
scene.add(avatar);

const componentDefinitions = [
  { id: 'legs', title: 'Leg set', group: createLegs(materials), color: '#ed781f' },
  { id: 'torso', title: 'Torso', group: createTorso(materials), color: '#319e96' },
  { id: 'arms', title: 'Arm set', group: createArms(materials), color: '#ed781f' },
  { id: 'head-base', title: 'Head shell', group: createHeadBase(materials), color: '#ef771d' },
  { id: 'hairstyle', title: 'Crown crest', group: createHairstyle(materials), color: '#319e96' },
  { id: 'robot-eyes', title: 'Eyes + visor', group: createRobotEyes(materials), color: '#283639' },
  { id: 'nose', title: 'Sensor nose', group: createNose(materials), color: '#319e96' },
  { id: 'mouth', title: 'Speaker mouth', group: createMouth(materials), color: '#283639' },
  { id: 'ears', title: 'Ear set', group: createEars(materials), color: '#319e96' },
];

const bySlot = new Map();
for (const part of componentDefinitions) {
  const anchor = part.group.userData.rootAnchor;
  if (!Array.isArray(anchor) || anchor.length !== 3) {
    throw new Error(`Component ${part.id} has no valid rootAnchor.`);
  }
  part.group.position.fromArray(anchor);
  part.group.traverse((object) => {
    if (object.isMesh) {
      object.castShadow = true;
      object.receiveShadow = true;
      object.frustumCulled = true;
    }
  });
  avatar.add(part.group);
  bySlot.set(part.id, part.group);
}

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

function socketWorldPosition(slotId, socketId) {
  const part = bySlot.get(slotId);
  const socket = part?.userData.sockets?.[socketId];
  if (!socket) throw new Error(`Missing ${slotId}.${socketId} socket.`);
  return new THREE.Vector3(...part.userData.rootAnchor).add(new THREE.Vector3(...socket.position));
}

function validateInterfaces() {
  for (const [parentSlot, parentId, childSlot, childId] of socketPairs) {
    const parent = bySlot.get(parentSlot).userData.sockets[parentId];
    const child = bySlot.get(childSlot).userData.sockets[childId];
    if (parent.role !== 'parent' || child.role !== 'child') {
      throw new Error(`Invalid socket roles: ${parentSlot}.${parentId} → ${childSlot}.${childId}`);
    }
    if (parent.profile !== child.profile) {
      throw new Error(`Socket profiles differ: ${parent.profile} vs ${child.profile}`);
    }
    if (socketWorldPosition(parentSlot, parentId).distanceTo(socketWorldPosition(childSlot, childId)) > 0.001) {
      throw new Error(`Socket positions exceed the 1 mm tolerance: ${parentSlot}.${parentId} → ${childSlot}.${childId}`);
    }
  }
}

validateInterfaces();

const partList = document.querySelector('#part-list');
for (const part of componentDefinitions) {
  const row = document.createElement('label');
  row.className = 'part-row';
  row.htmlFor = `show-${part.id}`;
  row.innerHTML = `
    <span class="part-name"><i style="--part-color:${part.color}"></i><span>${part.title}</span></span>
    <span class="toggle-control"><input id="show-${part.id}" type="checkbox" checked><span class="toggle-track"><span></span></span></span>
  `;
  const checkbox = row.querySelector('input');
  checkbox.setAttribute('aria-label', `Show ${part.title}`);
  checkbox.addEventListener('change', () => {
    part.group.visible = checkbox.checked;
    render();
  });
  partList.append(row);
}

const homeTarget = new THREE.Vector3(0, 0.51, 0);
document.querySelector('#reset-view').addEventListener('click', () => {
  camera.position.copy(homeCameraPosition);
  controls.target.copy(homeTarget);
  controls.update();
  render();
});

document.querySelector('#save-image').addEventListener('click', () => {
  render();
  renderer.domElement.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const download = document.createElement('a');
    download.href = url;
    download.download = 'hashvatar-pocket-pal.png';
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

function render() {
  renderer.render(scene, camera);
}

render();
loading.classList.add('is-hidden');

const uiSocketStatus = document.createElement('span');
uiSocketStatus.className = 'socket-status';
uiSocketStatus.innerHTML = '<span></span> 11 / 11 INTERFACES ALIGNED';
document.querySelector('.avatar-id').replaceWith(uiSocketStatus);
