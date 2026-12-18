# Proposal 006: Selectable Meshvatar worldbox backgrounds

## Open questions

### Q1. How should a selected worldbox be saved and shared?

**Why it matters:** A background choice should be easy to preserve when someone refreshes the demo or shares an avatar, while the avatar hash must continue to describe only the avatar.

**Worked example:** Robert opens a robot with hash `ac798d…` in Orbital Dusk, copies the URL, and sends it to a friend. If the URL carries only the hash, the friend sees the same robot in Daylight Studio and may think the chosen scene was lost or was part of the hash.

**Options:**

- **A — Keep worldbox selection as a separate URL parameter.** Use `?hash=<sha256>&world=<world-id>` in the demo and a separate `world` option in the library API. This preserves shareable demo state without changing avatar identity.
- **B — Keep it only in local browser storage.** Reopen the last selected worldbox on that device, but shared links use the default scene.
- **C — Keep it only in caller configuration.** The demo does not preserve it in its URL; each integrating app must decide how to save the setting.

**Recommendation: A — Keep it as a separate URL parameter.** It fits the demo’s existing shareable hash URL and makes it explicit that environment choice does not change the selected avatar. The library remains controlled by an option passed by its caller.

### Q2. Should the first worldbox API support custom user-provided environments?

**Why it matters:** A custom-environment hook can make the library flexible, but it adds a lifecycle and disposal contract before we have evidence about what consumers need.

**Worked example:** A consumer wants to put an avatar in a branded scene. With only built-in presets they can still set up their own Three.js scene around the returned avatar. If the package instead promises a custom-world factory API now, it must define ownership of lights, renderers, background colors, and disposal for every custom scene.

**Options:**

- **A — Ship five built-in worldboxes first.** Expose stable preset IDs and keep the existing low-level avatar API available for fully custom scenes. Add a custom-world extension only after a real integration needs one.
- **B — Include a custom factory interface in the first release.** Let consumers pass a factory that constructs scene objects, with a broader API and lifecycle contract to maintain.

**Recommendation: A — Ship built-in presets first.** It directly tests the requested feature and keeps the initial API small. Consumers can already build a custom Three.js scene using the avatar group.

## Status and scope

**Status:** Proposed
**Date:** 2026-12-18
**Related proposals:** [001: Modular deterministic 3D avatars](./001-modular-3d-avatars.md); [005: Package models with on-demand code splitting](./005-code-split-model-library.md)
**Related design study:** [Five worldbox background concepts](../notes/003-meshvatar-worldbox-studies.html)

## Summary

Add selectable 3D worldbox backgrounds to the Meshvatar demo and, after the design and API decisions are accepted, to the optional Three.js library entry point. A worldbox is a lightweight scene environment around the avatar: a background color or sky treatment, a ground or platform, a small amount of set dressing, and lighting that makes the avatar readable.

The design study explores five different directions: Daylight Studio, Service Bay, Orbital Dusk, Salt Flats, and Tidal Observatory. These are visual concepts for review; implementation-ready library assets are the next step. Daylight Studio evolves the current neutral stage into the first worldbox and remains the default and fallback until another preset is selected.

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

## Proposed configuration and package API

Add an optional package subpath, `meshvatar/worlds`, next to the existing `meshvatar/models` entry. It should export the built-in worldbox IDs and a loader that imports only the selected preset:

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
}

interface MeshvatarWorldEnvironment {
  readonly id: MeshvatarWorldId;
  readonly background: THREE.Color;
  readonly group: THREE.Group;
  dispose(): void;
}

function loadMeshvatarWorld(
  id: MeshvatarWorldId,
  options?: MeshvatarWorldOptions,
): Promise<MeshvatarWorldEnvironment>;
```

This is a proposal-level API sketch; names may be refined during implementation while preserving the ownership contract. The returned group contains only world-owned lights and geometry. Consumers add it to their own scene and set the scene background from the returned value. `dispose()` releases resources created by that environment and never disposes the caller’s renderer, scene, avatar, or shared resources owned by another instance.

The API should accept `colorScheme: 'system'` by default and use `matchMedia('(prefers-color-scheme: dark)')`. A live system preference change should update the existing environment colors without reloading the geometry module. Explicit `'light'` and `'dark'` values give hosts deterministic control.

The demo should provide a visible worldbox selector separate from the hash input. Under Q1’s recommended approach, the demo URL becomes `?hash=<sha256>&world=<world-id>`. Invalid or unavailable world IDs fall back to `daylight-studio`. The existing selection hash stays unchanged when the worldbox changes.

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

## Implementation sequence

1. Review the five concepts in the linked design study and accept the visual direction for a first built-in set.
2. Finalize Q1 and Q2, then implement the proposed TypeScript API and resource ownership contract.
3. Add the optional `meshvatar/worlds` package entry, per-world dynamic loader map, and generated declarations.
4. Build the five procedural worldbox factories, each with light/dark variants and a stable ID.
5. Add a worldbox selector and `world` URL state to the demo while keeping the hash-to-avatar path independent.
6. Verify screen capture, error fallback, mobile composition, and disposal; measure production output and loading behavior.

## Risks and mitigations

- **World dressing could obscure the avatar.** Keep set dressing behind or beside the character, use clear silhouettes, and compare every world with bright and dark palettes.
- **Several presets could inflate the initial download.** Use one literal dynamic import per world and verify the initial route requests only the selected environment.
- **Appearance updates could make a chosen world look inconsistent.** Define light and dark treatments per preset, changing illumination and background values while retaining the same layout and identifying props.
- **Resource ownership could conflict with host scene management.** Return a separate group and disposal method; never dispose caller-owned scene or renderer resources.

