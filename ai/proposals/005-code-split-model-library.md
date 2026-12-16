# Proposal 005: Package models with on-demand code splitting

## Open questions

### Q1 — How should model loading be packaged?

**Example:** A consumer that only calls `selectHashvatar()` should not load Three.js or any model code. A consumer that uses the built-in Pocket Pal models should be able to import the model API explicitly.

- **A. One package with a separate `./models` subpath.** Keep the pure selector at `@hashvatar/hashvatar`; expose model metadata and asynchronous loading at `@hashvatar/hashvatar/models`. Make Three.js an optional peer dependency required only by the models subpath.
- **B. Two packages.** Keep `@hashvatar/hashvatar` pure and publish model factories separately, for example `@hashvatar/pocket-pal-models`, which depends on Three.js.
- **Recommended: A.** It preserves the current package and keeps the hash selector lightweight. The subpath makes the Three.js boundary explicit, while an optional peer dependency avoids requiring Three.js for selector-only consumers. Revisit a separate package if more avatar styles need independent release cycles.

### Q2 — What should one lazy-loaded module contain?

**Example:** A selected recipe includes `legs-04`, `torso-12`, and `head-shell-03`; the browser fetches code for those models and shared helpers.

- **A. One module per component group.** Loading `legs-04` also downloads code for every leg option.
- **B. One module per component ID.** Loading `legs-04` downloads that model, while the other leg variants remain unfetched.
- **C. One optimized GLB file per component ID.** Fetch model data instead of procedural geometry code, with a loader and decoding step.
- **Recommended: B for the first implementation.** The current models are TypeScript factories, so separating each ID into its own module gives useful runtime granularity without adding a GLB export pipeline. Keep shared geometry helpers in separately imported modules. Benchmark B against C before adopting a binary asset pipeline.

### Q3 — What should the asynchronous model API return?

**Example:** After hash selection, a caller requests the chosen Pocket Pal model modules and assembles them into its own Three.js scene.

- **A. Return selected factories.** `loadHashvatarModels(selection)` resolves a typed map of component IDs to model factories; the caller owns materials, scene composition, and renderer lifecycle.
- **B. Return a complete Three.js group.** `createHashvatarAvatar(selection, options)` loads the selected modules and assembles the scene in one call.
- **Recommended: A as the core API.** It makes the library useful in different Three.js scenes and keeps material and rendering choices with the caller. A convenience group builder can be added later without replacing the lower-level contract.

### Q4 — Should the model catalog be open to caller-provided IDs?

**Example:** The generic selector can choose IDs from a caller's own catalog, while the bundled loader only knows the built-in Pocket Pal component IDs.

- **A. Load only bundled IDs.** The loader validates every selected ID against the built-in manifest and rejects unknown IDs with a clear error.
- **B. Accept caller-supplied module loaders.** Consumers can extend or replace the bundled catalog with their own dynamic imports.
- **Recommended: A for the first release.** It keeps package contents, types, and split boundaries predictable. Preserve `selectHashvatar()` as the generic API; add a typed custom-loader extension point if real consumers need it.

## Status and scope

**Status:** Proposed
**Date:** 2026-12-16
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
    shared/
      geometry.js
      materials.js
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

The library does not instantiate materials globally. Factories continue accepting a caller-owned `PocketPalMaterials` object and returning typed component groups with the existing anchors and sockets. This lets a renderer reuse one palette material set across all selected components. Importing the pure selector alone must not evaluate `three` or any model factory.

## Granularity and shared code

Split the current multi-variant factory files so each public component ID has one importable implementation module. Keep common geometry constructors, socket helpers, and material types in shared modules. Every selected component module imports the helpers it needs; the browser module loader or bundler resolves shared dependencies once.

Avoid a runtime expression such as `import('./parts/' + id)`: bundlers cannot reliably enumerate arbitrary paths, and it can create a large context chunk. Use explicit, generated loader entries or a generated manifest with literal `import()` targets. A build-time generator may write the repetitive ID map, but generated source must be deterministic, reviewable, and checked against the component manifest.

