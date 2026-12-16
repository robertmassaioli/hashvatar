import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { POCKET_PAL_CATALOG, createPaletteMaterials } from './models/component-catalog.js';
import { DISPLAY_SLOTS } from './AvatarCanvas.jsx';
import { cameraPresets } from './poses/index.js';

const CAMERA_PRESETS_BY_ID = Object.fromEntries(Object.values(cameraPresets).map((preset) => [preset.id, preset]));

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

function disposeAvatar(avatar) {
  avatar?.traverse((object) => {
    if (object.isMesh) object.geometry.dispose();
  });
}

function smoothStep(value) {
  const t = THREE.MathUtils.clamp(value, 0, 1);
  return t * t * (3 - 2 * t);
}

export default function AvatarIconCanvas({ recipe, paletteId, shape, size, cameraView, animated, animationStart }) {
  const hostRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas || !recipe || !paletteId) return undefined;

    let frame = 0;
    let stopped = false;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, 0.01, 30);
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.13;
    renderer.setClearColor(0x000000, 0);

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

    const baseMaterials = createBaseMaterials();
    const materials = createPaletteMaterials(baseMaterials, paletteId);
    Object.values(baseMaterials).forEach((material) => material.dispose());

    let avatar;
    let basePosition;
    let facePosition;
    let baseTarget;
    let faceTarget;
    let boundsSize;
    try {
      avatar = createAvatar(recipe, materials);
      scene.add(avatar);
      const bounds = new THREE.Box3().setFromObject(avatar);
      boundsSize = bounds.getSize(new THREE.Vector3());
      const center = bounds.getCenter(new THREE.Vector3());
      const extent = Math.max(boundsSize.x, boundsSize.y, boundsSize.z, 0.1);
      const preset = CAMERA_PRESETS_BY_ID[cameraView] ?? cameraPresets.front;
      camera.fov = preset.fovDegrees;
      camera.updateProjectionMatrix();
      const distance = extent / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) * 1.35;
      const direction = new THREE.Vector3(...preset.position)
        .sub(new THREE.Vector3(...preset.target))
        .normalize();
      baseTarget = center;
      faceTarget = center.clone().add(new THREE.Vector3(0, boundsSize.y * 0.31, 0));
      basePosition = center.clone().addScaledVector(direction, distance);
      facePosition = faceTarget.clone().addScaledVector(direction, distance / 2.8);
      camera.near = Math.max(0.005, distance / 100);
      camera.far = distance * 20 + 1;
    } catch (error) {
      Object.values(materials).forEach((material) => material.dispose());
      renderer.dispose();
      throw error;
    }

    const resize = new ResizeObserver(() => {
      const { width, height } = host.getBoundingClientRect();
      if (!width || !height) return;
      renderer.setPixelRatio(Math.min((window.devicePixelRatio || 1) * 2, 6));
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      draw();
    });

    function draw() {
      if (stopped) return;
      let zoom = 0;
      if (animated && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const phase = ((performance.now() - animationStart) % 5000) / 1000;
        if (phase >= 1.25 && phase < 2.0) zoom = smoothStep((phase - 1.25) / 0.75);
        else if (phase >= 2.0 && phase < 3.0) zoom = 1;
        else if (phase >= 3.0 && phase < 3.75) zoom = 1 - smoothStep((phase - 3.0) / 0.75);
      }
      camera.position.lerpVectors(basePosition, facePosition, zoom);
      camera.lookAt(new THREE.Vector3().lerpVectors(baseTarget, faceTarget, zoom));
      renderer.render(scene, camera);
      if (animated && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        frame = requestAnimationFrame(draw);
      }
    }

    resize.observe(host);
    draw();
    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      resize.disconnect();
      disposeAvatar(avatar);
      Object.values(materials).forEach((material) => material.dispose());
      renderer.dispose();
    };
  }, [recipe, paletteId, cameraView, animated, animationStart]);

  return (
    <div ref={hostRef} className={`live-avatar-icon live-avatar-icon-${shape}`} style={{ '--live-icon-size': `${size}px` }}>
      <canvas ref={canvasRef} aria-label={`${shape === 'circle' ? 'Circular' : 'Rounded-square'} 3D Pocket Pal avatar preview`} />
    </div>
  );
}
