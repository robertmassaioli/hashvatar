import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { loadMeshvatarWorld } from 'meshvatar/worlds';
import type { MeshvatarWorldEnvironment, MeshvatarWorldId } from 'meshvatar/worlds';
import { MESHVATAR_CATALOG, createPaletteMaterials } from './models/component-catalog';
import { DISPLAY_SLOTS } from './AvatarCanvas';
import { cameraPresets } from './poses/index';
import { poses } from './poses/index';
import type { CameraPreset, RobotPose } from './poses/index';
import type { MeshvatarSelection } from '../packages/meshvatar/index';
import type { AnimationMode, CameraView, IconShape } from './ui-types';
import type { MeshvatarMaterials } from './models/types';
import type { CSSProperties } from 'react';

const CAMERA_PRESETS_BY_ID: Record<string, CameraPreset> = Object.fromEntries(Object.values(cameraPresets).map((preset) => [preset.id, preset]));

function createBaseMaterials(): MeshvatarMaterials {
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

function offsetTransform(parent: THREE.Object3D, child: THREE.Group, transform: RobotPose['pivots'][keyof RobotPose['pivots']]): void {
  const pivot = new THREE.Group();
  pivot.position.copy(child.position);
  child.position.set(0, 0, 0);
  pivot.add(child);
  pivot.rotation.set(...transform.rotation);
  pivot.position.add(new THREE.Vector3(...transform.translation));
  parent.add(pivot);
}

function applyPose(avatar: THREE.Group, parts: Map<string, THREE.Group>, pose: RobotPose): void {
  const torso = parts.get('torso');
  if (torso) {
    avatar.remove(torso);
    offsetTransform(avatar, torso, pose.pivots.torso);
  }

  const arms = parts.get('arms');
  if (arms) {
    for (const side of ['left', 'right'] as const) {
      const arm = arms.children.find((child) => child.name.startsWith(`${side} arm design`));
      if (!(arm instanceof THREE.Group)) continue;
      const upper = pose.pivots[`${side}UpperArm`];
      const lower = pose.pivots[`${side}LowerArm`];
      offsetTransform(arms, arm, {
        rotation: upper.rotation.map((value, index) => value + lower.rotation[index]!) as [number, number, number],
        translation: upper.translation.map((value, index) => value + lower.translation[index]!) as [number, number, number],
      });
    }
  }

  const legs = parts.get('legs');
  if (legs) {
    for (const side of ['left', 'right'] as const) {
      const leg = legs.children.find((child) => child.name.startsWith(`${side} leg design`));
      if (!(leg instanceof THREE.Group)) continue;
      const upper = pose.pivots[`${side}UpperLeg`];
      const lower = pose.pivots[`${side}LowerLeg`];
      offsetTransform(legs, leg, {
        rotation: upper.rotation.map((value, index) => value + lower.rotation[index]!) as [number, number, number],
        translation: upper.translation.map((value, index) => value + lower.translation[index]!) as [number, number, number],
      });
    }
  }

  const headShell = parts.get('head-shell');
  if (headShell) {
    const headPivot = new THREE.Group();
    headPivot.position.copy(headShell.position);
    for (const slot of ['head-shell', 'antennae', 'hairstyle', 'robot-eyes', 'nose', 'mouth', 'ears']) {
      const part = parts.get(slot);
      if (!part) continue;
      avatar.remove(part);
      part.position.sub(headPivot.position);
      headPivot.add(part);
    }
    headPivot.rotation.set(...pose.pivots.head.rotation);
    headPivot.position.add(new THREE.Vector3(...pose.pivots.head.translation));
    avatar.add(headPivot);
  }
}

function createAvatar(recipe: MeshvatarSelection, materials: MeshvatarMaterials, pose?: RobotPose): THREE.Group {
  const avatar = new THREE.Group();
  const parts = new Map<string, THREE.Group>();
  for (const slot of DISPLAY_SLOTS) {
    const componentId = recipe.components[slot.selectionKey];
    const option = MESHVATAR_CATALOG[slot.catalogSlot].find((item) => item.id === componentId);
    if (!option) throw new Error(`Missing component ${slot.catalogSlot}/${componentId}.`);
    const part = option.create(materials);
    part.position.fromArray(part.userData.rootAnchor ?? [0, 0, 0]);
    avatar.add(part);
    parts.set(slot.id, part);
  }
  if (pose) applyPose(avatar, parts, pose);
  return avatar;
}

function disposeAvatar(avatar: THREE.Group): void {
  avatar?.traverse((object) => {
    if (object instanceof THREE.Mesh) object.geometry.dispose();
  });
}

function smoothStep(value: number): number {
  const t = THREE.MathUtils.clamp(value, 0, 1);
  return t * t * (3 - 2 * t);
}

function faceOrbitBlend(elapsed: number): number {
  const cycle = elapsed % 16000;
  if (cycle >= 7200 && cycle < 8800) return smoothStep((cycle - 7200) / 1600);
  if (cycle >= 15200) return 1 - smoothStep((cycle - 15200) / 1600);
  if (cycle < 800) return 0.5 * (1 - smoothStep(cycle / 800));
  return cycle >= 8800 ? 1 : 0;
}

function cameraForOrbit(cameraDirection: THREE.Vector3, center: THREE.Vector3, faceTarget: THREE.Vector3, distance: number, blend: number, angle: number): { position: THREE.Vector3; target: THREE.Vector3 } {
  const orbitDirection = cameraDirection.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), angle);
  const fullPosition = center.clone().addScaledVector(orbitDirection, distance);
  const facePosition = faceTarget.clone().addScaledVector(orbitDirection, distance / 2.8);
  return {
    position: fullPosition.lerp(facePosition, blend),
    target: center.clone().lerp(faceTarget, blend),
  };
}

