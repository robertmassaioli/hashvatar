# Proposal 001: Modular deterministic 3D avatars

## Open questions

None currently identified. Q1–Q3 and Q5–Q13 are resolved for the POC; Q4 is superseded by Proposal 002. Their outcomes are recorded below, with original question numbers preserved for traceability.

**Status:** POC decisions recorded

**Date:** 2026-12-14

**Next step:** Proceed with the proof-of-concept using the decisions recorded below and the dimensional interface in Proposal 002.

## Summary

Build a browser-only generator that accepts a hash and deterministically assembles a full-body 3D avatar from reusable modular assets. The same hash and published generator version should recreate the same avatar; prepublication development builds may change. A user should be able to inspect the avatar in a 3D viewer and save a 2D screenshot, without a backend.

The proof of concept will create and ship the complete initial asset library, component manifest, and frontend assembly/rendering code needed to represent at least one million component combinations. It will not store a million prebuilt avatars: it will combine a modest library of compatible parts at runtime.

## Context and problem

Hashvatar is intended to provide a RoboHash-like mapping from an input hash to a repeatable identity, with the result represented as an actual, viewable 3D avatar. A fixed set of carefully designed parts can produce a large combination space while keeping generation local, fast, and independent of a service or account.

The avatar is full-bodied. Its legs, torso, and arms are selected independently. Its face is assembled from a shared head plus selectable hairstyle, robot-eye design, nose, mouth, and ear designs. Color palettes add more variation.

## Goals

- Accept a hash and deterministically choose the avatar's components and colors.
- Create a complete initial library of compatible 3D parts and the metadata needed to assemble them.
- Support at least one million possible component combinations.
- Assemble and render avatars efficiently in a browser with no backend requirement.
- Let users orbit and zoom a 3D camera around the avatar.
- Let users save a 2D screenshot of the current avatar view.
- Keep each published component catalog and hash mapping versioned so outputs can be reproduced; prepublication development changes may break earlier results.

## Non-goals for the proof of concept

- A backend, account system, avatar database, or hosted generation API.
- A million individually authored or stored model files.
- Animation, clothing simulation, multiplayer, or social features.
- Photorealistic humans or likeness generation.
- User-authored component editing or a general-purpose 3D modeling tool.
- Guaranteed unique-looking results for every distinct input hash. Different selections may still look similar.
- Downloadable or editable 3D model export such as GLB in the first POC; revisit this after the viewer and screenshot experience are working.

## Proposed proof-of-concept scope

### Component library

Use the Pocket Pal direction from [visual direction 14](../notes/001-avatar-style-directions.html) as the first art direction: rounded collectible robot forms, glossy enamel, smoked-glass face details, and bright accent colors. This resolves Q1 for the POC; it does not rule out exploring other styles later. Start with the following component counts; they are a starting target, not a ceiling (Q5):

| Component group | Initial choices |
| --- | ---: |
| Legs | 8 |
| Torso | 8 |
| Arms | 8 |
| Head shells | 8 |
| Antenna sets | 8 |
| Hairstyles | 12 |
| Robot-eye designs | 8 |
| Noses | 6 |
| Mouths | 8 |
| Ears | 8 |
| Color palettes | 8 |

This produces **9,663,676,416** selection tuples before considering camera angle or any additional color variation:

`8 × 8 × 8 × 8 × 8 × 12 × 8 × 6 × 8 × 8 × 8 = 9,663,676,416`

Excluding palettes, the proposed geometry groups alone yield 1,207,959,552 selection tuples. The count is theoretical and does not mean every tuple will be equally attractive or visually distinguishable. The initial 64-choice catalog has been expanded to 82 selectable choices, including eight head shells and eight separate antenna sets, while keeping their shared attachment datums. Proposal 002 defines the common dimensions, allowed size ranges, and attachment interfaces that keep these choices compatible; visual coverage is addressed in Q9.

Each part should include a stable identifier, geometry/material reference, attachment transform or named socket, bounds, and any compatibility constraints. The initial scope should prefer parts that follow Proposal 002's common attachment and proportion conventions and can be freely combined, to avoid multiplying asset counts for special-case matches. A shared animation rig is not required for static assembly. For the paired groups named in Q3, one selection describes both sides for the first POC; this can be revisited before the full catalog. Count only valid, reachable recipes toward the million-combination goal.

### Deterministic assembly

Treat the supplied 64-character hexadecimal SHA-256 digest as the identity seed (Q2 is resolved). Normalize hex letter case before processing; reject values that do not match the digest contract. A UUID is an identifier format, not a hash encoding. If a caller starts with a UUID, it can hash the canonical UUID text with SHA-256 and pass that digest; a UUID-native input mode can be considered later if callers need it. A versioned, deterministic mapping derives a selection for each component group and one palette per avatar (Q11). Each group uses a distinct domain label (for example, `legs`, `torso`, and `eyes`) to avoid dependence on the order in which groups are selected. Domain separation alone does not preserve choices when a group’s options or ordering change. During prepublication development, breaking changes to mappings, assets, and manifests are allowed and no cross-build compatibility is promised. The first published release freezes its mapping, manifest, and referenced assets as version `v1`; each later published change that alters an existing hash's recipe or avatar content must use a new version. Keep the published version's required static artifacts together so that a `(generator version, hash)` pair identifies reproducible content. This does not promise pixel-identical rendering across browsers or GPUs.

