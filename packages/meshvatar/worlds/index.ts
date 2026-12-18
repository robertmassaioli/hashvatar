import type { MeshvatarWorldEnvironment, MeshvatarWorldId, MeshvatarWorldOptions } from './types.js';

export const MESHVATAR_WORLD_IDS = [
  'daylight-studio',
  'service-bay',
  'orbital-dusk',
  'salt-flats',
  'tidal-observatory',
] as const satisfies readonly MeshvatarWorldId[];

export type { MeshvatarColorScheme, MeshvatarWorldEnvironment, MeshvatarWorldId, MeshvatarWorldOptions } from './types.js';

type WorldModule = { createMeshvatarWorld(options?: MeshvatarWorldOptions): MeshvatarWorldEnvironment };
type WorldLoader = () => Promise<WorldModule>;

const WORLD_LOADERS: Record<MeshvatarWorldId, WorldLoader> = {
  'daylight-studio': () => import('./presets/daylight-studio.js'),
  'service-bay': () => import('./presets/service-bay.js'),
  'orbital-dusk': () => import('./presets/orbital-dusk.js'),
  'salt-flats': () => import('./presets/salt-flats.js'),
  'tidal-observatory': () => import('./presets/tidal-observatory.js'),
};

export function isMeshvatarWorldId(value: string): value is MeshvatarWorldId {
  return (MESHVATAR_WORLD_IDS as readonly string[]).includes(value);
}

/** Dynamically load and construct one built-in worldbox environment. */
export async function loadMeshvatarWorld(
  id: MeshvatarWorldId,
  options: MeshvatarWorldOptions = {},
): Promise<MeshvatarWorldEnvironment> {
  const load = WORLD_LOADERS[id];
  if (!load) throw new RangeError(`Unknown bundled Meshvatar world: ${String(id)}`);
  const module = await load();
  return module.createMeshvatarWorld(options);
}
