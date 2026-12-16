# Proposal 005: Package models with on-demand code splitting

## Open questions

None currently identified. Q1–Q4 have been resolved as recorded below.

## Decisions recorded

- **Q1 — A accepted: one package with a `./models` subpath.** Keep the selector at `@hashvatar/hashvatar` and expose model metadata and async loading at `@hashvatar/hashvatar/models`. Three.js is an optional peer dependency used only by the model subpath.
- **Q2 — B accepted: one lazy module per component ID.** Load only the selected part modules and shared helpers, leaving other component variants unfetched.
- **Q3 — A accepted, with a convenience helper as well.** Keep `loadHashvatarModels(selection)` as the lower-level API returning selected factories. Also provide `createHashvatarAvatar(selection)` for consumers who want a simple integration: it loads the selected factories, creates palette materials, assembles the avatar group, and returns a `HashvatarAvatarInstance`. Both APIs use the same per-ID dynamic imports.
- **Q4 — A accepted: load bundled IDs only.** Validate selections against the bundled manifest and report unknown IDs clearly. Keep the pure selector generic so consumers can build custom loaders separately.

The simple integration path should look like:

```ts
const avatar = await createHashvatarAvatar(selection);
scene.add(avatar.group);

// When removing the avatar, release resources owned by this instance.
avatar.dispose();
```

The helper result has this public shape:

```ts
interface HashvatarAvatarInstance {
  group: THREE.Group;
  dispose(): void;
}
```

`dispose()` must release instance-owned resources without disposing shared module-level geometry that other avatar instances may use.

## Status and scope

**Status:** Implemented
**Date:** 2026-12-17
**Related proposals:** [001: Modular deterministic 3D avatars](./001-modular-3d-avatars.md); [002: Pocket Pal component interfaces and dimensions](./002-component-interfaces.md); [004: TypeScript migration](./004-typescript-migration.md)

## Summary

Move the Pocket Pal model factories into the published Hashvatar library while preserving the selector-only API as a small, dependency-free entry point. Use dynamic imports so a browser loads only the model modules selected for the current avatar, plus shared helpers and the Three.js runtime already used by the application.

The package archive and deployed site may contain the complete model library. That does not require the browser to download every model when it opens the site: the model loader resolves the hash first, then imports only the selected component modules. This is runtime code splitting and lazy loading; tree shaking remains useful for statically unused exports, but cannot remove variants that may be chosen dynamically.

## Context

The reusable package at `packages/hashvatar` currently contains the pure selector and publishes ESM JavaScript with declarations. The demo's Three.js model factories and catalog live under `src/models`. Its component catalog statically imports every factory, which is appropriate for the full parts reference but makes the model implementation part of the demo's initial module graph.

The current Pocket Pal selection includes ten independently chosen component IDs: legs, torso, arms, head shell, antennae, hairstyle, robot eyes, nose, mouth, and ears. The bundled model library has 119 component models across those slots. A runtime-selected avatar needs ten model modules, not all 119.

## Goals

- Ship all built-in Pocket Pal model factories and their typed metadata with the Hashvatar npm package.
- Keep `selectHashvatar()` synchronous, dependency-free, and free of Three.js imports.
- Let consumers load only the models selected by a recipe through dynamic `import()` calls.
- Make shared model helpers and Three.js resolve once rather than being copied into every model module.
- Preserve the existing component IDs, dimensions, sockets, materials, and assembled results during the move.
- Update the demo to use the package loader for avatars and request the full catalog only when the parts reference needs it.
- Document cold-load, cached-load, and failure behavior for browser consumers.

## Non-goals

- Changing the hash-selection algorithm, slot counts, IDs, or palette mapping.
- Reauthoring or redesigning the existing Pocket Pal geometry.
- Requiring a backend, model registry service, or runtime asset server.
- Shipping preassembled avatars or storing combinations in the package.
- Introducing GLB export, Draco compression, or a general asset conversion pipeline in the first implementation.
- Guaranteeing every consumer bundler uses identical chunk boundaries; the package exposes stable modules and static dynamic-import targets for supported ESM tooling.

## Proposed package structure

Keep the pure selector at the package root and add a dedicated model entry point:

```text
@hashvatar/hashvatar
  selectHashvatar()
  parseSha256Hex()

@hashvatar/hashvatar/models
  POCKET_PAL_MODEL_CATALOG   # IDs, slot counts, and lightweight metadata only
  loadHashvatarModels()      # asynchronous, selection-aware imports
  createHashvatarAvatar()    # asynchronous convenience assembly helper
  HashvatarAvatarInstance   # assembled group and cleanup method
  HashvatarModelFactory     # TypeScript factory type
```

