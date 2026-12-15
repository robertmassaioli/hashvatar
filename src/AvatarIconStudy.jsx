import { useEffect, useState } from 'react';
import * as THREE from 'three';
import { POCKET_PAL_CATALOG, createPaletteMaterials } from './models/component-catalog.js';
import { DISPLAY_SLOTS } from './AvatarCanvas.jsx';

const GROUPS = [
  ['legs', 'Leg sets'],
  ['torso', 'Torsos'],
  ['arms', 'Arm sets'],
  ['head-shell', 'Head shells'],
  ['antennae', 'Antennae'],
  ['hairstyle', 'Crown designs'],
  ['robot-eyes', 'Eyes and visors'],
  ['nose', 'Noses'],
  ['mouth', 'Mouths'],
  ['ears', 'Ear sets'],
];

const TOTAL_ICONS = Object.values(POCKET_PAL_CATALOG).reduce((sum, items) => sum + items.length, 0);

function createBaseMaterials() {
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

function disposeGeometry(group) {
  group.traverse((object) => {
    if (object.isMesh) object.geometry.dispose();
  });
}

function createAvatar(recipe, materials) {
  const avatar = new THREE.Group();
  for (const slot of DISPLAY_SLOTS) {
    const componentId = recipe.components[slot.selectionKey];
    const option = POCKET_PAL_CATALOG[slot.catalogSlot].find((item) => item.id === componentId);
    if (!option) throw new Error(`Missing component ${slot.catalogSlot}/${componentId}.`);
    const part = option.create(materials);
    part.position.fromArray(part.userData.rootAnchor ?? [0, 0, 0]);
    avatar.add(part);
  }
  return avatar;
}

function renderIcon(renderer, scene, camera, avatar) {
  scene.add(avatar);
  const bounds = new THREE.Box3().setFromObject(avatar);
  const size = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());
  const extent = Math.max(size.x, size.y, size.z, 0.1);
  const distance = extent / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) * 1.42;
  const direction = new THREE.Vector3(0.26, 0.11, 1).normalize();
  camera.position.copy(center).addScaledVector(direction, distance);
  camera.lookAt(center);
  camera.near = Math.max(0.005, distance / 100);
  camera.far = distance * 20 + 1;
  camera.updateProjectionMatrix();
  renderer.render(scene, camera);
  const dataUrl = renderer.domElement.toDataURL('image/png');
  scene.remove(avatar);
  disposeGeometry(avatar);
  return dataUrl;
}

async function renderIconSet(recipe, paletteId, onProgress, isCancelled) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(1);
  renderer.setSize(180, 180, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.13;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight('#fff8ed', '#657b7a', 2.1));
  const key = new THREE.DirectionalLight('#fff1d7', 3.1);
  key.position.set(-2.4, 3.4, 3.0);
  scene.add(key);
  const fill = new THREE.DirectionalLight('#b9e6e1', 1.3);
  fill.position.set(2.6, 1.9, 1.1);
  scene.add(fill);
  const rim = new THREE.DirectionalLight('#ffad67', 1.7);
  rim.position.set(0.5, 2.9, -2.5);
  scene.add(rim);

  const camera = new THREE.PerspectiveCamera(35, 1, 0.01, 30);
  const baseMaterials = createBaseMaterials();
  const materials = createPaletteMaterials(baseMaterials, paletteId);
  Object.values(baseMaterials).forEach((material) => material.dispose());
  const images = new Map();
  let rendered = 0;

  try {
    images.set('current-avatar', renderIcon(renderer, scene, camera, createAvatar(recipe, materials)));
    rendered += 1;
    onProgress(rendered, TOTAL_ICONS + 1);

    for (const [slotId, items] of Object.entries(POCKET_PAL_CATALOG)) {
      const slot = DISPLAY_SLOTS.find((candidate) => candidate.catalogSlot === slotId);
      for (const item of items) {
        if (isCancelled()) return null;
        const variant = { ...recipe, components: { ...recipe.components, [slot.selectionKey]: item.id } };
        images.set(item.id, renderIcon(renderer, scene, camera, createAvatar(variant, materials)));
        rendered += 1;
        onProgress(rendered, TOTAL_ICONS + 1);
        if (rendered % 3 === 0) await new Promise((resolve) => requestAnimationFrame(resolve));
      }
    }
    return images;
  } finally {
    Object.values(materials).forEach((material) => material.dispose());
    renderer.dispose();
  }
}

