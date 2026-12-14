# Proposal 001: Modular deterministic 3D avatars

## Open questions

Q1–Q3 and Q5–Q8 are resolved for the POC; Q4 is superseded by Proposal 002. Their recorded outcomes appear in [Decisions recorded](#decisions-recorded). Original question numbers are preserved so existing references remain stable.

### Q9. What visual coverage is enough to validate the combination space?

**Why it matters:** The full cross-product exceeds 113 million recipes, too many to inspect manually, while a few random avatars can miss a broken part or interface.

**Worked example:** A random sample may never select one rare ear design with a particular hair silhouette, leaving a visible intersection undiscovered even though both assets render in isolation.

**Options:**

- **A — Validate assets and interfaces exhaustively, then sample complete avatars:** Automatically validate every asset and manifest reference, inspect every permitted touching-part pairing, and review a reproducible seeded sample of complete recipes. This bounds manual review but leaves some higher-order interactions to sampling.
- **B — Render and inspect every recipe:** Attempt full cross-product rendering and visual review. This gives broad evidence but is impractical for human review at this scale.
- **C — Inspect only a small random sample:** Review a fixed small number of complete avatars. This is quick but can miss specific component and interface defects.

**Recommendation: A — Exhaustive asset/interface checks plus a reproducible sample of 100 complete recipes.** Include every component and palette, all allowed touching-part pairings, and 100 seeded whole-avatar combinations. This covers each part and local attachment relationship while bounding manual review; it is a practical POC check, not statistical proof that all higher-order combinations look good.

### Q10. How long must older generator versions remain reproducible?

**Why it matters:** A `(generator version, hash)` key only works if the referenced mapping, manifest, and asset content remain available.

**Worked example:** If a hairstyle is replaced and its manifest entry reused, a saved hash may resolve to a different model after deployment unless the old catalog is retained or the compatibility promise is limited.

**Options:**

- **A — Current version only:** Guarantee determinism within the deployed version, with no promise that old versions remain available. This keeps storage smallest but does not preserve old links across upgrades.
- **B — Preserve each published version:** Keep versioned mappings, manifests, and assets available as static files. This supports long-lived links without a backend but grows storage and maintenance work.
- **C — Preserve a defined support window:** Keep current and previous versions for a stated period. This balances continuity and storage but requires a lifecycle policy.

**Recommendation: A — Current version only for the POC.** It proves deterministic generation without imposing a long-term hosting policy. Record the generator version with any saved recipe and revisit retention before publishing durable avatar URLs.

### Q11. How should the selected color palette apply across the avatar?

**Why it matters:** Palette application affects visual coherence, the number of color combinations, and whether the manifest needs per-part color rules.

**Worked example:** If torso and limbs select colors independently, one hash might produce a visually noisy combination. If a single palette is applied across all selected parts, the result is more consistent but offers fewer color permutations.

**Options:**

- **A — One palette per avatar:** Select one palette and let each asset map its material slots to that palette. This is easier to keep coherent but limits independent color variation.
- **B — Independent palette selection by component group:** Select colors for the body and face groups separately. This multiplies color combinations but needs additional rules to avoid clashing results.

**Recommendation: A — One palette per avatar for the POC.** It keeps color assignment deterministic and gives the asset catalog a consistent art direction. Add controlled per-group color variation later if the initial palettes feel too restrictive.

### Q12. Which frontend 3D renderer should the POC use?

**Why it matters:** The renderer affects asset loading, mesh reuse, camera controls, screenshot capture, and browser compatibility.

**Worked example:** A library may load the chosen GLB assets easily but require extra integration for deterministic screenshots or efficient reuse of repeated geometry. Choosing based on familiarity alone could move work into the assembly layer.

**Options:**

- **A — Adopt Three.js immediately:** Use its scene and glTF ecosystem for the viewer; the official [`GLTFLoader` documentation](https://threejs.org/docs/pages/GLTFLoader.html) covers glTF 2.0 loading. This gives the project one established rendering path but should still be checked against the asset and screenshot requirements.
- **B — Adopt Babylon.js immediately:** Use its engine, scene, and glTF support; the official [glTF loader documentation](https://doc.babylonjs.com/features/featuresDeepDive/importers/glTF) covers glTF 2.0 import. This may provide more built-in application structure, but could be more framework than the viewer needs.
- **C — Compare both in a small browser spike before choosing:** Load representative modular parts, orbit/zoom, update selections, capture PNG, and measure warm assembly and load behavior in the target browsers. This delays the final selection but grounds it in the project's actual requirements.

**Recommendation: C — Compare both in the assembly spike.** The project has no existing frontend stack, and renderer choice influences several success criteria. Keep the spike bounded to the same small asset set and capture its results before building the full catalog.

### Q13. How should the reusable 3D assets be authored and sourced?

**Why it matters:** The source workflow determines how easily parts can share proportions and attachment points, and what licensing constraints apply to the delivered catalog.

**Worked example:** A collection of existing models may have incompatible scale and attachment geometry, while a fully procedural asset system may save manual modeling but make it harder to achieve a consistent, distinctive avatar style.

**Options:**

- **A — Create original source meshes for the component catalog:** Author each part to shared proportions and sockets, keep editable source files, and export optimized runtime assets. This provides control and clear provenance but requires more asset-production effort.
- **B — Generate the meshes procedurally in code:** Define shapes and variants in a generator and export them at build time. This makes variation easy to extend but shifts effort into geometry and tooling code.
- **C — Adapt an existing permissively licensed asset set:** Reuse models where possible and document required attribution or license terms. This can accelerate the first demo but may limit combinations or impose distribution conditions.

**Recommendation: A — Create an original source catalog for the POC.** The project depends on consistent component interfaces and deliberate visual coherence. Original source assets make those constraints controllable; the trade-off is more production work before the catalog is complete.

**Status:** First draft for review  
**Date:** 2026-12-14  
**Decision requested:** Agree on the proof-of-concept scope and resolve the remaining open questions before implementation.

## Summary

Build a browser-only generator that accepts a hash and deterministically assembles a full-body 3D avatar from reusable modular assets. The same hash and generator version should recreate the same avatar. A user should be able to inspect the avatar in a 3D viewer and save a 2D screenshot, without a backend.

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
- Keep component definitions and hash mapping versioned so outputs can be reproduced.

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

Use the Pocket Pal direction from [visual direction 14](../notes/avatar-style-directions.html) as the first art direction: rounded collectible robot forms, glossy enamel, smoked-glass face details, and bright accent colors. This resolves Q1 for the POC; it does not rule out exploring other styles later. Start with the following component counts; they are a starting target, not a ceiling (Q5):

| Component group | Initial choices |
| --- | ---: |
| Legs | 8 |
| Torso | 8 |
| Arms | 8 |
| Hairstyles | 12 |
| Robot-eye designs | 8 |
| Noses | 6 |
| Mouths | 8 |
| Ears | 6 |
| Color palettes | 8 |

This produces **113,246,208** selection tuples before considering camera angle or any additional color variation:

`8 × 8 × 8 × 12 × 8 × 6 × 8 × 6 × 8 = 113,246,208`

Excluding palettes, the proposed geometry groups alone yield 14,155,776 selection tuples. The count is theoretical and does not mean every tuple will be equally attractive or visually distinguishable. The library contains 64 selectable geometry parts, a shared head/base, and palette/material definitions. Proposal 002 defines the common dimensions, allowed size ranges, and attachment interfaces that keep these choices compatible; visual coverage is addressed in Q9.

Each part should include a stable identifier, geometry/material reference, attachment transform or named socket, bounds, and any compatibility constraints. The initial scope should prefer parts that follow Proposal 002's common attachment and proportion conventions and can be freely combined, to avoid multiplying asset counts for special-case matches. A shared animation rig is not required for static assembly. For the paired groups named in Q3, one selection describes both sides for the first POC; this can be revisited before the full catalog. Count only valid, reachable recipes toward the million-combination goal.

### Deterministic assembly

Treat the supplied 64-character hexadecimal SHA-256 digest as the identity seed (Q2 is resolved). Normalize hex letter case before processing; reject values that do not match the digest contract. A UUID is an identifier format, not a hash encoding. If a caller starts with a UUID, it can hash the canonical UUID text with SHA-256 and pass that digest; a UUID-native input mode can be considered later if callers need it. A versioned, deterministic mapping derives a selection for each component group and a palette (palette behavior is open in Q11). Each group uses a distinct domain label (for example, `legs`, `torso`, and `eyes`) to avoid dependence on the order in which groups are selected. Domain separation alone does not preserve choices when a group’s options or ordering change. The mapping and asset manifest are versioned together; a saved pair of `(generator version, hash)` is the reproducibility key. Specify input normalization and encoding, seed derivation, selection ordering, and palette mapping as part of that version. Whether old manifests and assets remain available is open in Q10; stable IDs alone are insufficient. Determinism here means the same recipe and asset content, not pixel-identical rendering across browsers or GPUs.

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

1. **Asset source:** Author reusable meshes and palette/material data. Keep source assets and the exported runtime assets in the repository.
2. **Build-time asset pipeline:** Validate component IDs, attachment points, bounds, materials, and manifest references; export optimized browser-ready assets and a manifest. This runs during development/build, not per request.
3. **Pure generator:** A small frontend module maps `(hash, generator version, manifest)` to a typed avatar recipe: selected component IDs and palette.
4. **Scene assembler:** A renderer adapter loads/instantiates the chosen parts and assembles the scene. Keep selection logic separate from the 3D library so it can be tested and reused independently.
5. **Viewer and screenshot:** A browser UI hosts the renderer and camera controls; PNG capture uses the rendered canvas.

**Provisional format recommendation:** use glTF/GLB for authored meshes and a JSON manifest for IDs, sockets, colors, and constraints. Benchmark whether to retain separate meshes or merge selected geometry/materials at runtime. Keep the frontend as a static application with no runtime backend dependency. Use Proposal 002 for the common dimensional interface and allowed size ranges. Choose the rendering library after the assembly spike described in Q12; confirm modular assembly, load time, and screenshot capture in the supported desktop and mobile browsers (Q7). Downloadable model export is out of scope for the first POC per Q6, but can be revisited later. The asset source workflow is open in Q13.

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

1. **Lock the visual and technical direction:** Q1–Q3 and Q5–Q8 are resolved for the POC; Q4 is superseded by Proposal 002. Resolve Q9–Q13.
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
- **Hash mapping changes break old identities.** Version the mapping and manifest; never silently change selection behavior for an existing version.
- **Art production becomes the bottleneck.** Build a style guide and a small representative set first, then expand only after the assembly system proves out.
- **Screenshot capture differs by browser or GPU.** Test canvas capture in the supported browser set and document any browser-specific limitations.

## Decisions recorded

- **Q1 — Pocket Pal style:** The POC follows style 14 in the [visual direction study](../notes/avatar-style-directions.html). This is the chosen first art direction; other styles can be explored separately.
- **Q2 — Hash input:** The canonical input is a 64-character hexadecimal SHA-256 digest, case-normalized. A UUID is not substituted for the digest. A caller with a UUID can hash its canonical text; a UUID-native input mode may be revisited if needed. UUIDs are 128-bit identifiers with version/variant structure as specified by [RFC 9562](https://www.rfc-editor.org/rfc/rfc9562.html).
- **Q3 — Paired selections:** Start with matched left/right sets for arms, legs, robot-eye designs, and ear designs. Revisit this choice before the full catalog if intentional asymmetry would add value; do not extend this rule automatically to other or future groups.
- **Q4 — Compatibility and dimensions:** Superseded by [Proposal 002](./002-component-interfaces.md), which defines shared attachment interfaces, common component dimensions, allowed size ranges, and the proposed exception policy.
- **Q5 — Component counts:** Start with the counts in the component table. These are the initial target, not a ceiling; the catalog can grow later.
- **Q6 — 3D model export:** Do not include downloadable GLB export in the first POC. Revisit export after the browser viewer and PNG screenshot flow are working.
- **Q7 — Browser support:** Support desktop and mobile browsers in the POC, including current desktop Chrome/Firefox/Safari and current mobile Safari and Chrome. Mobile camera interaction must support touch.
- **Q8 — Performance approach:** Begin with a repeatable benchmark of hash-to-recipe logic and scene assembly, alongside loading, rendering, and screenshot measurements. Decide whether optimization is needed from that baseline; set numeric budgets after collecting evidence if useful.
- The generator accepts a hash and generates a full-body avatar.
- Legs, torso, and arms are independent selectable component groups.
- The face has selectable hairstyle, robot-eye, nose, mouth, and ear groups.
- The frontend should construct the avatar quickly; no backend is required.
- The experience should include an interactive 3D camera view and 2D screenshot output.
- The POC should create the asset and metadata set required for at least one million combinations.
- Remaining decisions for review are Q9–Q13 above. Q1–Q3 and Q5–Q8 are resolved for the POC; Q4 is superseded by Proposal 002. Static assembly is the POC scope; a shared animation rig is not required.