The root export must not import or re-export the model subpath. Its generated declarations and ESM output must remain free of Three.js references. The model subpath may import Three.js at runtime and should declare Three.js as an optional peer dependency. A consumer using the model API installs the compatible Three.js peer; a selector-only consumer does not need it.

The published package should retain the source module boundaries in `dist`, for example:

```text
dist/
  index.js
  index.d.ts
  models/
    index.js
    catalog.js
    load-models.js
    runtime.js
    generated/
      legs-01.js
      ...
    parts/
      legs/legs-01.js
      legs/legs-02.js
      ...
      torso/torso-01.js
      ...
```

Export the public model API with a conditional `./models` package export. Keep individual part modules internal to the package so model IDs can evolve under the existing prepublication policy. `files` must include every dynamic target and its declarations in the npm tarball. Do not flatten all factories into one generated `index.js`.

## Catalog and loading API

The model catalog is a small manifest containing the bundled IDs, slot membership, and any metadata required to check a recipe. It must not statically import component factories or Three.js. Use it to validate a selection before beginning model imports.

The model loader uses a static ID-to-loader table so bundlers can discover every split target at build time:

```ts
const loaders = {
  'legs-01': () => import('./parts/legs/legs-01'),
  'legs-02': () => import('./parts/legs/legs-02'),
  // Remaining built-in component IDs.
};

const loaded = await loadHashvatarModels(selection);
const legs = loaded.legs.create(materials);
```

`loadHashvatarModels(selection)` resolves to a typed record with one factory for each selected slot. It starts the ten selected imports concurrently and does not import alternate models in those slots. Repeated imports use the platform or bundler module cache. Palette selection remains lightweight data and does not require a model module.

The lower-level library API does not instantiate materials globally: `loadHashvatarModels()` returns factories that accept a caller-owned `PocketPalMaterials` object and return typed component groups with the existing anchors and sockets. This lets a renderer reuse one palette material set across all selected components.

For simpler integrations, `createHashvatarAvatar(selection)` wraps that same loader, creates the selected palette materials, assembles the selected groups under one root `THREE.Group`, and returns a `HashvatarAvatarInstance` containing the group and a `dispose()` method. The helper owns and disposes resources it creates, while shared module-level geometry remains reusable. Callers can continue using the factory API when they need custom materials or scene composition. Importing the pure selector alone must not evaluate `three` or any model factory.

## Granularity and shared code

Give each public component ID one importable implementation module and one serialized geometry payload. Keep the canonical procedural design source in the repository and generate payloads at package build time. A small runtime helper reconstructs the selected payload and applies palette materials; it is shared across component modules. This avoids bundling the whole design family when only one ID is selected.

Avoid a runtime expression such as `import('./parts/' + id)`: bundlers cannot reliably enumerate arbitrary paths, and it can create a large context chunk. Use explicit, generated loader entries or a generated manifest with literal `import()` targets. A build-time generator may write the repetitive ID map, but generated source must be deterministic, reviewable, and checked against the component manifest.

The expected cold request set is the model loader/manifest, shared helper, Three.js if not already present, and the ten selected component payloads. A subsequent hash that reuses some of those IDs should fetch only previously unused payloads. A full catalog view is an intentional exception: opening it requests every model as the viewer needs it.

## Demo behavior

- The main avatar view resolves the hash synchronously, requests the chosen models, then assembles only after all required factories are available.
- Show loading progress and a useful error if any selected module fails. Never display an incomplete avatar as successfully built.
- If the hash changes while imports are pending, allow module downloads to finish into cache but discard the stale assembly result; only the latest requested selection may replace the scene.
- Keep model modules cached by the ESM runtime. If instantiated Three.js groups or geometries need a separate cache, add it only after measuring memory and disposal behavior; module caching alone should be the initial policy.
- The parts reference is allowed to load all 119 models because its stated purpose is to preview all of them. It should request those modules only after the user opens that tab and should render them incrementally.
- Pose and icon previews for the same recipe reuse the loaded modules while creating their own scene objects. They should not trigger duplicate network transfers for a module already imported.

## Build and package changes

