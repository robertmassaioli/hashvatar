# Proposal 006: Selectable Meshvatar worldbox backgrounds

## Open questions

None currently identified. Q1 and Q2 were accepted and are recorded below.

## Decisions recorded

- **Q1 — A accepted: keep world selection separate from avatar identity and share it in the demo URL.** The demo uses `?hash=<sha256>&world=<world-id>`; the library accepts the world ID independently from avatar selection.
- **Q2 — A accepted: start with five bundled worldboxes.** Custom environments remain possible through the caller's own Three.js scene; a package extension hook is deferred until a concrete integration requires it.

## Status and scope

**Status:** Implemented
**Date:** 2026-12-18
**Related proposals:** [001: Modular deterministic 3D avatars](./001-modular-3d-avatars.md); [005: Package models with on-demand code splitting](./005-code-split-model-library.md)
**Related design study:** [Five worldbox background concepts](../notes/003-meshvatar-worldbox-studies.html)

## Summary

Add selectable 3D worldbox backgrounds to the Meshvatar demo and optional Three.js library entry point. A worldbox is a lightweight scene environment around the avatar: a background color or sky treatment, a ground or platform, a small amount of set dressing, and lighting that makes the avatar readable.

The design study's five directions are implemented as procedural scenes: Daylight Studio, Service Bay, Orbital Dusk, Salt Flats, and Tidal Observatory. Daylight Studio evolves the current neutral stage and remains the default and fallback until another preset is selected.

The avatar remains selected by its SHA-256 hash. A worldbox is an independent display choice, so changing the environment never changes the hash, component selection, palette, or avatar package contract.

## Goals

- Offer five distinct, recognizable scene environments for the same avatar.
- Keep the worldbox choice independent from hash-based avatar identity.
- Make a selected worldbox quick to load and render on mobile browsers.
- Let the demo preview and share the selected worldbox.
- Package built-in worldbox factories with the optional Three.js library entry point while keeping each preset lazy-loadable.
- Keep the root selector entry point free of Three.js and environment code.
- Use Daylight Studio as the initial default and graceful fallback.

## Non-goals

- Changing the SHA-256 selection algorithm, component IDs, palettes, or avatar models.
- Storing pre-rendered images or a separate avatar model for every background.
- Providing a hosted backend, scene marketplace, or user-uploaded worldbox editor.
- Replacing the caller’s renderer or taking ownership of the caller’s `THREE.Scene`.
- Building dynamic physics, interactive scenery, or animated environments in the first cut.

## Design direction

Use the five designs in the linked study as a first review set. Each should make the same robot the visual focus, use clear floor contact and depth cues, preserve enough contrast around light and dark robot palettes, and remain legible in square mobile viewports. The worldbox should feel like a miniature display environment, not a photorealistic scene that competes with the avatar.

Use procedural Three.js geometry, a small number of lights, solid or gradient-like scene backgrounds, and restrained set dressing for the first implementation. Avoid large texture downloads and high-resolution environment maps until measurement shows they are needed. Each design should provide light and dark appearances that follow the browser’s `prefers-color-scheme` setting while preserving its identity and keeping the avatar visible.

## Configuration and package API

The optional package subpath `meshvatar/worlds` sits next to the existing `meshvatar/models` entry. It exports the built-in worldbox IDs and a loader that imports only the selected preset:

```ts
import { loadMeshvatarWorld, type MeshvatarWorldId } from 'meshvatar/worlds';

const worldId: MeshvatarWorldId = 'orbital-dusk';
const world = await loadMeshvatarWorld(worldId, { colorScheme: 'system' });
scene.background = world.background;
scene.add(world.group);

// After removing the group from the scene:
world.dispose();
```

The proposed public types are:

```ts
type MeshvatarWorldId =
  | 'daylight-studio'
  | 'service-bay'
  | 'orbital-dusk'
  | 'salt-flats'
  | 'tidal-observatory';

type MeshvatarColorScheme = 'light' | 'dark' | 'system';

interface MeshvatarWorldOptions {
  colorScheme?: MeshvatarColorScheme;
  onColorSchemeChange?: () => void;
}

interface MeshvatarWorldEnvironment {
  readonly id: MeshvatarWorldId;
  readonly background: THREE.Color;
  readonly group: THREE.Group;
  setColorScheme(scheme: 'light' | 'dark'): void;
  dispose(): void;
}

function loadMeshvatarWorld(
  id: MeshvatarWorldId,
  options?: MeshvatarWorldOptions,
): Promise<MeshvatarWorldEnvironment>;
```

The returned group contains only world-owned lights and geometry. Consumers add it to their own scene and set the scene background from the returned value. `dispose()` releases resources created by that environment and never disposes the caller’s renderer, scene, avatar, or shared resources owned by another instance.

