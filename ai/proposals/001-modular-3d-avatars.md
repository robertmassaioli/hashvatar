# Proposal 001: Modular deterministic 3D avatars

## Open questions

### Q1. What visual style should the first avatar set use?

**Why it matters:** Style affects mesh complexity, how parts fit together, the palette, and the work needed to produce the first catalog.

**Worked example:** If the torso is smooth toy-like geometry but the selected hair and ears are pixel blocks, the assembled avatar may feel inconsistent even though each asset renders correctly.

**Options:**

- **A — Stylized low-poly robot humanoid:** Use simple faceted meshes, consistent proportions, robot facial features, and a limited palette. This is relatively compact and tolerant of modular seams, but may look less distinctive.
- **B — Smooth toy-like robot:** Use rounded forms and larger expressive face parts. This supports a friendly character style, but requires more care at joints and may use more geometry.
- **C — Pixel/voxel-inspired:** Build avatars from block-like pieces. This makes modular boundaries clear, but constrains silhouette and detail.
- **D — Realistic android:** Use near-human proportions, physically grounded materials, fine joint construction, and restrained surface detail. This can feel more believable but needs more asset detail and careful lighting.

See [the visual direction study](../notes/avatar-style-directions.html) for eleven illustrative treatments, including a realistic android.

**Recommendation: A — Stylized low-poly robot humanoid.** It balances a readable full-body avatar, reusable parts, and a compact browser asset set while fitting the requested robot-eye designs. The cost is less surface detail than smooth or voxel-specific art directions.

### Q2. What input format should the generator accept as its hash?

**Why it matters:** Normalization and encoding determine whether callers get the same selections from the same identity, and what the input field should accept.

**Worked example:** One caller supplies the 32 bytes of a digest while another passes its 64-character hexadecimal spelling. If those are interpreted differently, the same digest produces different avatars.

**Options:**

- **A — Fixed-width hexadecimal digest only:** Require a 64-character SHA-256 hex digest and normalize letter case. This is unambiguous but callers must hash names themselves.
- **B — Arbitrary text only:** Accept UTF-8 text and derive a fixed-width seed in the browser. This is convenient but makes the text-to-seed algorithm part of the compatibility contract.
- **C — Both, with explicit input modes:** Accept a digest in a defined encoding and offer a separate text-to-hash helper. This is flexible but requires clear mode selection and additional test cases.

**Recommendation: A — Fixed-width hexadecimal digest only for the first POC.** A 64-character SHA-256 digest is a simple explicit contract that matches the stated goal of passing in a hash and avoids inventing a name-hashing contract. The limitation is that the POC will not accept names directly.

### Q3. Should paired parts be selected as matched sets or independently per side?

**Why it matters:** This changes the meaning of a component choice, the asset catalog, the combination count, and whether asymmetry is intentional.

**Worked example:** With independently selected left and right arms, the hash could produce one bulky arm and one thin arm; independent eyes could select mismatched designs. If the catalog contains matched pairs, one selection chooses both sides of each paired feature.

**Options:**

- **A — Matched pairs:** Each arm, leg, eye, or ear choice describes both sides. This reduces asset and validation work and keeps the first set visually coherent, but rules out asymmetric features.
- **B — Independent sides:** Select left and right parts separately. This creates more variation but requires more assets and makes fit and visual balance harder to review.

**Recommendation: A — Matched pairs for the POC.** It keeps the proposed component counts understandable and lets the asset set focus on distinct silhouettes. The trade-off is no hash-driven left/right asymmetry at launch.

### Q4. How should compatibility between component choices be handled?

**Why it matters:** The million-combination target counts only recipes that the generator can actually reach and assemble without incompatible sockets or proportions.

**Worked example:** If some oversized torso designs accept only a subset of arm styles, multiplying all category counts overstates the number of valid avatars unless those restrictions are reflected in the manifest and generator.

**Options:**

- **A — Universal attachment conventions:** Design every selectable part to fit shared attachment profiles, then count all combinations the mapping can reach. This simplifies selection and makes the count easy to audit, but constrains asset design.
- **B — Explicit compatibility rules:** Store allowed combinations in the manifest and select only valid recipes. This permits more varied designs but adds mapping logic and makes the valid-count calculation more complex.

**Recommendation: A — Universal attachment conventions for the POC.** It keeps the selection model and million-combination claim straightforward. The cost is that unusual proportions must be designed around common sockets.

### Q5. Are the proposed component counts the right production target?

**Why it matters:** The table determines asset-creation effort, package size, and how much margin the project has above one million reachable combinations.

**Worked example:** If the first art direction supports only four distinct hairstyles, keeping all other counts unchanged still leaves more than a million raw combinations, but creating twelve may delay the end-to-end demo without adding comparable variety.

**Options:**

- **A — Keep the proposed counts:** 8 legs, 8 torsos, 8 arms, 12 hairstyles, 8 eye designs, 6 noses, 8 mouths, 6 ears, and 8 palettes. This provides a large margin above the target but requires the full catalog.
- **B — Use minimum counts that meet the target:** Set category counts after a style sample, stopping when valid recipes exceed one million. This can reduce art effort but leaves less room for compatibility exclusions or later curation.

