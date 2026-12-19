import { useState } from 'react';
import AvatarIconCanvas from './AvatarIconCanvas';
import { cameraPresets } from './poses/index';
import type { MeshvatarSelection } from '../packages/meshvatar/index';
import type { AnimationMode } from './ui-types';
import type { MeshvatarWorldId } from 'meshvatar/worlds';

const WORLDBOX_OPTIONS: ReadonlyArray<{ id: MeshvatarWorldId; label: string }> = [
  { id: 'daylight-studio', label: 'Daylight Studio' },
  { id: 'service-bay', label: 'Service Bay' },
  { id: 'orbital-dusk', label: 'Orbital Dusk' },
  { id: 'salt-flats', label: 'Salt Flats' },
  { id: 'tidal-observatory', label: 'Tidal Observatory' },
];

const ICON_SIZES = [32, 48, 64, 96];
const SHAPES = [
  { id: 'circle', label: 'Circle' },
  { id: 'squircle', label: 'Rounded square' },
] as const;
const CAMERA_VIEWS = Object.values(cameraPresets).filter((preset) => preset.id !== 'close-up');
const ICON_INTEGRATION_CODE = `import * as THREE from 'three';
import { selectMeshvatar } from 'meshvatar';
import { createMeshvatarAvatar } from 'meshvatar/models';
import { loadMeshvatarWorld, type MeshvatarWorldId } from 'meshvatar/worlds';

export async function renderProfileAvatar(canvas: HTMLCanvasElement, hash: string, worldId: MeshvatarWorldId = 'daylight-studio') {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(96, 96, false);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.01, 10);
  camera.position.set(0, 0.52, 1.9);
  camera.lookAt(0, 0.5, 0);

  const [avatar, world] = await Promise.all([
    createMeshvatarAvatar(selectMeshvatar(hash)),
    loadMeshvatarWorld(worldId, { colorScheme: 'system' }),
  ]);

  try {
    scene.background = world.background;
    scene.add(world.group, avatar.group);
    renderer.render(scene, camera);
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('Could not export avatar image.')), 'image/webp', 0.9);
    });
  } finally {
    scene.remove(world.group, avatar.group);
    world.dispose();
    avatar.dispose();
    renderer.dispose();
  }
}

// Cache this WebP in an <img>; revoke its URL when the hash changes.
const image = await renderProfileAvatar(canvas, hash, 'orbital-dusk');
const imageUrl = URL.createObjectURL(image);`;

interface AvatarIconStudyProps {
  recipe: MeshvatarSelection | null;
  paletteId: string;
  worldId: MeshvatarWorldId;
  onWorldChange: (worldId: MeshvatarWorldId) => void;
}