The browser should construct the avatar by loading or instantiating the selected reusable geometries, applying transforms and materials, and composing one scene. No per-avatar generation service or server-side computation is needed. Loading uncached reusable assets may still require static-file network requests. Geometry and materials should be shared where possible, and the static asset set should be loaded locally or served as ordinary static files.

### Browser experience

- A 3D canvas displays the assembled full-body avatar.
- Camera controls support orbit and zoom; a reset action returns to the default view.
- The layout and camera controls work on desktop and mobile browsers; mobile users can orbit and zoom with touch input.
- A hash input or programmatic API updates the avatar deterministically (input contract in Q2).
- A screenshot action saves the current canvas view as a PNG once the selected parts have loaded and rendered.
- Loading and failure states are visible. If the input changes while assets are loading, the latest requested hash must win; an older request must not replace its avatar. Missing or failed assets must not silently produce a partial avatar or a successful screenshot.
- Rendering and screenshot generation happen on-device. Hosting, if added, can be static and is not part of generation.

## Proposed architecture

1. **Asset source:** Create original reusable source meshes and palette/material data. Keep editable source assets and exported runtime assets in the repository.
2. **Build-time asset pipeline:** Validate component IDs, attachment points, bounds, materials, and manifest references; export optimized browser-ready assets and a manifest. This runs during development/build, not per request.
3. **Pure generator:** A small frontend module maps `(hash, generator version, manifest)` to a typed avatar recipe: selected component IDs and palette.
4. **Scene assembler:** Use Three.js to load/instantiate the chosen parts and assemble the scene. Keep selection logic separate from Three.js so it can be tested and reused independently.
5. **Viewer and screenshot:** A browser UI hosts the renderer and camera controls; PNG capture uses the rendered canvas.

**Provisional asset format recommendation:** use glTF/GLB for authored meshes and a JSON manifest for IDs, sockets, colors, and constraints. Benchmark whether to retain separate meshes or merge selected geometry/materials at runtime. Use Three.js with its `GLTFLoader` for the viewer, and verify assembly, load behavior, and screenshot capture in the supported desktop and mobile browsers (Q7). Keep the frontend as a static application with no runtime backend dependency. Use Proposal 002 for the common dimensional interface and allowed size ranges. Downloadable model export is out of scope for the first POC per Q6, but can be revisited later.

## Performance measurement

Do not adopt numeric performance budgets before measuring a representative implementation. First benchmark the generator and scene-assembly logic, then use the results to decide whether optimization is warranted and what targets should be set.

The initial benchmark should:

- Measure hash-to-recipe selection separately from warm scene assembly after the selected assets are loaded and decoded.
- Record cold asset download/decode and the size of the initial and complete runtime asset sets separately from CPU assembly time.
- Capture frame rate and screenshot completion for representative assembled avatars.
- Run against current desktop Chrome, Firefox, and Safari, plus current mobile Safari and Chrome, as required by Q7.
- Use a reproducible set of at least 100 hashes and representative avatars. Record device model, browser version, viewport, device pixel ratio, cache state, and timing boundaries; include a mid-range desktop and representative iOS and Android phones.
- Report per-run results and summary percentiles so unusually slow cases are visible.

Use that baseline to decide whether users need an optimization pass. If improvements are needed, identify the measured bottleneck first, then set numeric budgets and rerun the same benchmark. Keep deterministic selection, complete assembly, usable camera controls, and screenshot output as functional requirements regardless of timing.

## Milestones

1. **Lock the visual and technical direction:** Q1–Q3 and Q5–Q13 are resolved for the POC; use Proposal 002 for Q4's dimensional and compatibility contract.
2. **Prove assembly:** create a small representative set of body and face parts, verify attachment rules, deterministic selection, desktop/mobile touch camera controls, and PNG capture in a browser spike.
3. **Build the complete POC asset set:** create the agreed components and palettes, then validate every asset and manifest reference automatically. Review the reproducible visual coverage agreed under Q9. Exhaustive visual inspection of over 113 million tuples is not a practical exit criterion; sampling leaves residual combination risk.
4. **Implement the frontend generator:** connect hash-to-recipe selection, asset loading, scene assembly, camera controls, and screenshot download.
5. **Benchmark and tune:** measure deterministic selection, warm assembly, cold loading, frame rate, and screenshot output on desktop and mobile; decide from the baseline whether an optimization pass is needed.

## Validation and exit criteria

The proof of concept is ready when:

- The documented choice counts yield at least 1,000,000 valid recipes reachable through the mapping, accounting for Proposal 002's shared interfaces and allowed size ranges. A product of group counts suffices only when all groups are freely combinable and selections are reachable.
- The source and optimized runtime artifact for every component and palette are present, and the manifest resolves every selectable ID.
- Fixed input-to-recipe reference cases reproduce the expected component IDs and palette across reloads, fresh sessions, and supported browsers for the same generator version. Include the agreed input normalization rules and invalid-input behavior in these cases.
- A recorded, reproducible visual sample follows Q9 and assembles into complete full-body avatars without unintended visible attachment defects.
- Camera orbit/zoom and reset work on desktop and mobile, including touch-based orbit and zoom.
- A screenshot can be saved after rendering completes and matches the visible canvas view at the canvas resolution, including after desktop or touch camera input.
- Rapid hash changes, invalid input under the agreed contract, and asset-load failures produce the documented state without stale or partial avatars being presented as complete.
- A repeatable benchmark of hash-to-recipe logic, warm assembly, cold loading, frame rate, and screenshot completion is recorded for desktop and representative iOS and Android phones. The team records whether measurements justify optimization and sets numeric budgets only if needed.
- The app works with no backend available after its static files have loaded.

## Risks and mitigations

- **Modular seams or proportions look wrong.** Define shared attachment sockets and proportion rules early; validate random combinations before producing the full catalog.
- **A million tuples do not look like a million meaningful designs.** Review representative samples and track duplicate-looking outcomes; treat the million figure as combinatorial coverage, not a uniqueness guarantee.
- **Asset weight or draw calls hurt startup and frame rate.** Reuse geometry/materials, compress meshes, lazy-load optional groups if useful, and measure before locking the format.
- **Hash mapping changes break old identities.** Prepublication builds may change freely; after v1 is published, use a new version for any change that alters an existing hash's recipe or avatar content, and retain the static artifacts referenced by each published version.
- **Art production becomes the bottleneck.** Build a style guide and a small representative set first, then expand only after the assembly system proves out.
- **Screenshot capture differs by browser or GPU.** Test canvas capture in the supported browser set and document any browser-specific limitations.

## Decisions recorded

- **Q1 — Pocket Pal style:** The POC follows style 14 in the [visual direction study](../notes/001-avatar-style-directions.html). This is the chosen first art direction; other styles can be explored separately.
- **Q2 — Hash input:** The canonical input is a 64-character hexadecimal SHA-256 digest, case-normalized. A UUID is not substituted for the digest. A caller with a UUID can hash its canonical text; a UUID-native input mode may be revisited if needed. UUIDs are 128-bit identifiers with version/variant structure as specified by [RFC 9562](https://www.rfc-editor.org/rfc/rfc9562.html).
- **Q3 — Paired selections:** Start with matched left/right sets for arms, legs, robot-eye designs, and ear designs. Revisit this choice before the full catalog if intentional asymmetry would add value; do not extend this rule automatically to other or future groups.
- **Q4 — Compatibility and dimensions:** Superseded by [Proposal 002](./002-component-interfaces.md), which defines shared attachment interfaces, common component dimensions, allowed size ranges, and the proposed exception policy.
- **Q5 — Component counts:** Start with the counts in the component table. These are the initial target, not a ceiling; the catalog can grow later.
- **Q6 — 3D model export:** Do not include downloadable GLB export in the first POC. Revisit export after the browser viewer and PNG screenshot flow are working.
- **Q7 — Browser support:** Support desktop and mobile browsers in the POC, including current desktop Chrome/Firefox/Safari and current mobile Safari and Chrome. Mobile camera interaction must support touch.
- **Q8 — Performance approach:** Begin with a repeatable benchmark of hash-to-recipe logic and scene assembly, alongside loading, rendering, and screenshot measurements. Decide whether optimization is needed from that baseline; set numeric budgets after collecting evidence if useful.
- **Q9 — Combination review:** Validate every asset and manifest reference, inspect every permitted touching-part pairing, then review 100 seeded complete avatar recipes.
- **Q10 — Version lifecycle:** Do not create formal generator/catalog versions during prepublication POC development; breaking changes are allowed and earlier development outputs need not be reproducible. Freeze the first published mapping, manifest, and assets as `v1`. After publication, any change that alters an existing hash's recipe or avatar content gets a new version; retain the static artifacts required by each published version.
- **Q11 — Palette application:** Select one palette per avatar and map every part's material slots through it.
- **Q12 — Renderer:** Use Three.js for the first POC and verify assembly, mobile behavior, and screenshots in the chosen browser baseline.
- **Q13 — Asset source:** Create original component source meshes; keep editable sources and optimized runtime exports in the repository.
- The generator accepts a hash and generates a full-body avatar.
- Legs, torso, and arms are independent selectable component groups.
- The face has selectable hairstyle, robot-eye, nose, mouth, and ear groups.
- The frontend should construct the avatar quickly; no backend is required.
- The experience should include an interactive 3D camera view and 2D screenshot output.
- The POC should create the asset and metadata set required for at least one million combinations.
- No P1 open decisions remain. Q1–Q3 and Q5–Q13 are resolved for the POC; Q4 is superseded by Proposal 002. Static assembly is the POC scope; a shared animation rig is not required.
