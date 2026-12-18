import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import type { ForwardedRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createPaletteMaterials, disposeMeshvatarGroup, loadMeshvatarModels } from 'meshvatar/models';
import { loadMeshvatarWorld } from 'meshvatar/worlds';
import type { MeshvatarWorldEnvironment, MeshvatarWorldId } from 'meshvatar/worlds';
import { cameraPresets } from './poses/index';
import type { CameraPreset } from './poses/index';
import type { AvatarRecipe, CameraView, DisplaySlot, DisplaySlotId, VisibilityMap } from './ui-types';
import type { ComponentGroup, MeshvatarMaterials } from './models/types';
import type { CatalogSlotId } from './models/model-metadata';
import { errorMessage } from './models/types';

interface AvatarCanvasProps {
  recipe: AvatarRecipe | null;
  paletteId: string;
  cameraView: CameraView;
  worldId: MeshvatarWorldId;
  visibility: VisibilityMap;
  onReady?: () => void;
  onLoading?: (loading: boolean) => void;
  onWorldLoading?: (loading: boolean) => void;
  onWorldFallback?: () => void;
  onError?: (message: string) => void;
  onInterfacesValid?: (count: number) => void;
}

export interface AvatarCanvasHandle {
  saveScreenshot(hash: string): void;
}

interface AvatarRuntime {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  controls: OrbitControls;
  renderer: THREE.WebGLRenderer;
  baseMaterials: MeshvatarMaterials;
  avatar: THREE.Group | null;
  paletteMaterials: MeshvatarMaterials | null;
  worldEnvironment: MeshvatarWorldEnvironment | null;
  render(): void;
}

