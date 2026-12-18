import * as THREE from 'three';
import type { MeshvatarColorScheme, MeshvatarWorldEnvironment, MeshvatarWorldId, MeshvatarWorldOptions } from './types.js';

export type WorldMaterialRole = 'ground' | 'platform' | 'panel' | 'trim' | 'accent' | 'glow' | 'shadow';
export type WorldLightRole = 'skyLight' | 'groundLight' | 'keyLight' | 'fillLight' | 'rimLight';
export type WorldColorRole = WorldMaterialRole | WorldLightRole | 'background' | 'horizon' | 'skyGlow';
export type WorldPalette = Record<WorldColorRole, string>;

export interface WorldBuilder {
  readonly group: THREE.Group;
  color(role: WorldColorRole): THREE.Color;
  material(role: WorldMaterialRole, options?: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial;
  addHemisphereLight(intensity: number): THREE.HemisphereLight;
  addDirectionalLight(role: 'keyLight' | 'fillLight' | 'rimLight', intensity: number, position: THREE.Vector3Tuple): THREE.DirectionalLight;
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
  const palette = palettes[resolvedScheme(requestedScheme, media)];
  const colors = Object.fromEntries(Object.entries(palette).map(([role, color]) => [role, new THREE.Color(color)])) as Record<WorldColorRole, THREE.Color>;
  const colorRoles = Object.keys(colors) as WorldColorRole[];
  let disposed = false;
  const group = new THREE.Group();
  group.name = `Meshvatar world · ${id}`;
  // Scenic elevations face the three-quarter viewer while the avatar stays in its own coordinate system.
  group.rotation.y = Math.PI / 4;

  const builder: WorldBuilder = {
    group,
    color: (role) => colors[role],
    material(role, parameters = {}) {
      const material = new THREE.MeshStandardMaterial({
        roughness: role === 'trim' ? 0.48 : 0.83,
        metalness: role === 'trim' ? 0.18 : 0.02,
        emissiveIntensity: role === 'glow' ? 0.45 : 0,
        ...parameters,
      });
      if (parameters.color === undefined) material.color = colors[role];
      if (role === 'glow' && parameters.emissive === undefined) material.emissive = colors.glow;
      return material;
    },
    addHemisphereLight(intensity) {
      const light = new THREE.HemisphereLight(undefined, undefined, intensity);
      light.color = colors.skyLight;
      light.groundColor = colors.groundLight;
      group.add(light);
      return light;
    },
    addDirectionalLight(role, intensity, position) {
      const light = new THREE.DirectionalLight(undefined, intensity);
      light.color = colors[role];
      light.position.fromArray(position);
      group.add(light);
      return light;
    },
  };

  const setColorScheme = (scheme: 'light' | 'dark') => {
    if (disposed) return;
    for (const role of colorRoles) colors[role].set(palettes[scheme][role]);
    options.onColorSchemeChange?.();
  };
  const handleSchemeChange = (event: MediaQueryListEvent) => setColorScheme(event.matches ? 'dark' : 'light');

  build(builder);
  media?.addEventListener('change', handleSchemeChange);

  return {
    id,
    background: colors.background,
    group,
    setColorScheme,
    dispose() {
      if (disposed) return;
      disposed = true;
      media?.removeEventListener('change', handleSchemeChange);
      const geometries = new Set<THREE.BufferGeometry>();
      const ownedMaterials = new Set<THREE.Material>();
      group.traverse((object) => {
        if (!(object instanceof THREE.Mesh || object instanceof THREE.Points || object instanceof THREE.Line)) return;
        if (object instanceof THREE.InstancedMesh) object.dispose();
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
    light: { background: '#d1c7ad', horizon: '#e9dfcf', skyGlow: '#f9eee0', ground: '#e9e1d1', platform: '#b7bfaa', panel: '#8e9e86', trim: '#a4ae99', accent: '#7d8d76', glow: '#faf2dd', shadow: '#252e23', skyLight: '#fff6e9', groundLight: '#777e73', keyLight: '#fff3df', fillLight: '#d7eaf6', rimLight: '#ffe3b9' },
    dark: { background: '#73695c', horizon: '#8f8372', skyGlow: '#a79987', ground: '#918575', platform: '#84947e', panel: '#657261', trim: '#77876f', accent: '#546453', glow: '#efe4cc', shadow: '#1d211a', skyLight: '#eee4d6', groundLight: '#596a61', keyLight: '#ffe9cf', fillLight: '#bacdd8', rimLight: '#ecd0a5' },
  },
  'service-bay': {
    light: { background: '#20251b', horizon: '#313124', skyGlow: '#455044', ground: '#39372a', platform: '#383b2c', panel: '#364635', trim: '#262f24', accent: '#858568', glow: '#f6b961', shadow: '#10150d', skyLight: '#e0e0d1', groundLight: '#647065', keyLight: '#fff4da', fillLight: '#b9d4cb', rimLight: '#f2aa54' },
    dark: { background: '#141914', horizon: '#24251c', skyGlow: '#343f33', ground: '#2e2e21', platform: '#2d3023', panel: '#28382c', trim: '#20271f', accent: '#74755a', glow: '#ffc470', shadow: '#0b0e08', skyLight: '#d6d8ca', groundLight: '#556356', keyLight: '#ffebd2', fillLight: '#a4beb6', rimLight: '#f8ab5d' },
  },
  'orbital-dusk': {
    light: { background: '#11132a', horizon: '#60638a', skyGlow: '#996381', ground: '#424465', platform: '#505d86', panel: '#535672', trim: '#2c3558', accent: '#3d405e', glow: '#d5def1', shadow: '#101328', skyLight: '#e0e6ff', groundLight: '#74769c', keyLight: '#f7edeb', fillLight: '#aebde9', rimLight: '#c3a4f2' },
    dark: { background: '#090b1d', horizon: '#4e5077', skyGlow: '#865474', ground: '#333656', platform: '#435179', panel: '#454868', trim: '#232b49', accent: '#313454', glow: '#d4def7', shadow: '#0b0e20', skyLight: '#d8dfff', groundLight: '#666994', keyLight: '#ede8f5', fillLight: '#9aabe5', rimLight: '#c0a1f7' },
  },
  'salt-flats': {
    light: { background: '#cf9b97', horizon: '#efc49e', skyGlow: '#f7eee0', ground: '#cd9f71', platform: '#d6b795', panel: '#d7997f', trim: '#98755b', accent: '#bc785d', glow: '#fff3ce', shadow: '#684634', skyLight: '#fff1e2', groundLight: '#a68a73', keyLight: '#ffdeb3', fillLight: '#e5edfa', rimLight: '#ffe3b0' },
    dark: { background: '#9e716f', horizon: '#cea17e', skyGlow: '#e8cfb9', ground: '#a67f59', platform: '#b89675', panel: '#b9836c', trim: '#785b45', accent: '#9f614c', glow: '#fff1c8', shadow: '#492f29', skyLight: '#f2dacb', groundLight: '#886f61', keyLight: '#ffd7aa', fillLight: '#cfdef3', rimLight: '#ffdaa6' },
  },
  'tidal-observatory': {
    light: { background: '#004653', horizon: '#2b686e', skyGlow: '#bde4db', ground: '#578482', platform: '#7ea9a1', panel: '#295e65', trim: '#2c6668', accent: '#3b776d', glow: '#a8e2d8', shadow: '#14383a', skyLight: '#d8f2ed', groundLight: '#578482', keyLight: '#fff1da', fillLight: '#bbdfdd', rimLight: '#68ded5' },
    dark: { background: '#00323c', horizon: '#245459', skyGlow: '#a2d5cd', ground: '#427471', platform: '#669791', panel: '#1c4e55', trim: '#26585a', accent: '#316e62', glow: '#a3e1d6', shadow: '#0d292d', skyLight: '#d3efe8', groundLight: '#476e6d', keyLight: '#ffead5', fillLight: '#a5d2d4', rimLight: '#5ed6d0' },
  },
};