1. Keep `src/models` as the canonical editable procedural design source and synchronize it into the package build input.
2. Instantiate each factory during the package build and serialize each component ID's geometry to its own payload. Convert geometry to buffer geometry before serialization so custom vertex edits survive `ObjectLoader` reconstruction.
3. Generate the static per-ID loader map and manifest from the same catalog, then build the package with preserved ESM files and declarations.
4. Add `./models` conditional exports while keeping the existing `.` selector export independent. Keep React out of the package; make Three.js an optional peer dependency for the models subpath.
5. Update the demo imports so its main avatar flow uses the lazy loader. Move full catalog imports behind the parts-tab boundary.
6. Document browser bundler support, peer dependency installation, both factory and convenience-helper result types, and that a build may publish all chunks while the browser fetches only requested chunks.

## Performance and measurement

Do not set a transfer-size budget before measuring. Record separately:

- Selector-only package entry size and imports when a consumer uses only `selectHashvatar()`.
- Initial browser transfer before the user requests model modules.
- Cold transfer and module evaluation for one selected avatar.
- Additional transfer when a second hash selects a mixture of cached and new models.
- Full catalog transfer and incremental preview time after opening the parts reference.

Use a production build and a browser network trace with cache disabled, then repeat with a warm cache. Record compressed bytes, request count, module evaluation time, model construction time, and the number of component factories requested for representative hashes. Confirm a normal avatar loads ten selected model modules rather than all 119. Use the results to decide whether module consolidation or a GLB pipeline is warranted.

### Production-build measurements (2026-12-17)

The production JavaScript entry is 944.80 kB minified (251.38 kB gzip), including the demo and shared runtime. Each component ID has its own dynamically imported geometry payload. Across the full library, individual component payloads range from 3.32 kB to 265.18 kB gzip. For one representative hash, the ten selected payloads total about 581.84 kB gzip. These are Vite build-artifact compressed sizes, not a captured browser transfer trace.

`npm pack --dry-run` reports about 7.2 MB compressed and 106.0 MB unpacked across 490 files. The npm archive includes all built-in models; browser loading remains selection-based. Browser network transfer and module-evaluation timings have not yet been captured, so real-world request and startup measurements remain follow-up work.

## Migration sequence

1. Record representative selection and rendered-avatar baselines from the current demo.
2. Create the separate model manifest and loader contract while leaving the root selector unchanged.
3. Move the model source into the package and split the variants into per-ID modules with shared geometry helpers.
4. Configure package build output and conditional exports; inspect the built module graph and packed tarball.
5. Migrate the demo avatar path to asynchronous package loading, with loading, stale-request, and failure states.
6. Make the parts reference lazy and incremental; ensure icons and pose previews reuse loaded modules.
7. Measure selector-only, cold, warm, and full-catalog transfers and update the package documentation.

## Implementation record

The package now publishes a selector-only root and an optional `./models` entry with typed ID metadata, literal per-ID dynamic imports, a factory loader, and the assembled-avatar helper. The demo consumes the package for its main avatar and defers the parts catalog, icon, pose, and random-avatar views until their tabs are opened. Three.js remains an optional model-subpath peer dependency. Build-time generation turns canonical design sources into distinct per-ID geometry payloads, so importing one ID does not import its sibling designs. `npm test`, the production build, browser tab checks, and an npm pack dry run pass. Build artifact sizes are recorded above; browser network and timing measurements remain to be captured.

## Validation and exit criteria

The implementation is ready when:

- `selectHashvatar()` remains synchronous and importable without evaluating Three.js or any model module.
- The model subpath exposes typed catalog metadata and an asynchronous typed loader.
- The model subpath exposes both the selected-factory loader and the assembled-avatar convenience helper; the helper applies the selected palette and provides instance cleanup.
- A normal selected recipe imports exactly one module for each selected component ID, plus shared dependencies, and does not fetch alternate IDs.
- Two hashes with overlapping IDs reuse previously imported modules without duplicate downloads.
- Every bundled catalog ID resolves to one factory module, and every factory preserves its existing model ID, dimensions, anchors, sockets, and materials.
- Model-load failure and rapid hash changes never publish a partial or stale avatar as current.
- The demo's initial avatar flow uses the package loader; the complete parts catalog is fetched only after its tab is opened.
- The packed npm package includes all declared import targets and declarations, and a minimal selector-only and model-API consumer can resolve the appropriate package entries.
- Production network measurements show the cold browser request fetches the selected components rather than all 119 models; selector-only usage does not fetch Three.js or model modules.
- Existing recipe fixtures, component reference IDs, and representative rendered avatars remain unchanged.