function createBaseMaterials(): MeshvatarMaterials {
  return {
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
}

const DISPLAY_SLOTS = [
  { id: 'legs', catalogSlot: 'legs', selectionKey: 'legs', title: 'Leg set' },
  { id: 'torso', catalogSlot: 'torso', selectionKey: 'torso', title: 'Torso' },
  { id: 'arms', catalogSlot: 'arms', selectionKey: 'arms', title: 'Arm set' },
  { id: 'head-shell', catalogSlot: 'head-shell', selectionKey: 'headShell', title: 'Head shell' },
  { id: 'antennae', catalogSlot: 'antennae', selectionKey: 'antennae', title: 'Antennae' },
  { id: 'hairstyle', catalogSlot: 'hairstyle', selectionKey: 'hairstyle', title: 'Crown crest' },
  { id: 'robot-eyes', catalogSlot: 'robot-eyes', selectionKey: 'robotEyes', title: 'Eyes + visor' },
  { id: 'nose', catalogSlot: 'nose', selectionKey: 'nose', title: 'Sensor nose' },
  { id: 'mouth', catalogSlot: 'mouth', selectionKey: 'mouth', title: 'Speaker mouth' },
  { id: 'ears', catalogSlot: 'ears', selectionKey: 'ears', title: 'Ear set' },
] as const satisfies readonly DisplaySlot[];

const SOCKET_PAIRS = [
  ['torso', 'hip.left', 'legs', 'leg.left'],
  ['torso', 'hip.right', 'legs', 'leg.right'],
  ['torso', 'shoulder.left', 'arms', 'arm.left'],
  ['torso', 'shoulder.right', 'arms', 'arm.right'],
  ['torso', 'neck', 'head-shell', 'head.neck'],
  ['head-shell', 'head.hair', 'hairstyle', 'head.hair'],
  ['head-shell', 'head.hair', 'antennae', 'head.hair'],
  ['head-shell', 'head.eyes', 'robot-eyes', 'head.eyes'],
  ['head-shell', 'head.nose', 'nose', 'head.nose'],
  ['head-shell', 'head.mouth', 'mouth', 'head.mouth'],
  ['head-shell', 'head.ear.left', 'ears', 'head.ear.left'],
  ['head-shell', 'head.ear.right', 'ears', 'head.ear.right'],
] as const satisfies readonly (readonly [DisplaySlotId, string, DisplaySlotId, string])[];

const CAMERA_PRESETS_BY_ID: Record<string, CameraPreset> = Object.fromEntries(
  Object.values(cameraPresets).map((preset) => [preset.id, preset]),
);

function socketWorldPosition(parts: Map<DisplaySlotId, ComponentGroup>, slotId: DisplaySlotId, socketId: string): THREE.Vector3 {
  const part = parts.get(slotId);
  const socket = part?.userData.sockets[socketId];
  if (!part || !socket) throw new Error(`Missing ${slotId}.${socketId} socket.`);
  return new THREE.Vector3(...part.userData.rootAnchor).add(new THREE.Vector3(...socket.position));
}

function validateInterfaces(parts: Map<DisplaySlotId, ComponentGroup>): void {
  for (const [parentSlot, parentId, childSlot, childId] of SOCKET_PAIRS) {
    const parent = parts.get(parentSlot)?.userData.sockets[parentId];
    const child = parts.get(childSlot)?.userData.sockets[childId];
    if (!parent || !child) throw new Error(`Missing socket pair ${parentSlot}.${parentId} → ${childSlot}.${childId}.`);
    if (parent.role !== 'parent' || child.role !== 'child') {
      throw new Error(`Invalid socket roles: ${parentSlot}.${parentId} → ${childSlot}.${childId}`);
    }
    if (parent.profile !== child.profile) {
      throw new Error(`Socket profiles differ: ${parent.profile} vs ${child.profile}`);
    }
    if (socketWorldPosition(parts, parentSlot, parentId)
      .distanceTo(socketWorldPosition(parts, childSlot, childId)) > 0.001) {
      throw new Error(`Socket positions exceed the 1 mm tolerance: ${parentSlot}.${parentId} → ${childSlot}.${childId}`);
    }
  }
}

function disposeAvatar(group: THREE.Group | null): void {
  if (group) disposeMeshvatarGroup(group);
}

export const AvatarCanvas = forwardRef<AvatarCanvasHandle, AvatarCanvasProps>(function AvatarCanvas({
  recipe,
  paletteId,
  cameraView,
  worldId,
  visibility,
  onReady,
  onLoading,
  onWorldLoading,
  onWorldFallback,
  onError,
  onInterfacesValid,
}: AvatarCanvasProps, ref: ForwardedRef<AvatarCanvasHandle>) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const runtimeRef = useRef<AvatarRuntime | null>(null);
  const [ready, setReady] = useState(false);
  const callbacksRef = useRef({ onReady, onLoading, onWorldLoading, onWorldFallback, onError, onInterfacesValid });
  callbacksRef.current = { onReady, onLoading, onWorldLoading, onWorldFallback, onError, onInterfacesValid };

  useImperativeHandle(ref, () => ({
    saveScreenshot(hash) {
      const runtime = runtimeRef.current;
      if (!runtime) return;
      runtime.render();
      runtime.renderer.domElement.toBlob((blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const download = document.createElement('a');
        download.href = url;
        download.download = `meshvatar-${hash.slice(0, 8)}.png`;
        download.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }, 'image/png');
    },
  }), []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return undefined;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#e9eee6');
    const baseMaterials = createBaseMaterials();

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

    const runtime: AvatarRuntime = {
      scene,
      camera,
      controls,
      renderer,
      baseMaterials,
      avatar: null,
      paletteMaterials: null,
      worldEnvironment: null,
      render() { renderer.render(scene, camera); },
    };
    runtimeRef.current = runtime;

    function applyCameraPreset(id: string): void {
      const preset = CAMERA_PRESETS_BY_ID[id];
      if (!preset) return;
      camera.position.fromArray(preset.position);
      camera.fov = preset.fovDegrees;
      camera.updateProjectionMatrix();
      controls.target.fromArray(preset.target);
      controls.update();
      runtime.render();
    }

    const resizeObserver = new ResizeObserver(() => {
      const { width, height } = stage.getBoundingClientRect();
      if (!width || !height) return;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
      renderer.setSize(width, height, false);
      runtime.render();
    });
    resizeObserver.observe(stage);
    controls.addEventListener('change', runtime.render);
    applyCameraPreset('three-quarter');
    setReady(true);
    callbacksRef.current.onReady?.();

    return () => {
      resizeObserver.disconnect();
      controls.removeEventListener('change', runtime.render);
      controls.dispose();
      if (runtime.worldEnvironment) {
        scene.remove(runtime.worldEnvironment.group);
        runtime.worldEnvironment.dispose();
      }
      disposeAvatar(runtime.avatar);
      for (const material of Object.values(runtime.paletteMaterials ?? {}) as THREE.MeshStandardMaterial[]) material.dispose();
      for (const material of Object.values(runtime.baseMaterials)) material.dispose();
      renderer.dispose();
      runtimeRef.current = null;
    };
  }, []);

  useEffect(() => {
    const runtime = runtimeRef.current;
    if (!runtime) return undefined;
    const activeRuntime = runtime;
    let cancelled = false;
    callbacksRef.current.onWorldLoading?.(true);

    async function loadWorld(): Promise<void> {
      let environment: MeshvatarWorldEnvironment;
      try {
        environment = await loadMeshvatarWorld(worldId, { colorScheme: 'system', onColorSchemeChange: activeRuntime.render });
      } catch (error) {
        if (cancelled) return;
        if (worldId === 'daylight-studio') {
          callbacksRef.current.onError?.(`Could not load Daylight Studio: ${errorMessage(error)}`);
          callbacksRef.current.onWorldLoading?.(false);
          return;
        }
        try {
          environment = await loadMeshvatarWorld('daylight-studio', { colorScheme: 'system', onColorSchemeChange: activeRuntime.render });
        } catch (fallbackError) {
          if (cancelled) return;
          callbacksRef.current.onError?.(`Could not load the selected worldbox or Daylight Studio: ${errorMessage(fallbackError)}`);
          callbacksRef.current.onWorldLoading?.(false);
          return;
        }
        if (cancelled) {
          environment.dispose();
          return;
        }
        callbacksRef.current.onWorldFallback?.();
      }

      if (cancelled) {
        environment.dispose();
        return;
      }
      const previous = activeRuntime.worldEnvironment;
      if (previous) {
        activeRuntime.scene.remove(previous.group);
        previous.dispose();
      }
      activeRuntime.worldEnvironment = environment;
      activeRuntime.scene.background = environment.background;
      activeRuntime.scene.add(environment.group);
      activeRuntime.render();
      callbacksRef.current.onWorldLoading?.(false);
    }

    void loadWorld();
    return () => { cancelled = true; };
  }, [worldId]);

  useEffect(() => {
    const runtime = runtimeRef.current;
    if (!runtime || !recipe || !paletteId) return;
    const currentRuntime = runtime;
    const currentRecipe = recipe;
    const currentPaletteId = paletteId;
    let cancelled = false;
    async function rebuildAvatar() {
      callbacksRef.current.onLoading?.(true);
      const paletteMaterials = createPaletteMaterials(currentRuntime.baseMaterials, currentPaletteId);
      const nextAvatar = new THREE.Group();
      nextAvatar.name = `Meshvatar · ${currentRecipe.hash.slice(0, 8)}`;
      const parts = new Map<DisplaySlotId, ComponentGroup>();

      try {
        const loaded = await loadMeshvatarModels(currentRecipe);
        if (cancelled) {
          for (const material of Object.values(paletteMaterials)) material.dispose();
          return;
        }
        for (const slot of DISPLAY_SLOTS) {
          const choiceId = currentRecipe.components[slot.selectionKey];
          const factory = loaded[slot.catalogSlot];
          if (!factory) throw new Error(`Library has no ${slot.id} factory for ${choiceId}.`);
          const group = factory(paletteMaterials);
          group.userData.componentId = choiceId;

          const anchor = group.userData.rootAnchor;
          if (!Array.isArray(anchor) || anchor.length !== 3) {
            throw new Error(`Component ${slot.id} has no valid rootAnchor.`);
          }
          group.position.fromArray(anchor);
          group.visible = visibility[slot.id] ?? true;
          group.traverse((object) => {
            if (!(object instanceof THREE.Mesh)) return;
            object.castShadow = true;
            object.receiveShadow = true;
            object.frustumCulled = true;
          });
          nextAvatar.add(group);
          parts.set(slot.id, group);
        }

        validateInterfaces(parts);
        currentRuntime.scene.add(nextAvatar);
      } catch (error) {
        disposeAvatar(nextAvatar);
        for (const material of Object.values(paletteMaterials)) material.dispose();
        if (!cancelled) {
          callbacksRef.current.onLoading?.(false);
          callbacksRef.current.onError?.(errorMessage(error));
        }
        return;
      }

      if (cancelled) {
        disposeAvatar(nextAvatar);
        for (const material of Object.values(paletteMaterials)) material.dispose();
        return;
      }
      disposeAvatar(currentRuntime.avatar);
      if (currentRuntime.avatar) currentRuntime.scene.remove(currentRuntime.avatar);
      for (const material of Object.values(currentRuntime.paletteMaterials ?? {}) as THREE.MeshStandardMaterial[]) material.dispose();
      currentRuntime.avatar = nextAvatar;
      currentRuntime.paletteMaterials = paletteMaterials;
      callbacksRef.current.onInterfacesValid?.(SOCKET_PAIRS.length);
      callbacksRef.current.onLoading?.(false);
      currentRuntime.render();
    }
    void rebuildAvatar();
    return () => { cancelled = true; };
  }, [recipe, paletteId]);

  useEffect(() => {
    const runtime = runtimeRef.current;
    if (!runtime) return;
    for (const child of runtime.avatar?.children ?? []) {
      const slotId = child.userData.slotId;
      if (typeof slotId === 'string' && DISPLAY_SLOTS.some((slot) => slot.id === slotId)) {
        child.visible = visibility[slotId as DisplaySlotId] ?? true;
      }
    }
    runtime.render();
  }, [visibility, recipe]);

  useEffect(() => {
    const runtime = runtimeRef.current;
    const preset = CAMERA_PRESETS_BY_ID[cameraView];
    if (!runtime || !preset) return;
    runtime.camera.position.fromArray(preset.position);
    runtime.camera.fov = preset.fovDegrees;
    runtime.camera.updateProjectionMatrix();
    runtime.controls.target.fromArray(preset.target);
    runtime.controls.update();
    runtime.render();
  }, [cameraView]);

  return (
    <div ref={stageRef} className="stage">
      <canvas id="avatar-canvas" ref={canvasRef} aria-label="Interactive 3D Meshvatar robot avatar" />
      <div className={`loading${ready ? ' is-hidden' : ''}`} aria-hidden={ready}>
        <span className="loader" />
        <span>Building your Meshvatar</span>
      </div>
    </div>
  );
});

export { DISPLAY_SLOTS };