export default function AvatarIconStudy({ recipe, paletteId, worldId, onWorldChange }: AvatarIconStudyProps) {
  const [size, setSize] = useState(96);
  const [animationMode, setAnimationMode] = useState<AnimationMode>('face-zoom');
  const [animationStart, setAnimationStart] = useState(() => performance.now());
  const [copiedExample, setCopiedExample] = useState(false);

  function changeAnimationMode(mode: AnimationMode): void {
    setAnimationMode(mode);
    setAnimationStart(performance.now());
  }

  async function copyExample(): Promise<void> {
    try {
      await navigator.clipboard.writeText(ICON_INTEGRATION_CODE);
      setCopiedExample(true);
      window.setTimeout(() => setCopiedExample(false), 1600);
    } catch {
      setCopiedExample(false);
    }
  }

  return (
    <div className="icon-study">
      <header className="icon-study-heading">
        <div>
          <p className="eyebrow"><span /> PROFILE IMAGE STUDY</p>
          <h2>Compare every profile view.</h2>
          <p>The current hash appears in a shape-by-camera grid. Compare circular and rounded-square crops across four views of the same robot, against any Meshvatar worldbox.</p>
        </div>
        <div className="icon-study-controls">
          <span>1 hash · 8 previews</span>
          <label htmlFor="icon-worldbox">WORLDBOX</label>
          <select id="icon-worldbox" aria-label="Avatar icon background" value={worldId} onChange={(event) => {
            const option = WORLDBOX_OPTIONS.find(({ id }) => id === event.target.value);
            if (option) onWorldChange(option.id);
          }}>
            {WORLDBOX_OPTIONS.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
          </select>
          <label htmlFor="icon-animation-mode">ANIMATION</label>
          <select id="icon-animation-mode" aria-label="Avatar icon animation type" value={animationMode} onChange={(event) => changeAnimationMode(event.target.value as AnimationMode)}>
            <option value="still">Still</option>
            <option value="face-zoom">Face zoom · 5s</option>
            <option value="orbit">Orbit · full body + face · 16s</option>
            <option value="front-quarter">Front ↔ three-quarter · 6s</option>
          </select>
        </div>
      </header>

      <section className="icon-size-study" aria-label="Avatar icon shape and camera comparison">
        <div className="icon-size-heading">
          <h3>Shape × camera view</h3>
          <span>Rows compare frame shape · columns compare camera angle</span>
        </div>
        <div className="icon-size-options" role="group" aria-label="Choose avatar icon size">
          {ICON_SIZES.map((iconSize) => (
            <button
              type="button"
              key={iconSize}
              className={size === iconSize ? 'is-active' : ''}
              aria-pressed={size === iconSize}
              onClick={() => setSize(iconSize)}
            >
              {iconSize}px
            </button>
          ))}
        </div>
        <div className="avatar-comparison-scroll">
          <table className="avatar-comparison-table">
            <thead>
              <tr>
                <th scope="col">FRAME SHAPE</th>
                {CAMERA_VIEWS.map((view) => <th scope="col" key={view.id}>{view.label}</th>)}
              </tr>
            </thead>
            <tbody>
              {SHAPES.map((shape) => (
                <tr key={shape.id}>
                  <th scope="row">{shape.label}</th>
                  {CAMERA_VIEWS.map((view) => (
                    <td key={view.id}>
                      <AvatarIconCanvas
                        recipe={recipe}
                        paletteId={paletteId}
                        shape={shape.id}
                        size={size}
                        cameraView={view.id}
                        animationMode={animationMode}
                        animationStart={animationStart}
                        worldId={worldId}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <p className="icon-study-footnote">Every cell uses the same hash, components, palette, selected worldbox, and preview size. Changing the worldbox also updates the main avatar and shareable URL.</p>

      <section className="icon-integration" aria-labelledby="icon-integration-title">
        <header className="icon-integration-heading">
          <div>
            <p className="eyebrow">PROFILE AVATAR IN YOUR WEB APP</p>
            <h3 id="icon-integration-title">Render once, serve as an image.</h3>
            <p>For a standard profile picture, render the selected avatar and worldbox to a small WebP, then show it with an <code>&lt;img&gt;</code>. This keeps a WebGL renderer off the page after the image is made. Use a live canvas when you want the icon to animate.</p>
          </div>
          <button className="integration-copy" type="button" onClick={() => void copyExample()}>
            {copiedExample ? 'Copied example' : 'Copy example'}
          </button>
        </header>
        <p className="integration-note">Install with <code>npm install meshvatar three</code>. Pass a 64-character SHA-256 hex digest; the worldbox is an independent display choice.</p>
        <pre className="integration-code"><code>{ICON_INTEGRATION_CODE}</code></pre>
        <div className="icon-integration-usage">
          <code>&lt;img class="profile-avatar" src={'{imageUrl}'} alt="Profile avatar" /&gt;</code>
          <code>.profile-avatar {'{'} width: 64px; aspect-ratio: 1; border-radius: 50%; {'}'}</code>
          <span>Use <code>border-radius: 24%</code> for a rounded-square crop. Revoke the previous object URL when replacing the image.</span>
        </div>
      </section>
    </div>
  );
}