**Recommendation: A — Keep the table as the initial target, subject to the style spike.** Its product is 113,246,208 before compatibility exclusions, giving substantial headroom. Revisit counts if the representative assets show that the catalog is too costly or incoherent.

### Q6. Should the POC export a downloadable 3D model as well as render and screenshot it?

**Why it matters:** File export adds format, material, and scene-assembly requirements beyond the interactive viewer and PNG capture.

**Worked example:** A user may expect to import an avatar into a game engine. A screenshot alone would not meet that need, even if the browser can orbit the 3D scene.

**Options:**

- **A — Viewer and PNG screenshot only:** Deliver the browser experience explicitly requested so far. This keeps the first milestone smaller but does not provide a portable model file.
- **B — Add GLB export:** Package the assembled scene into a downloadable model. This serves downstream 3D use but requires export and compatibility validation.

**Recommendation: A — Viewer and PNG screenshot only for the POC.** It matches the current explicit output requirements and keeps the first proof focused on fast assembly. Add GLB export if portable models are a required first-use outcome.

### Q7. Which browser and device baseline should the POC support?

**Why it matters:** Browser support affects renderer choice, input controls, screenshot capture, and performance budgets.

**Worked example:** A renderer that works on desktop Chrome may fail to capture a canvas or maintain the target frame rate on mobile Safari, so “works in the browser” is not testable by itself.

**Options:**

- **A — Current desktop browsers:** Support current Chrome, Firefox, and Safari on a defined mid-range desktop baseline, chosen during the assembly spike. This bounds the first compatibility matrix but excludes mobile as an acceptance target.
- **B — Desktop and mobile browsers:** Include current mobile Safari and Chrome in the first acceptance set. This reaches more users but expands input, memory, and performance work.

**Recommendation: A — Current desktop browsers first.** It gives assembly, camera, screenshot behavior, and a performance baseline a bounded first target. The limitation is that mobile support remains unproven until a follow-up pass.

### Q8. Should the numeric performance budgets be adopted for the POC?

**Why it matters:** Without agreed timing boundaries and a reference device, “fast” cannot be judged consistently, and optimization may target the wrong bottleneck.

**Worked example:** Warm scene assembly under 100 ms could pass while a first visit takes several seconds to download and decode meshes. Reporting only one number would hide the cold-load experience.

**Options:**

- **A — Keep the proposed provisional budgets:** Under 100 ms for warm assembly after required assets are decoded, under 10 MB compressed for the initial asset download, and at least 30 FPS on an agreed desktop baseline; measure cold load separately.
- **B — Set budgets after the assembly spike:** Measure a representative implementation first, then choose thresholds. This avoids arbitrary targets but leaves performance unmeasurable until then.

**Recommendation: A — Keep the budgets provisionally and confirm the device at the spike.** This gives the spike concrete targets while acknowledging they are not evidence-based yet. The cost is that they may need revision after measurement.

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
**Decision requested:** Agree on the proof-of-concept scope and resolve the open questions before implementation.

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
- Export of editable 3D model files such as GLB unless Q6 is resolved in favor of export.

## Proposed proof-of-concept scope

### Component library

Use a stylized, modular robot humanoid with shared proportions and attachment locations. Visual style is open in Q1. The following initial counts are a proposal, not an approved art specification (Q5):

| Component group | Proposed choices |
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

Excluding palettes, the proposed geometry groups alone yield 14,155,776 selection tuples. The count is theoretical and does not mean every tuple will be equally attractive or visually distinguishable. The library contains 64 selectable geometry parts, a shared head/base, and palette/material definitions. Compatibility and valid recipe counting are addressed in Q4; visual coverage is addressed in Q9.

Each part should include a stable identifier, geometry/material reference, attachment transform or named socket, bounds, and any compatibility constraints. The initial scope should prefer parts that fit common attachment and proportion conventions and can be freely combined, to avoid multiplying asset counts for special-case matches (Q3 and Q4). A shared animation rig is not required for static assembly. The counts above assume one selection per listed group; whether paired parts are matched sets or independent sides is open in Q3. Count only valid, reachable recipes toward the million-combination goal.

### Deterministic assembly

Treat the supplied hash as the identity seed (input format is open in Q2). A versioned, deterministic mapping derives a selection for each component group and a palette (palette behavior is open in Q11). Each group uses a distinct domain label (for example, `legs`, `torso`, and `eyes`) to avoid dependence on the order in which groups are selected. Domain separation alone does not preserve choices when a group’s options or ordering change. The mapping and asset manifest are versioned together; a saved pair of `(generator version, hash)` is the reproducibility key. Specify input normalization and encoding, seed derivation, selection ordering, and palette mapping as part of that version. Whether old manifests and assets remain available is open in Q10; stable IDs alone are insufficient. Determinism here means the same recipe and asset content, not pixel-identical rendering across browsers or GPUs.

The browser should construct the avatar by loading or instantiating the selected reusable geometries, applying transforms and materials, and composing one scene. No per-avatar generation service or server-side computation is needed. Loading uncached reusable assets may still require static-file network requests. Geometry and materials should be shared where possible, and the static asset set should be loaded locally or served as ordinary static files.

