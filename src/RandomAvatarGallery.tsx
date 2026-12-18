import { useEffect, useState } from 'react';
import * as THREE from 'three';
import { selectMeshvatar } from '../packages/meshvatar/index';
import { MESHVATAR_CATALOG, MESHVATAR_PALETTE_IDS, createPaletteMaterials } from './models/component-catalog';
import { DISPLAY_SLOTS } from './AvatarCanvas';
import type { MeshvatarSelection } from '../packages/meshvatar/index';
import type { MeshvatarWorldId } from 'meshvatar/worlds';
import type { MeshvatarMaterials } from './models/types';
import { errorMessage } from './models/types';

const AVATAR_COUNT = 100;
const THUMBNAIL_SIZE = 176;
const SELECTION_CATALOG = {
  slots: {
    legs: MESHVATAR_CATALOG.legs.map(({ id }) => id),
    torso: MESHVATAR_CATALOG.torso.map(({ id }) => id),
    arms: MESHVATAR_CATALOG.arms.map(({ id }) => id),
    headShell: MESHVATAR_CATALOG['head-shell'].map(({ id }) => id),
    antennae: MESHVATAR_CATALOG.antennae.map(({ id }) => id),
    hairstyle: MESHVATAR_CATALOG.hairstyle.map(({ id }) => id),
    robotEyes: MESHVATAR_CATALOG['robot-eyes'].map(({ id }) => id),
    nose: MESHVATAR_CATALOG.nose.map(({ id }) => id),
    mouth: MESHVATAR_CATALOG.mouth.map(({ id }) => id),
    ears: MESHVATAR_CATALOG.ears.map(({ id }) => id),
  },
  palettes: [...MESHVATAR_PALETTE_IDS],
};

function makeBaseMaterials(): MeshvatarMaterials {
  return {
    orange: new THREE.MeshStandardMaterial({ color: '#f36e18', metalness: 0.19, roughness: 0.25 }),
    teal: new THREE.MeshStandardMaterial({ color: '#2faaa1', metalness: 0.22, roughness: 0.24 }),
    cream: new THREE.MeshStandardMaterial({ color: '#f0dfbf', metalness: 0.08, roughness: 0.34 }),
    charcoal: new THREE.MeshStandardMaterial({ color: '#292c2c', metalness: 0.42, roughness: 0.29 }),
    brass: new THREE.MeshStandardMaterial({ color: '#c89b52', metalness: 0.72, roughness: 0.25 }),
    glass: new THREE.MeshStandardMaterial({ color: '#172b31', metalness: 0.38, roughness: 0.16 }),
    cyan: new THREE.MeshStandardMaterial({ color: '#6eece2', emissive: '#139f96', emissiveIntensity: 0.8, metalness: 0.14, roughness: 0.2 }),
    silver: new THREE.MeshStandardMaterial({ color: '#aebbb6', metalness: 0.77, roughness: 0.28 }),
  };
}

async function makeRandomHashes(): Promise<string[]> {
  const entropy = window.crypto.getRandomValues(new Uint8Array(AVATAR_COUNT * 32));
  const digests = await Promise.all(Array.from({ length: AVATAR_COUNT }, (_, index) => (
    window.crypto.subtle.digest('SHA-256', entropy.slice(index * 32, (index + 1) * 32))
  )));
  return digests.map((digest) => Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join(''));
}

function makeAvatar(recipe: MeshvatarSelection, materials: MeshvatarMaterials): THREE.Group {
  const avatar = new THREE.Group();
  for (const slot of DISPLAY_SLOTS) {
    const componentId = recipe.components[slot.selectionKey];
    const component = MESHVATAR_CATALOG[slot.catalogSlot].find(({ id }) => id === componentId);
    if (!component) throw new Error(`Missing component ${slot.catalogSlot}/${componentId}.`);
    const part = component.create(materials);
    part.position.fromArray(part.userData.rootAnchor ?? [0, 0, 0]);
    avatar.add(part);
  }
  return avatar;
}

function disposeAvatar(avatar: THREE.Group): void {
  avatar.traverse((object) => {
    if (object instanceof THREE.Mesh) object.geometry.dispose();
  });
}

function nextFrame(): Promise<void> {
  return new Promise((resolve) => requestAnimationFrame(() => resolve()));
}

interface AvatarPreview {
  hash: string;
  preview: string;
}