The API should accept `colorScheme: 'system'` by default and use `matchMedia('(prefers-color-scheme: dark)')`. A live system preference change should update the existing environment colors without reloading the geometry module and call `onColorSchemeChange` so on-demand renderers can redraw. Explicit `'light'` and `'dark'` values give hosts deterministic control.

The demo provides a visible worldbox selector separate from the hash input. Under Q1’s accepted approach, the demo URL is `?hash=<sha256>&world=<world-id>`. Invalid or unavailable world IDs fall back to `daylight-studio`. The existing selection hash stays unchanged when the worldbox changes.

## Code splitting and runtime behavior

- Keep the existing root `meshvatar` selector API free from Three.js and world modules.
- Add one static dynamic-import target per worldbox in `meshvatar/worlds`, following the literal import map pattern in Proposal 005.
- Import only the selected worldbox; do not statically import all presets from the demo’s initial route.
- Share small utilities for common platform geometry, light setup, and system color-scheme updates. Do not copy those helpers into every preset chunk.
- Use the browser module cache for repeat selections. Switching environments disposes the active environment instance and constructs the newly selected one; it does not reload or rebuild the avatar.
- Keep worldbox geometry simple and static. Defer environment maps, large textures, and animation until browser measurements justify them.
- Ensure screenshot export renders the current worldbox so the downloaded image matches the visible scene.
- Keep Daylight Studio as a graceful default when a URL parameter is missing, invalid, or a preset fails to load.

## Demo behavior

1. Resolve the avatar selection from the hash as it does today.
2. Resolve the worldbox from the independent `world` configuration value.
3. Load the selected avatar parts and worldbox in parallel.
4. Add both to the existing scene and keep their ownership separate so switching one does not rebuild the other.
5. Show a useful loading state while the chosen worldbox module loads and fall back to Daylight Studio if it fails.
6. On mobile, keep the selector reachable without obscuring the avatar and check the compositions at portrait viewport sizes.
7. When the OS appearance changes, update the environment’s light/dark treatment without changing world identity or avatar selection.

## Validation and acceptance criteria

- All five worldbox IDs load and dispose without leaking their owned geometries or materials.
- Selecting another worldbox leaves the hash, component IDs, and palette unchanged.
- A URL with `hash` and `world` reproduces the same avatar and environment in a fresh browser session.
- A missing or invalid `world` value selects Daylight Studio.
- A production browser build loads only the selected worldbox module; selecting the parts catalog or another environment loads its additional modules on demand.
- The root selector-only entry does not import Three.js or the worldbox API.
- The screenshot action includes the currently selected environment.
- Every environment remains readable with light and dark palettes and both supported color schemes.
- Mobile portrait layouts keep the avatar visible, retain useful floor contact, and do not crop the environment in a way that hides its identity.
- Record production chunk sizes and cold/warm environment-switch timings on a representative mobile browser before deciding whether to add texture compression or stricter size limits.

## Risks and mitigations

- **World dressing could obscure the avatar.** Keep set dressing behind or beside the character, use clear silhouettes, and compare every world with bright and dark palettes.
- **Several presets could inflate the initial download.** Use one literal dynamic import per world and verify the initial route requests only the selected environment.
- **Appearance updates could make a chosen world look inconsistent.** Define light and dark treatments per preset, changing illumination and background values while retaining the same layout and identifying props.
- **Resource ownership could conflict with host scene management.** Return a separate group and disposal method; never dispose caller-owned scene or renderer resources.

## Implementation record

The package exports `meshvatar/worlds` with five statically enumerated dynamic imports, typed IDs, live system color-scheme handling with an on-change redraw callback, and environment-owned disposal. The demo has a worldbox selector, persists it in the independent `world` query parameter, and falls back to Daylight Studio when a selected environment fails to load. Switching worlds leaves the avatar recipe and loaded model instances untouched. Avatar gallery links preserve the selected environment, and screenshot export captures it with the avatar. Package API documentation describes the loader, types, and ownership contract. The package version is now `0.2.0`, a minor increment from the published `0.1.0` for this additive API.

The first rendered implementation was compared against the five embedded study images and rebuilt where the scene silhouettes and props did not read clearly. Daylight Studio now uses the simple cream sweep and sage plinth; Service Bay has a recessed shutter, amber channels, cabinets, and camera-view wall coverage; Orbital Dusk has a ringed planet, layered ridgelines, landing pad, beacons, and rocks; Salt Flats has a low sun, angular mesas, and a cut-stone survey pad; Tidal Observatory has a double-rail arch, kelp, rocks, and a turquoise seabed. Decks meet the avatar feet at the ground plane and use soft contact shadows. Light and dark palettes preserve each scene's identifying colors.

The production build emits five separate world chunks ranging from 0.72–1.48 kB gzip, plus a shared world-geometry chunk of 3.36 kB gzip. The browser requests the selected preset chunk; no network trace or mobile cold/warm timing has been recorded yet.