### Browser experience

- A 3D canvas displays the assembled full-body avatar.
- Camera controls support orbit and zoom; a reset action returns to the default view.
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

**Provisional format recommendation:** use glTF/GLB for authored meshes and a JSON manifest for IDs, sockets, colors, and constraints. Benchmark whether to retain separate meshes or merge selected geometry/materials at runtime. Keep the frontend as a static application with no runtime backend dependency. Choose the rendering library after the assembly spike described in Q12; confirm modular assembly, load time, and screenshot capture in the supported browsers (Q7). Downloadable model export is a separate decision in Q6. The asset source workflow is open in Q13.

## Performance and quality targets

These are proposed acceptance targets and have not been measured yet:

- Once the app and all assets needed by the selected recipe are loaded and decoded, produce the avatar scene from a hash in under 100 ms on a representative mid-range desktop. Measure cold loading separately; it is outside this warm assembly target.
- Keep the initial asset download below 10 MB compressed, excluding optional source files and development tooling.
- Render interactively at 30 FPS or better for the assembled avatar on a representative mid-range desktop.
- Save a screenshot at the current canvas resolution without a backend.
- Preserve deterministic part and palette selection across reloads for the same generator version and hash.
- Ensure components from different groups fit their intended attachment points without unintended gaps, intersections, or missing parts visible in the default pose. Intentional overlaps should be documented in the asset conventions.

The target device/browser and measurement method must be confirmed before treating these numbers as release gates (Q7 and Q8). Record viewport size, device pixel ratio, timing boundaries, cache state, and sample counts so measurements can be repeated. If assets are loaded lazily, report both initial download size and the size of the complete runtime library.

## Milestones

1. **Lock the visual and technical direction:** resolve Q1–Q8 and Q11–Q13; use Q9 to define visual review and Q10 to record the POC reproducibility boundary.
2. **Prove assembly:** create a small representative set of body and face parts, verify attachment rules, deterministic selection, camera controls, and PNG capture in a browser spike.
3. **Build the complete POC asset set:** create the agreed components and palettes, then validate every asset and manifest reference automatically. Review the reproducible visual coverage agreed under Q9. Exhaustive visual inspection of over 113 million tuples is not a practical exit criterion; sampling leaves residual combination risk.
4. **Implement the frontend generator:** connect hash-to-recipe selection, asset loading, scene assembly, camera controls, and screenshot download.
5. **Measure and tune:** verify combination count, deterministic reproduction, asset size, load/assembly time, frame rate, and screenshot output; optimize the asset pipeline as needed.

## Validation and exit criteria

The proof of concept is ready when:

- The documented choice counts yield at least 1,000,000 valid recipes reachable through the mapping, accounting for the compatibility policy in Q4. A product of group counts suffices only when all groups are freely combinable and selections are reachable.
- The source and optimized runtime artifact for every component and palette are present, and the manifest resolves every selectable ID.
- Fixed input-to-recipe reference cases reproduce the expected component IDs and palette across reloads, fresh sessions, and supported browsers for the same generator version. Include the agreed input normalization rules and invalid-input behavior in these cases.
- A recorded, reproducible visual sample follows Q9 and assembles into complete full-body avatars without unintended visible attachment defects.
- Camera orbit/zoom and reset work in the chosen supported browsers.
- A screenshot can be downloaded after rendering completes and matches the visible canvas view at the canvas resolution, including after orbit, zoom, and reset.
- Rapid hash changes, invalid input under the agreed contract, and asset-load failures produce the documented state without stale or partial avatars being presented as complete.
- Performance and asset-size measurements are recorded against the agreed target devices.
- The app works with no backend available after its static files have loaded.

## Risks and mitigations

- **Modular seams or proportions look wrong.** Define shared attachment sockets and proportion rules early; validate random combinations before producing the full catalog.
- **A million tuples do not look like a million meaningful designs.** Review representative samples and track duplicate-looking outcomes; treat the million figure as combinatorial coverage, not a uniqueness guarantee.
- **Asset weight or draw calls hurt startup and frame rate.** Reuse geometry/materials, compress meshes, lazy-load optional groups if useful, and measure before locking the format.
- **Hash mapping changes break old identities.** Version the mapping and manifest; never silently change selection behavior for an existing version.
- **Art production becomes the bottleneck.** Build a style guide and a small representative set first, then expand only after the assembly system proves out.
- **Screenshot capture differs by browser or GPU.** Test canvas capture in the supported browser set and document any browser-specific limitations.

## Decisions recorded

- The generator accepts a hash and generates a full-body avatar.
- Legs, torso, and arms are independent selectable component groups.
- The face has selectable hairstyle, robot-eye, nose, mouth, and ear groups.
- The frontend should construct the avatar quickly; no backend is required.
- The experience should include an interactive 3D camera view and 2D screenshot output.
- The POC should create the asset and metadata set required for at least one million combinations.
- Decisions requiring review are listed as Q1–Q13 above. Static assembly is the POC scope; a shared animation rig is not required.