async function renderAvatars(hashes: readonly string[], onProgress: (count: number) => void, isCancelled: () => boolean): Promise<AvatarPreview[]> {
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(1);
  renderer.setSize(THUMBNAIL_SIZE, THUMBNAIL_SIZE, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.13;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(window.matchMedia('(prefers-color-scheme: dark)').matches ? '#202b28' : '#e8eee8');
  scene.add(new THREE.HemisphereLight('#fff8ed', '#657b7a', 2.0));
  const key = new THREE.DirectionalLight('#fff1d7', 3.2);
  key.position.set(-2.4, 3.4, 3.0);
  scene.add(key);
  const fill = new THREE.DirectionalLight('#b9e6e1', 1.5);
  fill.position.set(2.6, 1.9, 1.1);
  scene.add(fill);
  const rim = new THREE.DirectionalLight('#ffad67', 2.1);
  rim.position.set(0.5, 2.9, -2.5);
  scene.add(rim);

  const camera = new THREE.PerspectiveCamera(34, 1, 0.01, 20);
  const baseMaterials = makeBaseMaterials();
  const avatars: AvatarPreview[] = [];
  const viewDirection = new THREE.Vector3(0.30, 0.13, 1).normalize();

  try {
    for (const [index, hash] of hashes.entries()) {
      if (isCancelled()) break;
      const selection = selectMeshvatar(hash, SELECTION_CATALOG);
      const materials = createPaletteMaterials(baseMaterials, selection.palette);
      const avatar = makeAvatar(selection, materials);
      scene.add(avatar);

      const bounds = new THREE.Box3().setFromObject(avatar);
      const size = bounds.getSize(new THREE.Vector3());
      const center = bounds.getCenter(new THREE.Vector3());
      const extent = Math.max(size.x, size.y, size.z, 0.1);
      const distance = extent / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) * 1.38;
      camera.position.copy(center).addScaledVector(viewDirection, distance);
      camera.near = Math.max(0.005, distance / 100);
      camera.far = distance * 20 + 1;
      camera.lookAt(center);
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
      avatars.push({ hash, preview: renderer.domElement.toDataURL('image/png') });

      scene.remove(avatar);
      disposeAvatar(avatar);
      Object.values(materials).forEach((material) => material.dispose());
      onProgress(index + 1);
      if ((index + 1) % 3 === 0) await nextFrame();
    }
    return avatars;
  } finally {
    Object.values(baseMaterials).forEach((material) => material.dispose());
    renderer.dispose();
  }
}

interface RandomAvatarGalleryProps {
  onSelect: (hash: string) => void;
  worldId: MeshvatarWorldId;
}

export default function RandomAvatarGallery({ onSelect, worldId }: RandomAvatarGalleryProps) {
  const [avatars, setAvatars] = useState<AvatarPreview[]>([]);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [isGenerating, setIsGenerating] = useState(true);
  const [generation, setGeneration] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setAvatars([]);
    setProgress(0);
    setError('');
    setIsGenerating(true);
    async function generate() {
      try {
        const hashes = await makeRandomHashes();
        const previews = await renderAvatars(hashes, setProgress, () => cancelled);
        if (!cancelled) setAvatars(previews);
      } catch (renderError) {
        if (!cancelled) setError(`Could not generate the avatar gallery: ${errorMessage(renderError)}`);
      } finally {
        if (!cancelled) setIsGenerating(false);
      }
    }
    generate();
    return () => { cancelled = true; };
  }, [generation]);

  function regenerate() {
    setAvatars([]);
    setProgress(0);
    setError('');
    setIsGenerating(true);
    setGeneration((value) => value + 1);
  }

  return (
    <div className="random-gallery-panel">
      <header className="random-gallery-heading">
        <div>
          <p className="eyebrow"><span /> RANDOM AVATAR EXPLORER</p>
          <h2>One hundred little robots.</h2>
          <p>Each avatar has its own SHA-256 hash. Select a card to open that exact design in the builder.</p>
        </div>
        <div className="random-gallery-actions">
          <span className="random-gallery-count">{avatars.length || (error ? '—' : `${progress} / 100`)} AVATARS</span>
          <button className="random-gallery-regenerate" type="button" onClick={regenerate} disabled={isGenerating}>
            {isGenerating ? 'Generating…' : 'Regenerate 100 avatars'}
          </button>
        </div>
      </header>

      {error ? <p className="random-gallery-status is-error">{error}</p> : avatars.length < AVATAR_COUNT && <p className="random-gallery-status">Building lightweight 3D previews in your browser… {progress} / {AVATAR_COUNT}</p>}

      <div className="random-avatar-grid" aria-label="One hundred randomly generated robot avatars">
        {avatars.map(({ hash, preview }, index) => (
          <a
            className="random-avatar-card"
            href={`?hash=${hash}&world=${worldId}`}
            key={hash}
            title={`Open avatar ${hash}`}
            aria-label={`Open avatar ${index + 1}, hash ${hash}`}
            onClick={(event) => {
              if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
              event.preventDefault();
              onSelect(hash);
            }}
          >
            <img src={preview} alt="" loading="lazy" />
            <span><b>{String(index + 1).padStart(3, '0')}</b><code>#{hash.slice(0, 8)}</code></span>
          </a>
        ))}
      </div>
    </div>
  );
}
