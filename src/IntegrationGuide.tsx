import { useMemo, useState } from 'react';
import { selectMeshvatar } from 'meshvatar';
import { MESHVATAR_MODEL_CATALOG, MESHVATAR_PALETTE_IDS } from 'meshvatar/models';
import type { MeshvatarCatalog } from 'meshvatar';
import AvatarIconCanvas from './AvatarIconCanvas';
import { MESHVATAR_SELECTION_CATALOG } from './models/model-metadata';

const FALLBACK_HASH = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
const SAMPLE_HASHES = [
  { label: 'Copper scout', hash: 'ac798d0faa3c383e0515e0130c94e010c592b552ab40f638041f1553fb66d2c5' },
  { label: 'Curious signal', hash: 'b443c20a673bd9317c3b6bf94405fb21423f216249deeb378606d60556a347be' },
];

const SETUP_CODE = `import * as THREE from 'three';
import { selectMeshvatar, type MeshvatarCatalog } from 'meshvatar';
import {
  createMeshvatarAvatar,
  MESHVATAR_MODEL_CATALOG,
  MESHVATAR_PALETTE_IDS,
} from 'meshvatar/models';

const catalog = {
  slots: {
    legs: MESHVATAR_MODEL_CATALOG.legs,
    torso: MESHVATAR_MODEL_CATALOG.torso,
    arms: MESHVATAR_MODEL_CATALOG.arms,
    headShell: MESHVATAR_MODEL_CATALOG['head-shell'],
    antennae: MESHVATAR_MODEL_CATALOG.antennae,
    hairstyle: MESHVATAR_MODEL_CATALOG.hairstyle,
    robotEyes: MESHVATAR_MODEL_CATALOG['robot-eyes'],
    nose: MESHVATAR_MODEL_CATALOG.nose,
    mouth: MESHVATAR_MODEL_CATALOG.mouth,
    ears: MESHVATAR_MODEL_CATALOG.ears,
  },
  palettes: MESHVATAR_PALETTE_IDS,
} satisfies MeshvatarCatalog;

async function mountMeshvatar(scene: THREE.Scene, hash: string) {
  const selection = selectMeshvatar(hash, catalog);
  const avatar = await createMeshvatarAvatar(selection);
  scene.add(avatar.group);
  return () => {
    scene.remove(avatar.group);
    avatar.dispose();
  };
}`;

interface IntegrationGuideProps {
  hash: string;
  onSelectHash: (hash: string) => void;
}

export default function IntegrationGuide({ hash, onSelectHash }: IntegrationGuideProps) {
  const [copied, setCopied] = useState('');
  const examples = useMemo(() => {
    const samples = [{ label: 'Your current avatar', hash: hash || FALLBACK_HASH }, ...SAMPLE_HASHES];
    const uniqueSamples = samples.filter((sample, index) => samples.findIndex(({ hash: otherHash }) => otherHash === sample.hash) === index);
    return uniqueSamples.map((sample) => ({
      ...sample,
      recipe: selectMeshvatar(sample.hash, MESHVATAR_SELECTION_CATALOG),
    }));
  }, [hash]);

  async function copyText(key: string, value: string): Promise<void> {
    try {
      try {
        await navigator.clipboard.writeText(value);
      } catch {
        const textarea = document.createElement('textarea');
        textarea.value = value;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.append(textarea);
        textarea.select();
        const copiedToClipboard = document.execCommand('copy');
        textarea.remove();
        if (!copiedToClipboard) throw new Error('Clipboard unavailable');
      }
      setCopied(key);
      window.setTimeout(() => setCopied(''), 1600);
    } catch {
      setCopied('error');
      window.setTimeout(() => setCopied(''), 2200);
    }
  }

  return (
    <div className="integration-guide">
      <header className="integration-heading">
        <div>
          <p className="eyebrow"><span /> DEVELOPER QUICK START</p>
          <h2>Put a Meshvatar in your scene.</h2>
          <p>Give the library a SHA-256 hash, load the selected parts, and add the assembled robot to your Three.js scene. The hash stays the avatar’s shareable identity.</p>
        </div>
        <span className="integration-badge">TYPESCRIPT · THREE.JS</span>
      </header>

      <div className="integration-steps" aria-label="Integration steps">
        <article><span>01</span><div><b>Install</b><code>npm install meshvatar three</code></div></article>
        <article><span>02</span><div><b>Paste the setup</b><p>Build the catalog once and keep the returned cleanup function.</p></div></article>
        <article><span>03</span><div><b>Pass a hash</b><p>Each hash resolves to the same component IDs and palette.</p></div></article>
      </div>

      <section className="integration-code-section" aria-labelledby="integration-setup-title">
        <div className="integration-section-heading">
          <div><p className="eyebrow">ONE-TIME SETUP</p><h3 id="integration-setup-title">Add the library to your scene</h3></div>
          <button className="integration-copy" type="button" onClick={() => void copyText('setup', SETUP_CODE)}>
            {copied === 'setup' ? 'Copied setup' : copied === 'error' ? 'Clipboard unavailable' : 'Copy setup'}
          </button>
        </div>
        <pre className="integration-code"><code>{SETUP_CODE}</code></pre>
        <p className="integration-note">Model modules are split by component. A visitor downloads the selected geometry on demand; the root hash selector does not load Three.js.</p>
      </section>

      <section className="integration-examples" aria-labelledby="integration-examples-title">
        <div className="integration-section-heading">
          <div><p className="eyebrow">HASH-TO-AVATAR EXAMPLES</p><h3 id="integration-examples-title">See a few recipes in context</h3></div>
          <span className="integration-example-count">{examples.length} SAMPLE HASHES</span>
        </div>
        <div className="integration-example-grid">
          {examples.map(({ label, hash: sampleHash, recipe }) => {
            const call = 'const cleanup = await mountMeshvatar(scene, hash);';
            return (
              <article className="integration-example-card" key={sampleHash}>
                <div className="integration-example-preview">
                  <AvatarIconCanvas recipe={recipe} paletteId={recipe.palette} shape="squircle" size={112} cameraView="three-quarter" animationMode="still" animationStart={0} />
                </div>
                <div className="integration-example-content">
                  <p className="eyebrow">{label}</p>
                  <code className="integration-hash">{sampleHash}</code>
                  <div className="integration-call-row">
                    <pre className="integration-call"><code>{call}</code></pre>
                    <button className="integration-copy" type="button" onClick={() => void copyText(sampleHash, call)} aria-label={`Copy integration call for ${label}`}>
                      {copied === sampleHash ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <button className="integration-preview-link" type="button" onClick={() => onSelectHash(sampleHash)}>Open this avatar in the builder <span aria-hidden="true">↗</span></button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <footer className="integration-footer">
        <span>READY FOR THE WEB</span>
        <p>Use any Three.js renderer you already have. For custom parts, or a host-managed palette, use <code>loadMeshvatarModels</code> and <code>createMeshvatarAvatar</code> as building blocks.</p>
        <a href="https://github.com/robertmassaioli/meshvatar/blob/main/packages/meshvatar/API.md" target="_blank" rel="noreferrer">Read the full API <span aria-hidden="true">↗</span></a>
      </footer>
    </div>
  );
}
