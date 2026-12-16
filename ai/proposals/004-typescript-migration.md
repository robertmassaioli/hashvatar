# Proposal 004: Migrate Hashvatar to TypeScript

## Open questions

None currently identified. Q1 and Q2 recommendations are accepted. Q3's staged strictness decision is recorded below.

## Decisions recorded

- **Q1 — Migration scope: A accepted.** Convert all maintained JavaScript and JSX, including application and model source, the npm package, pose catalog, and Vite configuration. Keep Markdown, HTML design studies, JSON, and shell scripts in their current formats.
- **Q2 — Package output: A accepted.** Compile the package to ESM JavaScript and generate `.d.ts` declarations from the TypeScript implementation. Export both so JavaScript and TypeScript consumers use the same implementation contract.
- **Q3 — Compiler strictness: begin with B and finish at A.** Start the migration with `strict: true` across the project. Stage `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes` while core domain and catalog types are being established, then enable both before migration completion. The final compiler configuration must include all three checks.

## Status and scope

**Status:** Decisions recorded; ready for implementation planning
**Date:** 2026-12-16  
**Related proposals:** [001: Modular deterministic 3D avatars](./001-modular-3d-avatars.md); [002: Pocket Pal component interfaces and dimensions](./002-component-interfaces.md); [003: Robot poses and camera views](./003-pose-catalog.md)

Hashvatar is currently authored in JavaScript and JSX. The standalone `@hashvatar/hashvatar` package exports a dependency-free JavaScript selector, while the demo, component catalog, Three.js geometry factories, and pose catalog live in the application source. The package does not currently ship TypeScript declarations, so TypeScript consumers do not receive a first-party API contract.

This proposal converts all maintained JavaScript and JSX source to TypeScript and TSX. It preserves current runtime behavior, hash-to-component selections, IDs, dimensions, rendered geometry, and user-facing flows. The work is a language and contract migration; it is not a redesign of the catalog, generator, or viewer.

## Goals

- Convert all maintained `.js` and `.jsx` application and package source to `.ts` and `.tsx`.
- Type the public hash selection API, component recipes, catalog entries, palette IDs, pose data, attachment sockets, and renderer boundaries.
- Ship generated TypeScript declarations from `@hashvatar/hashvatar` alongside its ESM JavaScript.
- Make the app build fail on type errors, and make the library's published type surface verifiable by a consumer.
- Preserve the current hash mapping and the rendered result for every existing component and palette.
- Keep runtime dependencies and browser behavior unchanged; TypeScript remains a development/build tool.

## Non-goals

- Changing the hash derivation algorithm, slot counts, identifier ordering, palette selection, or prepublication version policy from Proposal 001.
- Changing model geometry, component dimensions, interfaces, renderer choice, camera behavior, or mobile support.
- Rewriting the project in a different framework or adding a backend.
- Converting Markdown, static HTML studies, JSON, or shell scripts into TypeScript.
- Adding runtime schema validation for all catalog data unless migration uncovers a specific boundary that cannot be safely expressed or validated with the current checks.
- Adding a general type-safe 3D modeling abstraction or replacing Three.js types.

## Current migration surface

There are 18 maintained JavaScript/JSX files in the current inventory:

| Area | Files | Planned extensions |
| --- | ---: | --- |
| React application and viewers | 7 | `.jsx` → `.tsx`; `.js` → `.ts` |
| Component catalog and Three.js model factories | 8 | `.js` → `.ts` |
| Pose catalog | 1 | `.js` → `.ts` |
| Standalone selector package | 1 | `.js` → `.ts` |
| Vite configuration | 1 | `.js` → `.ts` |

The inventory covers `src/`, `packages/hashvatar/`, and `vite.config.js`. Re-scan maintained files before implementation so any source added after this proposal is included. `scripts/dev-environment.sh`, static HTML, documentation, package JSON, and generated `dist/` output remain in their existing formats.

## Proposed type model

### Hash and recipe types

Use a validated `Sha256Hex` type at the selection boundary. The parser accepts a string, validates exactly 64 hexadecimal characters, normalizes it to lowercase, and returns the branded value. Callers cannot create a trusted branded hash without using the validator or an explicitly unsafe cast.

Represent the ten component slots as a string-literal union: `legs`, `torso`, `arms`, `headShell`, `antennae`, `hairstyle`, `robotEyes`, `nose`, `mouth`, and `ears`. Model a recipe with a named component field per slot and a palette ID. Keep the current runtime result shape `{ components, palette }` unchanged.

Catalog arrays should expose readonly IDs and literal slot keys. Use tuple-length types for known bundled catalog data where that improves author-time checking, but retain runtime validation as the authority for data received from JavaScript, JSON, or a consumer. Runtime validation must continue checking the exact current option counts, unique non-empty IDs, and digest format.

### Model and assembly types