function cameraForFrontQuarter(frontDirection: THREE.Vector3, quarterDirection: THREE.Vector3, center: THREE.Vector3, distance: number, blend: number): { position: THREE.Vector3; target: THREE.Vector3 } {
  return {
    position: center.clone().addScaledVector(frontDirection.clone().lerp(quarterDirection, blend).normalize(), distance),
    target: center,
  };
}

const ANGLE_PHASE_OFFSETS: Record<string, number> = {
  front: 0,
  'three-quarter': Math.PI / 2,
  profile: Math.PI,
  rear: (Math.PI * 3) / 2,
};

interface AvatarIconCanvasProps {
  recipe: MeshvatarSelection | null;
  paletteId: string;
  shape: IconShape;
  size: number;
  cameraView: CameraView;
  animationMode: AnimationMode;
  animationStart: number;
  poseId?: string;
  worldId?: MeshvatarWorldId;
}

export default function AvatarIconCanvas({ recipe, paletteId, shape, size, cameraView, animationMode, animationStart, poseId, worldId = 'daylight-studio' }: AvatarIconCanvasProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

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

    const iconLights = new THREE.Group();
    iconLights.name = 'Meshvatar icon fallback lights';
    iconLights.add(new THREE.HemisphereLight('#fff8ed', '#657b7a', 2.1));
    const key = new THREE.DirectionalLight('#fff1d7', 3.1);
    key.position.set(-2.4, 3.4, 3.0);
    iconLights.add(key);
    const fill = new THREE.DirectionalLight('#b9e6e1', 1.3);
    fill.position.set(2.6, 1.9, 1.1);
    iconLights.add(fill);
    const rim = new THREE.DirectionalLight('#ffad67', 1.7);
    rim.position.set(0.5, 2.9, -2.5);
    iconLights.add(rim);
    scene.add(iconLights);

    const baseMaterials = createBaseMaterials();
    const materials = createPaletteMaterials(baseMaterials, paletteId);
    Object.values(baseMaterials).forEach((material) => material.dispose());

    let avatar: THREE.Group;
    let basePosition: THREE.Vector3;
    let facePosition: THREE.Vector3;
    let baseTarget: THREE.Vector3;
    let faceTarget: THREE.Vector3;
    let boundsSize: THREE.Vector3;
    let extent: number;
    let cameraDirection: THREE.Vector3;
    let worldEnvironment: MeshvatarWorldEnvironment | null = null;
    try {
      avatar = createAvatar(recipe, materials, poseId ? poses[poseId] : undefined);
      scene.add(avatar);
      const bounds = new THREE.Box3().setFromObject(avatar);
      boundsSize = bounds.getSize(new THREE.Vector3());
      const center = bounds.getCenter(new THREE.Vector3());
      extent = Math.max(boundsSize.x, boundsSize.y, boundsSize.z, 0.1);
      const preset = CAMERA_PRESETS_BY_ID[cameraView] ?? cameraPresets.front!;
      camera.fov = preset.fovDegrees;
      camera.updateProjectionMatrix();
      const distance = extent / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) * 1.35;
      cameraDirection = new THREE.Vector3(...preset.position)
        .sub(new THREE.Vector3(...preset.target))
        .normalize();
      baseTarget = center;
      faceTarget = center.clone().add(new THREE.Vector3(0, boundsSize.y * 0.31, 0));
      basePosition = center.clone().addScaledVector(cameraDirection, distance);
      facePosition = faceTarget.clone().addScaledVector(cameraDirection, distance / 2.8);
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
      const elapsed = performance.now() - animationStart;
      let position = basePosition;
      let target = baseTarget;
      if (animationMode === 'face-zoom' && shouldAnimate) {
        const phase = (elapsed % 5000) / 1000;
        let zoom = 0;
        if (phase >= 1.25 && phase < 2.0) zoom = smoothStep((phase - 1.25) / 0.75);
        else if (phase >= 2.0 && phase < 3.0) zoom = 1;
        else if (phase >= 3.0 && phase < 3.75) zoom = 1 - smoothStep((phase - 3.0) / 0.75);
        position = basePosition.clone().lerp(facePosition, zoom);
        target = baseTarget.clone().lerp(faceTarget, zoom);
      } else if (animationMode === 'orbit' && shouldAnimate) {
        const orbitPhase = ((elapsed % 8000) / 8000) * Math.PI * 2;
        const angle = orbitPhase;
        const orbit = cameraForOrbit(cameraDirection, baseTarget, faceTarget, extent / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) * 1.7, faceOrbitBlend(elapsed), angle);
        position = orbit.position;
        target = orbit.target;
      } else if (animationMode === 'full-orbit' && shouldAnimate) {
        const angle = ((elapsed % 12000) / 12000) * Math.PI * 2;
        const orbit = cameraForOrbit(cameraDirection, baseTarget, faceTarget, extent / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) * 1.7, 0, angle);
        position = orbit.position;
        target = orbit.target;
      } else if (animationMode === 'front-quarter' && shouldAnimate) {
        const anglePhase = ((elapsed % 6000) / 6000) * Math.PI * 2 + (ANGLE_PHASE_OFFSETS[cameraView] ?? 0);
        const blend = (1 - Math.cos(anglePhase)) / 2;
        const frontDirection = new THREE.Vector3(0, 0, 1);
        const quarterDirection = new THREE.Vector3(1.55, 0.12, 1.65).normalize();
        const view = cameraForFrontQuarter(frontDirection, quarterDirection, baseTarget, extent / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) * 1.35, blend);
        position = view.position;
        target = view.target;
      }
      camera.position.copy(position);
      camera.lookAt(target);
      renderer.render(scene, camera);
      if (shouldAnimate) frame = requestAnimationFrame(draw);
    }

    const shouldAnimate = animationMode !== 'still' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    resize.observe(host);
    async function loadWorld(): Promise<void> {
      let environment: MeshvatarWorldEnvironment;
      try {
        environment = await loadMeshvatarWorld(worldId, {
          colorScheme: 'system',
          onColorSchemeChange: draw,
        });
      } catch {
        if (stopped || worldId === 'daylight-studio') return;
        try {
          environment = await loadMeshvatarWorld('daylight-studio', {
            colorScheme: 'system',
            onColorSchemeChange: draw,
          });
        } catch {
          return;
        }
      }
      if (stopped) {
        environment.dispose();
        return;
      }
      worldEnvironment = environment;
      scene.background = environment.background;
      scene.remove(iconLights);
      scene.add(environment.group);
      draw();
    }
    void loadWorld();
    draw();
    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      resize.disconnect();
      if (worldEnvironment) {
        scene.remove(worldEnvironment.group);
        worldEnvironment.dispose();
      }
      disposeAvatar(avatar);
      Object.values(materials).forEach((material) => material.dispose());
      renderer.dispose();
    };
  }, [recipe, paletteId, cameraView, animationMode, animationStart, poseId, worldId]);

  return (
    <div ref={hostRef} className={`live-avatar-icon live-avatar-icon-${shape}`} style={{ '--live-icon-size': `${size}px` } as CSSProperties}>
      <canvas ref={canvasRef} aria-label={`${shape === 'circle' ? 'Circular' : 'Rounded-square'} 3D Meshvatar avatar preview`} />
    </div>
  );
}