export default function AvatarIconStudy({ recipe, paletteId }) {
  const [images, setImages] = useState(null);
  const [progress, setProgress] = useState({ current: 0, total: TOTAL_ICONS + 1 });
  const [error, setError] = useState('');
  const [animated, setAnimated] = useState(true);

  useEffect(() => {
    if (!recipe || !paletteId) return undefined;
    let cancelled = false;
    setImages(null);
    setError('');
    setProgress({ current: 0, total: TOTAL_ICONS + 1 });
    renderIconSet(recipe, paletteId, (current, total) => setProgress({ current, total }), () => cancelled)
      .then((result) => { if (!cancelled && result) setImages(result); })
      .catch((renderError) => { if (!cancelled) setError(`Could not render avatar icons: ${renderError.message}`); });
    return () => { cancelled = true; };
  }, [recipe, paletteId]);

  return (
    <div className="icon-study">
      <header className="icon-study-heading">
        <div>
          <p className="eyebrow"><span /> PROFILE IMAGE STUDY</p>
          <h2>Pocket Pals, sized for a profile.</h2>
          <p>Each full-body preview is framed as a circle and a rounded square. The animated version zooms to the face, then returns to the full avatar on a five-second loop.</p>
        </div>
        <div className="icon-study-controls" role="group" aria-label="Icon animation">
          <span>{TOTAL_ICONS} component variations</span>
          <button type="button" className={!animated ? 'is-active' : ''} aria-pressed={!animated} onClick={() => setAnimated(false)}>Still</button>
          <button type="button" className={animated ? 'is-active' : ''} aria-pressed={animated} onClick={() => setAnimated(true)}>5s face zoom</button>
        </div>
      </header>

      <section className="icon-size-study" aria-label="Avatar icon size examples">
        <div className="icon-size-heading"><h3>Size and shape</h3><span>{animated ? 'Face zoom every five seconds' : 'Still preview'} · transparent image</span></div>
        {['circle', 'squircle'].map((shape) => (
          <div className="icon-size-row" key={shape}>
            <span className="icon-shape-label">{shape === 'circle' ? 'CIRCLE' : 'ROUNDED SQUARE'}</span>
            {[32, 48, 64, 96].map((size) => (
              <figure key={size}>
                <div className={`profile-icon profile-icon-${shape}`} style={{ '--icon-size': `${size}px` }}>
                  {images?.get('current-avatar') && <img className={animated ? 'is-animated' : ''} src={images.get('current-avatar')} alt="Current Pocket Pal avatar" />}
                </div>
                <figcaption>{size}px</figcaption>
              </figure>
            ))}
          </div>
        ))}
      </section>

      {error ? <p className="icon-status is-error">{error}</p> : !images && <p className="icon-status">Rendering avatar previews locally… {progress.current} / {progress.total}</p>}

      {GROUPS.map(([slotId, title]) => (
        <section className="icon-variant-group" key={slotId}>
          <div className="icon-variant-heading"><h3>{title}</h3><span>{POCKET_PAL_CATALOG[slotId].length} variants</span></div>
          <div className="icon-variant-grid">
            {POCKET_PAL_CATALOG[slotId].map((item) => (
              <article className="icon-variant-card" key={item.id}>
                <div className="icon-variant-previews">
                  {['circle', 'squircle'].map((shape) => (
                    <div className={`profile-icon profile-icon-${shape} profile-icon-preview`} key={shape}>
                      {images?.get(item.id) ? <img className={animated ? 'is-animated' : ''} src={images.get(item.id)} alt={`${item.name} avatar, ${shape}`} loading="lazy" /> : <span />}
                    </div>
                  ))}
                </div>
                <div className="icon-variant-caption"><strong>{item.name}</strong><code>{item.id}</code></div>
              </article>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
