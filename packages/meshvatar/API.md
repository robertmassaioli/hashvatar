# Meshvatar selection API

`meshvatar` selects component IDs from a SHA-256 digest without browser APIs, DOM access, Three.js, or runtime dependencies. The package is implemented in TypeScript and publishes ESM JavaScript plus generated declarations.

## TypeScript

```ts
import {
  parseSha256Hex,
  selectMeshvatar,
  type MeshvatarCatalog,
} from 'meshvatar';

const ids = (prefix: string, count: number): string[] =>
  Array.from({ length: count }, (_, index) => `${prefix}-${String(index + 1).padStart(2, '0')}`);

const catalog: MeshvatarCatalog = {
  slots: {
    legs: ids('legs', 11),
    torso: ids('torso', 14),
    arms: ids('arms', 11),
    headShell: ids('head-shell', 15),
    antennae: ids('antennae', 11),
    hairstyle: ids('hairstyle', 15),
    robotEyes: ids('robot-eyes', 11),
    nose: ids('nose', 9),
    mouth: ids('mouth', 11),
    ears: ids('ears', 11),
  },
  palettes: ids('palette', 8),
};

const digest = parseSha256Hex('ac798d0faa3c383e0515e0130c94e010c592b552ab40f638041f1553fb66d2c5');
const selection = selectMeshvatar(digest, catalog);
// selection: MeshvatarSelection
// selection.components.legs and selection.palette are strings from catalog.
```

`parseSha256Hex(value: string): Sha256Hex` validates exactly 64 hexadecimal characters, accepts either case, and returns a branded, lowercase value. `selectMeshvatar` accepts a string for JavaScript compatibility and performs the same validation itself.

The exported types are `Sha256Hex`, `MeshvatarSlot`, `MeshvatarCatalog`, `MeshvatarComponents`, and `MeshvatarSelection`. The function returns `{ components, palette }`; `components` maps each of the ten slot names to an ID from the corresponding supplied array, and `palette` is an ID from `catalog.palettes`.

## Built-in 3D models

Install Three.js when using the optional model subpath:

```sh
npm install three
```

The root entry does not import Three.js or model code. Import built-in models explicitly:

```ts
import { selectMeshvatar } from 'meshvatar';
import {
  createMeshvatarAvatar,
  loadMeshvatarModels,
  type MeshvatarAvatarInstance,
} from 'meshvatar/models';

const selection = selectMeshvatar(hash, catalog);

// Simple integration: library loads the selected models and assembles one group.
const avatar: MeshvatarAvatarInstance = await createMeshvatarAvatar(selection);
scene.add(avatar.group);
// Call after removing the avatar from the scene.
avatar.dispose();
```

For custom materials, anchors, or scene composition, use the lower-level loader:

```ts
import { loadMeshvatarModels } from 'meshvatar/models';

const models = await loadMeshvatarModels(selection);
const materials = makeMaterials(selection.palette);
const legs = models.legs(materials);
scene.add(legs);
```

The loader accepts only bundled Meshvatar IDs and rejects unknown IDs. It uses literal dynamic imports for each component ID; repeated imports are served from the ESM module cache. Shared design modules are fetched only when their selected component modules are requested. The metadata catalog at `MESHVATAR_MODEL_CATALOG` can be imported to inspect IDs without importing Three.js model geometry. The model entry exports `ModelSlotId`, `MeshvatarModelFactory`, `LoadedMeshvatarModels`, `ComponentGroup`, and `MeshvatarMaterials` types.

`createMeshvatarAvatar` returns `{ group: THREE.Group, dispose(): void }`. Its disposal method releases per-instance geometries and palette materials while retaining module-level shared geometries for later avatar instances.

## Input and catalog

The catalog must provide ID arrays with these exact lengths: `legs` 11, `torso` 14, `arms` 11, `headShell` 15, `antennae` 11, `hairstyle` 15, `robotEyes` 11, `nose` 9, `mouth` 11, `ears` 11, and `palettes` 8. Each ID must be a unique, non-empty string within its array. The catalog owns the IDs; this package defines no component or palette asset IDs. Head shell, antennae, and face details are independently selectable.

Invalid digest type throws `TypeError`; a string that is not exactly 64 hexadecimal characters throws `RangeError`. Missing, incorrectly sized, or malformed catalog arrays throw `TypeError` with the relevant field in the message.

## Determinism

Selections are synchronous and deterministic. The digest is canonicalized to lowercase. Each slot uses a separate domain label (`slot:<name>`), and palette selection uses `palette`, so changing the count or order of IDs in one slot does not change the selected index in another slot. Within a slot, array order defines the mapping from selected index to ID, so reordering that array can change its selected ID. The derivation is a stable, non-cryptographic 32-bit mixer; it is intended for deterministic variety, not security or proof of randomness. Slot definitions may change during the pre-publication POC; after publication, names, counts, and ordering become part of the stable selection contract.

## Illustrative result

Using fixture labels `legs-01` through `legs-11`, `torso-01` through `torso-14`, `arms-01` through `arms-11`, `head-shell-01` through `head-shell-15`, `antennae-01` through `antennae-11`, `hairstyle-01` through `hairstyle-15`, `robot-eyes-01` through `robot-eyes-11`, `nose-01` through `nose-09`, `mouth-01` through `mouth-11`, `ears-01` through `ears-11`, and `palette-01` through `palette-08`, digest `ac798d0faa3c383e0515e0130c94e010c592b552ab40f638041f1553fb66d2c5` selects:

```ts
{
  components: {
    legs: 'legs-08',
    torso: 'torso-10',
    arms: 'arms-10',
    headShell: 'head-shell-15',
    antennae: 'antennae-09',
    hairstyle: 'hairstyle-02',
    robotEyes: 'robot-eyes-08',
    nose: 'nose-02',
    mouth: 'mouth-08',
    ears: 'ears-10',
  },
  palette: 'palette-03',
}
```

## Worldbox environments

The `meshvatar/worlds` entry exports `MESHVATAR_WORLD_IDS`,
`isMeshvatarWorldId()`, and `loadMeshvatarWorld()`. The loader dynamically imports
only the requested environment:

```ts
import { loadMeshvatarWorld, type MeshvatarWorldId } from 'meshvatar/worlds';

const worldId: MeshvatarWorldId = 'tidal-observatory';
const world = await loadMeshvatarWorld(worldId, {
  colorScheme: 'system',
  onColorSchemeChange: () => renderer.render(scene, camera),
});
scene.background = world.background;
scene.add(world.group);

// Explicitly switch the active environment palette when needed.
world.setColorScheme('dark');

scene.remove(world.group);
world.dispose();
```

The five bundled IDs are `daylight-studio`, `service-bay`, `orbital-dusk`,
`salt-flats`, and `tidal-observatory`. The default color scheme is `system`:
in browsers it follows `prefers-color-scheme` and updates the returned
background and environment materials live. It defaults to light when loaded
outside a browser. Explicit `light` or `dark` values remain fixed until
`setColorScheme()` is called.

`MeshvatarWorldEnvironment` owns only its group geometry, materials, lights,
and system-preference listener. Add the group to your own scene and assign its
background color there. Remove the group before calling `dispose()`; the method
does not dispose the caller's scene, renderer, or avatar. Custom worlds remain
the caller's responsibility using the low-level Three.js scene API.
