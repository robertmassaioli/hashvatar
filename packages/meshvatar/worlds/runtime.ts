import * as THREE from 'three';
import type { MeshvatarColorScheme, MeshvatarWorldEnvironment, MeshvatarWorldId, MeshvatarWorldOptions } from './types.js';

export type WorldMaterialRole = 'ground' | 'platform' | 'panel' | 'trim' | 'accent' | 'glow' | 'shadow';
export type WorldLightRole = 'skyLight' | 'groundLight' | 'keyLight' | 'fillLight' | 'rimLight';

export interface WorldPalette {
  background: string;
  ground: string;
  platform: string;
  panel: string;
  trim: string;
  accent: string;
  glow: string;
  shadow: string;
  skyLight: string;
  groundLight: string;
  keyLight: string;
  fillLight: string;
  rimLight: string;
}

export interface WorldBuilder {
  readonly group: THREE.Group;
  readonly background: THREE.Color;
  material(role: WorldMaterialRole, options?: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial;
  addHemisphereLight(intensity?: number): THREE.HemisphereLight;
  addDirectionalLight(role: 'keyLight' | 'fillLight' | 'rimLight', intensity: number, position: THREE.Vector3Tuple): THREE.DirectionalLight;
  addPointLight(role: 'keyLight' | 'fillLight' | 'rimLight', intensity: number, position: THREE.Vector3Tuple, distance?: number): THREE.PointLight;
}

export type BuildWorld = (builder: WorldBuilder) => void;

function resolvedScheme(requested: MeshvatarColorScheme, media: MediaQueryList | null): 'light' | 'dark' {
  if (requested === 'light' || requested === 'dark') return requested;
  return media?.matches ? 'dark' : 'light';
}

export function createWorldEnvironment(
  id: MeshvatarWorldId,
  options: MeshvatarWorldOptions,
  palettes: { light: WorldPalette; dark: WorldPalette },
  build: BuildWorld,
): MeshvatarWorldEnvironment {
  const requestedScheme = options.colorScheme ?? 'system';
  const media = requestedScheme === 'system' && typeof window !== 'undefined'
    ? window.matchMedia('(prefers-color-scheme: dark)')
    : null;
  let activePalette = palettes[resolvedScheme(requestedScheme, media)];
  let disposed = false;
  const group = new THREE.Group();
  group.name = `Meshvatar world · ${id}`;
  const background = new THREE.Color(activePalette.background);
  const materials = new Map<WorldMaterialRole, Set<THREE.MeshStandardMaterial>>();
  const registeredLights = new Map<WorldLightRole, Set<THREE.Light>>();
  const hemisphereLights = new Set<THREE.HemisphereLight>();

  const registerLight = <T extends THREE.Light>(role: WorldLightRole, light: T): T => {
    const lights = registeredLights.get(role) ?? new Set<THREE.Light>();
    lights.add(light);
    registeredLights.set(role, lights);
    group.add(light);
    return light;
  };

  const builder: WorldBuilder = {
    group,
    background,
    material(role, parameters = {}) {
      const colors: Record<WorldMaterialRole, string> = {
        ground: activePalette.ground,
        platform: activePalette.platform,
        panel: activePalette.panel,
        trim: activePalette.trim,
        accent: activePalette.accent,
        glow: activePalette.glow,
        shadow: activePalette.shadow,
      };
      const color = colors[role];
      const material = new THREE.MeshStandardMaterial({
        color,
        roughness: role === 'trim' ? 0.38 : 0.8,
        metalness: role === 'trim' ? 0.35 : 0.03,
        ...parameters,
      });
      if (role === 'glow') {
        material.emissive.set(color);
        material.emissiveIntensity = 0.42;
      }
      const roleMaterials = materials.get(role) ?? new Set<THREE.MeshStandardMaterial>();
      roleMaterials.add(material);
      materials.set(role, roleMaterials);
      return material;
    },
    addHemisphereLight(intensity = 1.7) {
      const light = new THREE.HemisphereLight(activePalette.skyLight, activePalette.groundLight, intensity);
      hemisphereLights.add(light);
      group.add(light);
      return light;
    },
    addDirectionalLight(role, intensity, position) {
      const light = new THREE.DirectionalLight(activePalette[role], intensity);
      light.position.fromArray(position);
      return registerLight(role, light);
    },
    addPointLight(role, intensity, position, distance = 4) {
      const light = new THREE.PointLight(activePalette[role], intensity, distance);
      light.position.fromArray(position);
      return registerLight(role, light);
    },
  };

  const setColorScheme = (scheme: 'light' | 'dark') => {
    if (disposed) return;
    activePalette = palettes[scheme];
    background.set(activePalette.background);
    for (const [role, roleMaterials] of materials) {
      const color = activePalette[role];
      for (const material of roleMaterials) {
        material.color.set(color);
        if (role === 'glow') material.emissive.set(color);
      }
    }
    for (const light of hemisphereLights) {
      light.color.set(activePalette.skyLight);
      light.groundColor.set(activePalette.groundLight);
    }
    for (const [role, lights] of registeredLights) {
      for (const light of lights) light.color.set(activePalette[role]);
    }
    options.onColorSchemeChange?.();
  };

  build(builder);
  if (requestedScheme === 'system' && media) {
    const handleSchemeChange = (event: MediaQueryListEvent) => setColorScheme(event.matches ? 'dark' : 'light');
    media.addEventListener('change', handleSchemeChange);
    group.userData.removeColorSchemeListener = () => media.removeEventListener('change', handleSchemeChange);
  }

  return {
    id,
    background,
    group,
    setColorScheme,
    dispose() {
      if (disposed) return;
      disposed = true;
      const removeListener = group.userData.removeColorSchemeListener;
      if (typeof removeListener === 'function') removeListener();
      const geometries = new Set<THREE.BufferGeometry>();
      const ownedMaterials = new Set<THREE.Material>();
      group.traverse((object) => {
        if (!(object instanceof THREE.Mesh || object instanceof THREE.Points || object instanceof THREE.Line)) return;
        geometries.add(object.geometry);
        for (const material of Array.isArray(object.material) ? object.material : [object.material]) ownedMaterials.add(material);
      });
      for (const geometry of geometries) geometry.dispose();
      for (const material of ownedMaterials) material.dispose();
      group.clear();
    },
  };
}

export const WORLD_PALETTES: Record<MeshvatarWorldId, { light: WorldPalette; dark: WorldPalette }> = {
  'daylight-studio': {
    light: { background: '#e9eee6', ground: '#d6dfd6', platform: '#7c9a87', panel: '#f4f0df', trim: '#587368', accent: '#c7944e', glow: '#f7d77d', shadow: '#25372d', skyLight: '#fff8ea', groundLight: '#6f8174', keyLight: '#fff0d0', fillLight: '#b9e6de', rimLight: '#eaa86d' },
    dark: { background: '#141d1b', ground: '#202b28', platform: '#456455', panel: '#293833', trim: '#8eaa98', accent: '#c99a5c', glow: '#f2cd72', shadow: '#030807', skyLight: '#c5ddd3', groundLight: '#364a43', keyLight: '#ffe2b2', fillLight: '#77b4b1', rimLight: '#d78155' },
  },
  'service-bay': {
    light: { background: '#dfe4d7', ground: '#c8d0c3', platform: '#5c6b5e', panel: '#707e6b', trim: '#34463e', accent: '#c28a36', glow: '#ffd05a', shadow: '#26302a', skyLight: '#fff4d8', groundLight: '#586957', keyLight: '#ffe4ac', fillLight: '#a9c9bb', rimLight: '#f0a34b' },
    dark: { background: '#111a18', ground: '#1b2723', platform: '#344a3d', panel: '#27382f', trim: '#81917b', accent: '#bf8739', glow: '#ffd05a', shadow: '#030605', skyLight: '#c5d3ba', groundLight: '#2f4035', keyLight: '#ffd998', fillLight: '#658f7d', rimLight: '#e48b3d' },
  },
  'orbital-dusk': {
    light: { background: '#c9c8df', ground: '#7f7b9a', platform: '#403d65', panel: '#9992b3', trim: '#343654', accent: '#d79358', glow: '#f9d875', shadow: '#1f2036', skyLight: '#f2eaff', groundLight: '#66617c', keyLight: '#f5d5c2', fillLight: '#a9c9e5', rimLight: '#d883a1' },
    dark: { background: '#14152c', ground: '#20213f', platform: '#292a50', panel: '#34365e', trim: '#9290c1', accent: '#dc945a', glow: '#f9d875', shadow: '#050613', skyLight: '#c4c3f5', groundLight: '#2a2a51', keyLight: '#ffd1bb', fillLight: '#738acb', rimLight: '#cd6f9f' },
  },
  'salt-flats': {
    light: { background: '#f0dfc4', ground: '#e4d4bd', platform: '#b6a88d', panel: '#d47b5a', trim: '#795447', accent: '#be6948', glow: '#ffdf90', shadow: '#47352e', skyLight: '#fff6e7', groundLight: '#99816c', keyLight: '#ffdda6', fillLight: '#edb99f', rimLight: '#dc885c' },
    dark: { background: '#201b20', ground: '#302628', platform: '#57443f', panel: '#74493e', trim: '#c28b6b', accent: '#cc7650', glow: '#ffd586', shadow: '#0b0808', skyLight: '#ead5c2', groundLight: '#493634', keyLight: '#ffd19a', fillLight: '#aa7668', rimLight: '#d7764f' },
  },
  'tidal-observatory': {
    light: { background: '#c7e4de', ground: '#b3d2cb', platform: '#4d938c', panel: '#8bc5b6', trim: '#286f6b', accent: '#d39a54', glow: '#b8fff0', shadow: '#1c4542', skyLight: '#e7fff6', groundLight: '#56877d', keyLight: '#e4fff4', fillLight: '#80c9d1', rimLight: '#d0aa67' },
    dark: { background: '#102323', ground: '#193433', platform: '#285958', panel: '#28524e', trim: '#71b9a8', accent: '#daa259', glow: '#9affea', shadow: '#030c0b', skyLight: '#c3eee4', groundLight: '#21433e', keyLight: '#d8fff3', fillLight: '#51a8b3', rimLight: '#d2a05a' },
  },
};
