import type * as THREE from 'three';

export type MeshvatarWorldId =
  | 'daylight-studio'
  | 'service-bay'
  | 'orbital-dusk'
  | 'salt-flats'
  | 'tidal-observatory';

export type MeshvatarColorScheme = 'light' | 'dark' | 'system';

export interface MeshvatarWorldOptions {
  /** Defaults to the browser preference; falls back to light outside a browser. */
  colorScheme?: MeshvatarColorScheme;
  /** Called after a color-scheme update so on-demand renderers can redraw. */
  onColorSchemeChange?: () => void;
}

export interface MeshvatarWorldEnvironment {
  readonly id: MeshvatarWorldId;
  /** Assign this color to the caller's THREE.Scene.background. */
  readonly background: THREE.Color;
  /** Add this group to the caller's THREE.Scene. */
  readonly group: THREE.Group;
  /** Set a fixed appearance, or let the `system` option follow browser changes. */
  setColorScheme(scheme: Exclude<MeshvatarColorScheme, 'system'>): void;
  /** Release this environment's resources and browser preference listener. */
  dispose(): void;
}