- Define a shared `PocketPalMaterials` type with the eight named material slots used by the geometry factories.
- Type each component factory as accepting those materials and returning a `THREE.Group` with typed `userData` for the component ID, variant index, root anchor, and named sockets.
- Represent socket profile IDs and parent/child roles as literal types so incompatible interfaces are visible during assembly.
- Give each component slot a corresponding identifier type where useful, while keeping IDs open to new catalog entries during prepublication development.
- Type the avatar recipe separately from Three.js scene objects. Hash selection stays pure and does not import Three.js.
- Type renderer callbacks, canvas handles, camera presets, visibility records, and errors at the React/Three.js boundary; keep the existing UI behavior intact.
- Define pose records as readonly data with the coordinate units and semantic pivot names established in Proposal 003.

Prefer direct types around existing functions and data. Avoid introducing a large generic framework around Three.js geometry or React state.

## Build and package proposal

Use a pinned TypeScript development dependency and a root `tsconfig.json` for the app. Configure the app with `strict: true`, `moduleResolution: "Bundler"`, and `jsx: "react-jsx"`. Vite continues to transpile TS/TSX for the browser; a separate `tsc --noEmit` command performs type checking, and the normal production build runs both checks.

Add React type packages required by the current React version. Use Three.js's bundled declarations if they accurately cover the installed version; add `@types/three` only if the installed Three.js package does not provide usable declarations. Pin new type dependencies in the lockfile.

Build the library from `packages/hashvatar/index.ts` into ESM JavaScript and `.d.ts` declarations. Update `packages/hashvatar/package.json` with conditional `types` and `import` exports, plus a top-level `types` fallback if needed by supported consumers. Do not add React or Three.js as library dependencies. Keep the selector importable without the renderer or browser APIs.

The app and package may use separate TypeScript build configurations so the browser app does not emit files while the library emits publishable JavaScript and declarations. Exclude generated output, dependencies, and temporary consumer fixtures from source type checking.

## Migration sequence

1. **Record a behavior baseline:** Capture representative hash-to-recipe outputs, the current build output, and a small reproducible visual sample using the existing catalog. Treat these as migration fixtures, not as a request to freeze prepublication compatibility beyond this migration.
2. **Establish TypeScript tooling:** Add TypeScript and required React declarations, create app and package configs, enable `strict`, and add a type-check command to the build workflow. Keep `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes` staged initially, as recorded in Q3.
3. **Type pure contracts first:** Convert the selector package and pose catalog. Define digest, slot, palette, recipe, and catalog types while keeping the JavaScript-visible function signature and result shape stable.
4. **Type catalog and geometry factories:** Convert model and catalog files. Add types for material slots, group metadata, sockets, anchors, and factory return values. Resolve unchecked catalog indexing without changing selected IDs or component geometry, then enable `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes` across the project and resolve resulting issues before completion.
5. **Convert the React viewer and app:** Rename JSX files to TSX and add prop, ref, callback, state, and event types. Preserve rendering, controls, screenshot behavior, and mobile interaction.
6. **Convert build configuration and docs:** Rename Vite config to TypeScript, update scripts, package exports, README/API examples, and the proposal index. Keep shell scripts and static visual studies unchanged.
7. **Verify the packed package and app:** Type-check, build the app and library, inspect package contents, and compile a minimal TypeScript consumer using only the published package export.

Migration should proceed in small additive commits, with each area compiling before the next is converted. Avoid a giant rename commit that makes behavioral changes hard to review.

## Risks and mitigations

- **A type migration accidentally changes runtime behavior.** Keep runtime algorithms and geometry edits out of scope; compare known recipe fixtures and visual samples before and after conversion.
- **Types drift from published package behavior.** Generate declarations from the package implementation and type-check a consumer against the packed package, rather than maintaining declarations separately.
- **Three.js types do not describe custom `userData` safely.** Define a small local component-group interface and narrow only at the Three.js boundary; do not broadly cast to `any`.
- **Catalog literal types become too rigid during prepublication growth.** Keep slot names and structural contracts strict, but allow new IDs through inferred catalog data and preserve runtime count validation.
- **React or Vite types add unnecessary runtime weight.** Keep all TypeScript and type packages as development dependencies and confirm the production dependency graph does not gain type-only imports at runtime.
- **Strict checks create too much migration churn.** Convert in dependency order, start with `strict`, and stage the two additional compiler checks during conversion; both must be enabled and passing before the migration is complete.
- **Package source imports work in the demo but fail after publishing.** Verify exports from a packed tarball in a separate temporary consumer project, including both JavaScript import and TypeScript type resolution.

## Validation and exit criteria

The migration is ready when:

- No maintained `.js` or `.jsx` source remains in the application, model catalog, pose catalog, standalone library, or Vite configuration.
- The application type-check command and production build both pass from a clean install.
- The final TypeScript configuration enables `strict`, `noUncheckedIndexedAccess`, and `exactOptionalPropertyTypes` for maintained TypeScript source.
- The package emits valid ESM JavaScript and declaration files, and its `exports`/`types` fields resolve correctly for a consumer.
- A minimal JavaScript consumer and a minimal TypeScript consumer can import `selectHashvatar` from a packed package without a separate `@types` dependency.
- TypeScript consumers receive the documented hash input, catalog, slot, and return-value types.
- Known hash fixtures return the same component IDs and palette as before migration.
- The same representative avatars assemble with unchanged component geometry, dimensions, and attachment interfaces.
- The production app contains no TypeScript runtime dependency and retains the existing browser-only runtime architecture.
