import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { MESHVATAR_CATALOG, createPaletteMaterials } from './models/component-catalog';
import type { CatalogSlotId } from './models/component-catalog';
import type { ComponentGroup, MeshvatarMaterials } from './models/types';
import { errorMessage } from './models/types';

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
] as const satisfies readonly (readonly [CatalogSlotId, string])[];
const TOTAL_COMPONENTS = Object.values(MESHVATAR_CATALOG).reduce((sum, items) => sum + items.length, 0);

function makeMaterials(): MeshvatarMaterials {
  const base = {
    orange: new THREE.MeshStandardMaterial({ color: '#f36e18', metalness: 0.19, roughness: 0.25 }),
    teal: new THREE.MeshStandardMaterial({ color: '#2faaa1', metalness: 0.22, roughness: 0.24 }),
    cream: new THREE.MeshStandardMaterial({ color: '#f0dfbf', metalness: 0.08, roughness: 0.34 }),
    charcoal: new THREE.MeshStandardMaterial({ color: '#292c2c', metalness: 0.42, roughness: 0.29 }),
    brass: new THREE.MeshStandardMaterial({ color: '#c89b52', metalness: 0.72, roughness: 0.25 }),
    glass: new THREE.MeshStandardMaterial({ color: '#172b31', metalness: 0.38, roughness: 0.16 }),
    cyan: new THREE.MeshStandardMaterial({ color: '#6eece2', emissive: '#139f96', emissiveIntensity: 0.8, metalness: 0.14, roughness: 0.2 }),
    silver: new THREE.MeshStandardMaterial({ color: '#aebbb6', metalness: 0.77, roughness: 0.28 }),
  };
  const materials = createPaletteMaterials(base, 'palette-01');
  Object.values(base).forEach((material) => material.dispose());
  return materials;
}

function disposeGeometry(object: THREE.Object3D): void {
  object.traverse((child) => {
    if (child instanceof THREE.Mesh) child.geometry.dispose();
  });
}

function renderCatalogImages(onProgress: (current: number, total: number) => void, shouldStop: () => boolean): Promise<Map<string, string> | null> {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(1);
  renderer.setSize(280, 220, false);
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

  const camera = new THREE.PerspectiveCamera(34, 280 / 220, 0.01, 20);
  const materials = makeMaterials();
  const total = Object.values(MESHVATAR_CATALOG).reduce((sum, items) => sum + items.length, 0);
  const images = new Map<string, string>();
  let rendered = 0;

  const nextFrame = (): Promise<void> => new Promise((resolve) => requestAnimationFrame(() => resolve()));
  const draw = async () => {
    for (const [slotId] of GROUPS) {
      const items = MESHVATAR_CATALOG[slotId];
      for (const item of items) {
        if (shouldStop()) return null;
        const model: ComponentGroup = item.create(materials);
        model.position.fromArray(model.userData.rootAnchor ?? [0, 0, 0]);
        scene.add(model);

        const bounds = new THREE.Box3().setFromObject(model);
        const size = bounds.getSize(new THREE.Vector3());
        const center = bounds.getCenter(new THREE.Vector3());
        const largest = Math.max(size.x, size.y, size.z, 0.08);
        const distance = largest / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) * 1.28;
        const viewDirection = new THREE.Vector3(0.34, 0.16, 1).normalize();
        camera.position.copy(center).addScaledVector(viewDirection, distance);
        camera.near = Math.max(0.005, distance / 100);
        camera.far = distance * 20 + 1;
        camera.lookAt(center);
        camera.updateProjectionMatrix();
        renderer.render(scene, camera);
        images.set(item.id, renderer.domElement.toDataURL('image/png'));

        scene.remove(model);
        disposeGeometry(model);
        rendered += 1;
        onProgress(rendered, total);
        if (rendered % 4 === 0) await nextFrame();
      }
    }
    Object.values(materials).forEach((material) => material.dispose());
    renderer.dispose();
    return images;
  };
  return draw();
}

export default function ComponentCatalog() {
  const [images, setImages] = useState<Map<string, string> | null>(null);
  const [progress, setProgress] = useState({ current: 0, total: TOTAL_COMPONENTS });
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const normalizedSearch = search.trim().toLowerCase();

  useEffect(() => {
    let cancelled = false;
    renderCatalogImages(
      (current, total) => setProgress({ current, total }),
      () => cancelled,
    ).then((rendered) => {
      if (!cancelled && rendered) setImages(rendered);
    }).catch((renderError) => {
      if (!cancelled) setError(`Could not draw the component catalog: ${errorMessage(renderError)}`);
    });
    return () => { cancelled = true; };
  }, []);

  const visibleGroups = useMemo(() => GROUPS.map(([slotId, title]) => ({
    slotId,
    title,
    items: MESHVATAR_CATALOG[slotId].filter((item) => (
      !normalizedSearch || `${item.id} ${item.name} ${slotId}`.toLowerCase().includes(normalizedSearch)
    )),
  })).filter((group) => group.items.length > 0), [normalizedSearch]);

  return (
    <div className="catalog-panel">
      <div className="catalog-heading">
        <div>
          <p className="eyebrow"><span /> COMPONENT REFERENCE</p>
          <h2>Every part, on its own.</h2>
          <p className="catalog-description">Browse all {TOTAL_COMPONENTS} interchangeable Meshvatar models. Each card shows one component with its reference ID.</p>
        </div>
        <label className="catalog-search">
          <span>FIND A PART</span>
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="ID or name" aria-label="Find a component by name or reference ID" />
        </label>
      </div>

      <nav className="catalog-index" aria-label="Component groups">
        {GROUPS.map(([slotId, title]) => <a key={slotId} href={`#catalog-${slotId}`}>{title}<span>{MESHVATAR_CATALOG[slotId].length}</span></a>)}
      </nav>

      {error ? <p className="catalog-status is-error">{error}</p> : !images && <p className="catalog-status">Drawing components in the browser… {progress.current} / {progress.total}</p>}

      {visibleGroups.map(({ slotId, title, items }) => (
        <section className="catalog-group" id={`catalog-${slotId}`} key={slotId}>
          <div className="catalog-group-heading"><h3>{title}</h3><span>{items.length} models</span></div>
          <div className="component-grid">
            {items.map((item) => (
              <article className="component-card" key={item.id}>
                <div className="component-image">
                  {images?.get(item.id) ? <img src={images.get(item.id)} alt={`${item.name}, ${item.id}`} loading="lazy" /> : <span className="component-placeholder">{images ? 'No preview' : 'Drawing…'}</span>}
                </div>
                <div className="component-caption"><strong>{item.name}</strong><code>{item.id}</code></div>
              </article>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
