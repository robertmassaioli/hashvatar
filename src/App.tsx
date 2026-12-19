import { lazy, Suspense, useCallback, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { selectMeshvatar } from 'meshvatar';
import { isMeshvatarWorldId } from 'meshvatar/worlds';
import type { MeshvatarWorldId } from 'meshvatar/worlds';
import { MESHVATAR_CATALOG, MESHVATAR_SELECTION_CATALOG, auditMeshvatarCatalog } from './models/model-metadata';
import { AvatarCanvas, DISPLAY_SLOTS } from './AvatarCanvas';
import type { AvatarCanvasHandle } from './AvatarCanvas';
import { cameraPresets, poses } from './poses/index';
import './styles.css';
import type { AvatarRecipe, DisplaySlot, DisplaySlotId, VisibilityMap } from './ui-types';
import { errorMessage } from './models/types';

const ComponentCatalog = lazy(() => import('./ComponentCatalog'));
const AvatarIconStudy = lazy(() => import('./AvatarIconStudy'));
const PoseStudy = lazy(() => import('./PoseStudy'));
const RandomAvatarGallery = lazy(() => import('./RandomAvatarGallery'));
const IntegrationGuide = lazy(() => import('./IntegrationGuide'));

const SAMPLE_HASH = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
const CATALOG_STATS = auditMeshvatarCatalog();
const MODEL_CHOICE_COUNT = Object.entries(CATALOG_STATS.counts)
  .filter(([slot]) => slot !== 'palette')
  .reduce((total, [, count]) => total + count, 0);
const RECIPE_COUNT = CATALOG_STATS.recipes;
const RECIPE_COUNT_SHORT = `${(RECIPE_COUNT / 1_000_000_000).toFixed(1)}B`;
const WORLD_LABELS: Record<MeshvatarWorldId, string> = {
  'daylight-studio': 'Daylight Studio',
  'service-bay': 'Service Bay',
  'orbital-dusk': 'Orbital Dusk',
  'salt-flats': 'Salt Flats',
  'tidal-observatory': 'Tidal Observatory',
};
const PALETTE_COLORS = ['#ed781f', '#319e96', '#ef771d', '#319e96', '#283639', '#ed781f', '#319e96', '#283639', '#319e96', '#319e96'];
type AppTab = 'avatar' | 'parts' | 'icons' | 'poses' | 'gallery' | 'guide';

function readInitialTab(): AppTab {
  return new URLSearchParams(window.location.search).get('page') === 'integration' ? 'guide' : 'avatar';
}

interface InitialSelection {
  hash: string;
  recipe: AvatarRecipe | null;
  error: string;
}

function readInitialSelection(): InitialSelection {
  const hash = new URLSearchParams(window.location.search).get('hash') ?? SAMPLE_HASH;
  try {
    const selection = selectMeshvatar(hash.trim(), MESHVATAR_SELECTION_CATALOG);
    return { hash: hash.toLowerCase(), recipe: { ...selection, hash: hash.toLowerCase() }, error: '' };
  } catch (error) {
    return { hash, recipe: null, error: errorMessage(error) };
  }
}

function readInitialWorld(): MeshvatarWorldId {
  const value = new URLSearchParams(window.location.search).get('world');
  return value && isMeshvatarWorldId(value) ? value : 'daylight-studio';
}

function getChoiceLabel(slot: DisplaySlot, recipe: AvatarRecipe | null): string {
  if (!recipe || slot.fixed) return slot.fixed ? 'Shared' : '—';
  const choiceId = recipe.components[slot.selectionKey];
  const option = MESHVATAR_CATALOG[slot.catalogSlot].find(({ id }) => id === choiceId);
  return option ? `${option.name} · ${option.id}` : '—';
}

export default function App() {
  const [initial] = useState(readInitialSelection);
  const [initialWorld] = useState(readInitialWorld);
  const [hashInput, setHashInput] = useState(initial.hash);
  const [recipe, setRecipe] = useState<AvatarRecipe | null>(initial.recipe);
  const [currentHash, setCurrentHash] = useState(initial.recipe?.hash ?? '');
  const [status, setStatus] = useState(initial.error || (initial.recipe ? 'Avatar selected locally from this SHA-256 digest.' : 'Enter a 64-character hexadecimal digest.'));
  const [statusIsError, setStatusIsError] = useState(Boolean(initial.error));
  const [paletteId, setPaletteId] = useState(initial.recipe?.palette ?? '');
  const [cameraView, setCameraView] = useState('three-quarter');
  const [worldId, setWorldId] = useState(initialWorld);
  const [loadingWorld, setLoadingWorld] = useState(false);
  const [interfacesAligned, setInterfacesAligned] = useState(0);
  const [loadingAvatar, setLoadingAvatar] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [hashCopied, setHashCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<AppTab>(readInitialTab);
  const [galleryOpened, setGalleryOpened] = useState(false);
  const [visibility, setVisibility] = useState<VisibilityMap>(() => Object.fromEntries(DISPLAY_SLOTS.map(({ id }) => [id, true])) as VisibilityMap);
  const canvasRef = useRef<AvatarCanvasHandle | null>(null);

  const handleInterfacesValid = useCallback((count: number) => setInterfacesAligned(count), []);
  const handleSceneError = useCallback((message: string) => {
    setStatus(message);
    setStatusIsError(true);
  }, []);

  function activateTab(tab: AppTab): void {
    setActiveTab(tab);
    if (tab === 'gallery') setGalleryOpened(true);
    const url = new URL(window.location.href);
    if (tab === 'guide') url.searchParams.set('page', 'integration');
    else url.searchParams.delete('page');
    window.history.replaceState({}, '', url);
  }

  function buildFromHash(hash: string): boolean {
    try {
      const normalizedHash = hash.trim().toLowerCase();
      const selection = selectMeshvatar(normalizedHash, MESHVATAR_SELECTION_CATALOG);
      const nextRecipe = { ...selection, hash: normalizedHash };
      setRecipe(nextRecipe);
      setCurrentHash(normalizedHash);
      setPaletteId(selection.palette);
      setHashInput(normalizedHash);
      setStatus('Avatar selected locally from this SHA-256 digest.');
      setStatusIsError(false);

      const url = new URL(window.location.href);
      url.searchParams.set('hash', normalizedHash);
      window.history.replaceState({}, '', url);
      return true;
    } catch (error) {
      setStatus(errorMessage(error));
      setStatusIsError(true);
      return false;
    }
  }

  function selectWorld(id: MeshvatarWorldId): void {
    setWorldId(id);
    const url = new URL(window.location.href);
    url.searchParams.set('world', id);
    window.history.replaceState({}, '', url);
  }

  function handleWorldFallback(): void {
    setWorldId('daylight-studio');
    const url = new URL(window.location.href);
    url.searchParams.set('world', 'daylight-studio');
    window.history.replaceState({}, '', url);
    setStatus('The selected worldbox could not load. Daylight Studio is being used instead.');
    setStatusIsError(true);
  }

  function handleHashInputChange(value: string): void {
    setHashInput(value);
    const normalizedHash = value.trim().toLowerCase();
    if (/^[0-9a-f]{64}$/.test(normalizedHash)) {
      buildFromHash(normalizedHash);
      return;
    }

    setStatusIsError(false);
    setStatus(value.length === 64
      ? 'Hash must contain only 64 hexadecimal characters.'
      : 'Avatar updates when you enter a valid 64-character hexadecimal hash.');
  }

  function handleGallerySelect(hash: string): void {
    if (!buildFromHash(hash)) return;
    activateTab('avatar');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleGuideSelect(hash: string): void {
    if (!buildFromHash(hash)) return;
    activateTab('avatar');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleCopyHash(): Promise<void> {
    if (!currentHash) return;
    try {
      await navigator.clipboard.writeText(currentHash);
      setHashCopied(true);
      setStatus('Hash copied to clipboard.');
      setStatusIsError(false);
      window.setTimeout(() => setHashCopied(false), 1500);
    } catch {
      setStatus('Could not access the clipboard. You can copy the hash from the field below.');
      setStatusIsError(true);
    }
  }

  async function handleRandomHash() {
    setGenerating(true);
    setStatus('Generating a random SHA-256 digest…');
    setStatusIsError(false);
    try {
      const entropy = window.crypto.getRandomValues(new Uint8Array(32));
      const digest = await window.crypto.subtle.digest('SHA-256', entropy);
      const hash = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
      buildFromHash(hash);
    } catch (error) {
      setStatus(`Could not generate a hash: ${errorMessage(error)}`);
      setStatusIsError(true);
    } finally {
      setGenerating(false);
    }
  }

  function toggleVisibility(slotId: DisplaySlotId, visible: boolean): void {
    setVisibility((current) => ({ ...current, [slotId]: visible }));
  }

  function saveImage(): void {
    canvasRef.current?.saveScreenshot(currentHash);
  }

  return (
    <div className="page">
      <header className="topbar">
        <a className="brand" href="./" aria-label="Meshvatar home">
          <span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>
          <span>MESHVATAR</span>
        </a>
        <span className="edition">COMPONENT STUDY <b>001</b></span>
      </header>

      <main>
        <section className="intro" aria-labelledby="page-title">
          <div>
            <p className="eyebrow"><span /> Meshvatar · build 01</p>
            <h1 id="page-title">A little robot,<br /><em>piece by piece.</em></h1>
            <p className="lede">Choose any of {MODEL_CHOICE_COUNT} component models and eight palettes. A SHA-256 digest picks a complete Meshvatar locally in your browser.</p>
          </div>
          <div className="intro-note">
            <span className="note-index">01 / 10</span>
            <span>{MODEL_CHOICE_COUNT} interchangeable model choices.<br />{RECIPE_COUNT_SHORT} component and color recipes.</span>
          </div>
        </section>

        <nav className="view-tabs" role="tablist" aria-label="Meshvatar views">
          <button id="avatar-tab" role="tab" aria-selected={activeTab === 'avatar'} aria-controls="avatar-panel" className={activeTab === 'avatar' ? 'is-active' : ''} onClick={() => activateTab('avatar')}>Avatar</button>
          <button id="parts-tab" role="tab" aria-selected={activeTab === 'parts'} aria-controls="parts-panel" className={activeTab === 'parts' ? 'is-active' : ''} onClick={() => activateTab('parts')}>Parts catalog <span>{MODEL_CHOICE_COUNT}</span></button>
          <button id="icons-tab" role="tab" aria-selected={activeTab === 'icons'} aria-controls="icons-panel" className={activeTab === 'icons' ? 'is-active' : ''} onClick={() => activateTab('icons')}>Avatar icons</button>
          <button id="poses-tab" role="tab" aria-selected={activeTab === 'poses'} aria-controls="poses-panel" className={activeTab === 'poses' ? 'is-active' : ''} onClick={() => activateTab('poses')}>Poses <span>{Object.keys(poses).length}</span></button>
          <button id="gallery-tab" role="tab" aria-selected={activeTab === 'gallery'} aria-controls="gallery-panel" className={activeTab === 'gallery' ? 'is-active' : ''} onClick={() => activateTab('gallery')}>Random avatars <span>100</span></button>
          <button id="integration-tab" role="tab" aria-selected={activeTab === 'guide'} aria-controls="integration-panel" className={activeTab === 'guide' ? 'is-active' : ''} onClick={() => activateTab('guide')}>Integration guide</button>
        </nav>

        {activeTab === 'avatar' && <section id="avatar-panel" role="tabpanel" aria-labelledby="avatar-tab" className="prototype" aria-label="Interactive Meshvatar avatar prototype">
          <div className="stage-wrap">
            <div className="stage-topline">
              <span className="stage-label"><span className="live-dot" /> LIVE MODEL</span>
              <span className="stage-size">1.0 M · THREE.JS</span>
            </div>
            <AvatarCanvas
              ref={canvasRef}
              recipe={recipe}
              paletteId={paletteId}
              cameraView={cameraView}
              worldId={worldId}
              visibility={visibility}
              onLoading={setLoadingAvatar}
              onWorldLoading={setLoadingWorld}
              onWorldFallback={handleWorldFallback}
              onInterfacesValid={handleInterfacesValid}
              onError={handleSceneError}
            />
            <div className="stage-footer">
              <span><span className="control-icon">↻</span> Drag to orbit</span>
              <span><span className="control-icon">⌕</span> Scroll or pinch to zoom</span>
              <span className="stage-footer-right">FRONT / 3⁄4 / REAR</span>
            </div>
          </div>

          <aside className="inspector" aria-label="Component visibility controls">
            <div className="inspector-heading">
              <div>
                <p className="eyebrow">BUILT FROM YOUR HASH</p>
                <h2>Meshvatar</h2>
              </div>
              <div className="avatar-hash-copy">
                <span className="avatar-id" id="avatar-id">{currentHash ? `${currentHash.slice(0, 12)}…` : '—'}</span>
                <button
                  className="copy-hash-button"
                  id="copy-hash"
                  type="button"
                  onClick={handleCopyHash}
                  disabled={!currentHash}
                  aria-label={hashCopied ? 'Hash copied to clipboard' : 'Copy full hash to clipboard'}
                  title={hashCopied ? 'Copied' : 'Copy full hash'}
                >
                  <span aria-hidden="true">{hashCopied ? '✓' : '▢'}</span>{hashCopied ? 'Copied' : 'Copy'}
                </button>
              </div>
            </div>
            <div className="avatar-facts">
              <div><strong>{MODEL_CHOICE_COUNT}</strong><span>model choices</span></div>
              <div><strong>8</strong><span>color palettes</span></div>
              <div><strong>{RECIPE_COUNT_SHORT}</strong><span>recipes</span></div>
            </div>
            <div className="hash-form" id="hash-form">
              <label htmlFor="hash-input">SHA-256 HASH</label>
              <div className="hash-entry">
                <input
                  id="hash-input"
                  name="hash"
                  type="text"
                  inputMode="text"
                  autoComplete="off"
                  autoCapitalize="off"
                  spellCheck="false"
                  maxLength={64}
                  aria-describedby="hash-status"
                  value={hashInput}
                  onChange={(event) => handleHashInputChange(event.target.value)}
                />
                <div className="hash-actions">
                  <button className="button button-secondary" id="random-hash" type="button" onClick={handleRandomHash} disabled={generating}>
                    {generating ? 'Generating…' : 'Random hash'}
                  </button>
                </div>
              </div>
              <p id="hash-status" className={`hash-status${statusIsError ? ' is-error' : ''}`} aria-live="polite">{loadingAvatar ? 'Loading selected model parts…' : status}</p>
            </div>
            <div className="camera-preset">
              <label htmlFor="camera-view">CAMERA VIEW</label>
              <select id="camera-view" aria-label="Camera view" value={cameraView} onChange={(event) => setCameraView(event.target.value)}>
                {Object.values(cameraPresets).map((preset) => (
                  <option key={preset.id} value={preset.id}>{preset.label}</option>
                ))}
              </select>
            </div>
            <div className="camera-preset world-preset">
              <label htmlFor="world-preset">WORLDBOX</label>
              <select id="world-preset" aria-label="Avatar worldbox background" value={worldId} onChange={(event) => {
                const nextId = event.target.value;
                if (isMeshvatarWorldId(nextId)) selectWorld(nextId);
              }}>
                {Object.entries(WORLD_LABELS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
              </select>
            </div>
            <p className="world-status" aria-live="polite">{loadingWorld ? 'Loading worldbox…' : `Worldbox: ${WORLD_LABELS[worldId]}`}</p>
            <div className="part-list-heading">
              <span>PARTS</span><span>SHOW / HIDE</span>
            </div>
            <div className="part-list" id="part-list">
              {DISPLAY_SLOTS.map((slot, index) => (
                <label className="part-row" htmlFor={`show-${slot.id}`} key={slot.id}>
                  <span className="part-name">
                    <i style={{ '--part-color': PALETTE_COLORS[index] } as CSSProperties} />
                    <span className="part-text"><span>{slot.title}</span><small className="part-choice">{getChoiceLabel(slot, recipe)}</small></span>
                  </span>
                  <span className="toggle-control">
                    <input
                      id={`show-${slot.id}`}
                      type="checkbox"
                      checked={visibility[slot.id]}
                      aria-label={`Show ${slot.title}`}
                      onChange={(event) => toggleVisibility(slot.id, event.target.checked)}
                    />
                    <span className="toggle-track"><span /></span>
                  </span>
                </label>
              ))}
            </div>
            <div className="inspector-actions">
              <button className="button button-primary" id="save-image" type="button" onClick={saveImage}>
                <span aria-hidden="true">↗</span> Save 2D image
              </button>
              <button className="button button-secondary" id="reset-view" type="button" onClick={() => setCameraView('three-quarter')}>
                <span aria-hidden="true">⟲</span> Reset camera
              </button>
            </div>
            <p className="palette-note">Palette: <strong id="palette-name">{paletteId || '—'}</strong> <span aria-hidden="true">·</span> <span id="socket-status">{interfacesAligned ? `${interfacesAligned} / ${interfacesAligned} interfaces aligned` : 'Checking interfaces…'}</span></p>
            <p className="inspector-note"><span className="note-star">✳</span> The separate library maps hashes to stable component IDs. Current pose records are descriptive; these meshes still use a fixed pose.</p>
          </aside>
        </section>}
        {activeTab === 'parts' && <section id="parts-panel" role="tabpanel" aria-labelledby="parts-tab"><Suspense fallback={<p className="random-gallery-status">Loading component previews…</p>}><ComponentCatalog /></Suspense></section>}
        {activeTab === 'icons' && <section id="icons-panel" role="tabpanel" aria-labelledby="icons-tab"><Suspense fallback={<p className="random-gallery-status">Loading avatar icon previews…</p>}><AvatarIconStudy recipe={recipe} paletteId={paletteId} worldId={worldId} onWorldChange={selectWorld} /></Suspense></section>}
        {activeTab === 'poses' && <section id="poses-panel" role="tabpanel" aria-labelledby="poses-tab"><Suspense fallback={<p className="random-gallery-status">Loading pose previews…</p>}><PoseStudy recipe={recipe} paletteId={paletteId} /></Suspense></section>}
        <section id="gallery-panel" role="tabpanel" aria-labelledby="gallery-tab" hidden={activeTab !== 'gallery'}>
          {galleryOpened && <Suspense fallback={<p className="random-gallery-status">Loading avatar gallery…</p>}><RandomAvatarGallery onSelect={handleGallerySelect} worldId={worldId} /></Suspense>}
        </section>
        {activeTab === 'guide' && <section id="integration-panel" role="tabpanel" aria-labelledby="integration-tab"><Suspense fallback={<p className="random-gallery-status">Loading integration guide…</p>}><IntegrationGuide hash={currentHash} onSelectHash={handleGuideSelect} /></Suspense></section>}

        <section className="build-notes" aria-label="Build notes">
          <div><span className="build-number">01</span><span>{MODEL_CHOICE_COUNT} COMPONENT OPTIONS</span></div>
          <div><span className="build-number">02</span><span>FIXED, NAMED SOCKETS</span></div>
          <div><span className="build-number">03</span><span>NO BACKEND REQUIRED</span></div>
          <a href="ai/proposals/003-pose-catalog.md">POSE PROPOSAL <span aria-hidden="true">↗</span></a>
        </section>
      </main>

      <footer><span>MESHVATAR / MESHVATAR</span><span>AN INTERACTIVE 3D COMPONENT PROTOTYPE</span></footer>
    </div>
  );
}