The expected cold request set is the model loader/manifest, shared helpers, Three.js if not already present, and the ten selected component modules. A subsequent hash that reuses some of those IDs should fetch only previously unused component modules. A full catalog view is an intentional exception: opening it can request each model module as the viewer needs it.

## Demo behavior

- The main avatar view resolves the hash synchronously, requests the chosen models, then assembles only after all required factories are available.
- Show loading progress and a useful error if any selected module fails. Never display an incomplete avatar as successfully built.
- If the hash changes while imports are pending, allow module downloads to finish into cache but discard the stale assembly result; only the latest requested selection may replace the scene.
- Keep model modules cached by the ESM runtime. If instantiated Three.js groups or geometries need a separate cache, add it only after measuring memory and disposal behavior; module caching alone should be the initial policy.
- The parts reference is allowed to load all 119 models because its stated purpose is to preview all of them. It should request those modules only after the user opens that tab and should render them incrementally.
- Pose and icon previews for the same recipe reuse the loaded modules while creating their own scene objects. They should not trigger duplicate network transfers for a module already imported.

## Build and package changes

1. Move the typed model primitives, component metadata, and factories from `src/models` into `packages/hashvatar/src/models` without changing geometry.
2. Split each variant into a per-ID module and extract shared helpers. Generate the static loader map and manifest from one source of component IDs.
3. Build the package with preserved ESM module files and declarations. Ensure dynamic imports remain separate package files in both local output and the packed tarball.
4. Add `./models` conditional exports while keeping the existing `.` selector export independent. Keep React out of the package; make Three.js an optional peer dependency for the models subpath.
5. Update the demo imports so its main avatar flow uses the lazy loader. Move full catalog imports behind the parts-tab boundary.
6. Document browser bundler support, peer dependency installation, loader result types, and that a build may publish all chunks while the browser fetches only requested chunks.

## Performance and measurement

Do not set a transfer-size budget before measuring. Record separately:

- Selector-only package entry size and imports when a consumer uses only `selectHashvatar()`.
- Initial browser transfer before the user requests model modules.
- Cold transfer and module evaluation for one selected avatar.
- Additional transfer when a second hash selects a mixture of cached and new models.
- Full catalog transfer and incremental preview time after opening the parts reference.

Use a production build and a browser network trace with cache disabled, then repeat with a warm cache. Record compressed bytes, request count, module evaluation time, model construction time, and the number of component factories requested for representative hashes. Confirm a normal avatar loads ten selected model modules rather than all 119. Use the results to decide whether module consolidation or a GLB pipeline is warranted.

## Migration sequence

1. Record representative selection and rendered-avatar baselines from the current demo.
2. Create the separate model manifest and loader contract while leaving the root selector unchanged.
3. Move the model source into the package and split the variants into per-ID modules with shared geometry helpers.
4. Configure package build output and conditional exports; inspect the built module graph and packed tarball.
5. Migrate the demo avatar path to asynchronous package loading, with loading, stale-request, and failure states.
6. Make the parts reference lazy and incremental; ensure icons and pose previews reuse loaded modules.
7. Measure selector-only, cold, warm, and full-catalog transfers and update the package documentation.

## Validation and exit criteria

The implementation is ready when:

- `selectHashvatar()` remains synchronous and importable without evaluating Three.js or any model module.
- The model subpath exposes typed catalog metadata and an asynchronous typed loader.
- A normal selected recipe imports exactly one module for each selected component ID, plus shared dependencies, and does not fetch alternate IDs.
- Two hashes with overlapping IDs reuse previously imported modules without duplicate downloads.
- Every bundled catalog ID resolves to one factory module, and every factory preserves its existing model ID, dimensions, anchors, sockets, and materials.
- Model-load failure and rapid hash changes never publish a partial or stale avatar as current.
- The demo's initial avatar flow uses the package loader; the complete parts catalog is fetched only after its tab is opened.
- The packed npm package includes all declared import targets and declarations, and a minimal selector-only and model-API consumer can resolve the appropriate package entries.
- Production network measurements show the cold browser request fetches the selected components rather than all 119 models; selector-only usage does not fetch Three.js or model modules.
- Existing recipe fixtures, component reference IDs, and representative rendered avatars remain unchanged.
