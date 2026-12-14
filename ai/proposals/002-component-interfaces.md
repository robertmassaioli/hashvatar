# Proposal 002: Pocket Pal component interfaces and dimensions

## Open questions

### Q1. What canonical avatar height and unit system should component assets use?

**Why it matters:** Every attachment coordinate, bounds check, camera framing value, and exported mesh depends on the same scale convention.

**Worked example:** If one artist models a torso as 30 Blender units tall while another models a head as 0.25 meters, the parts can share matching socket coordinates in name only; the assembled avatar will be wildly out of proportion.

**Options:**

- **A — One-meter Pocket Pal:** Set the sole-plane-to-head-top height to 1.000 m and use meters throughout source assets, glTF, and the manifest. This matches the toy-scale direction and makes measurements concrete, but commits the POC to a one-meter character.
- **B — Human-scale avatar:** Set the same landmarks to 1.800 m and use meters throughout. This suits a realistic android direction but makes Pocket Pal feel less like a collectible toy.
- **C — Unitless normalized height:** Set height to 1.0 abstract units and allow a renderer-level scale factor. This is flexible but leaves physical dimensions and screenshot framing dependent on an extra scale choice.

**Recommendation: A — One-meter Pocket Pal.** It matches the selected Pocket Pal direction and gives artists and tools an unambiguous real unit. The geometry remains scaleable later if a different product context needs another display size.

### Q2. Should joints be articulated or fixed for this POC?

**Why it matters:** An articulated ball joint needs pivot limits, rotation centers, and poses that remain valid; a fixed joint only needs a reliable attachment transform and a clean seam.

**Worked example:** If arm assets are authored to rotate around a shoulder but the first viewer only renders one static pose, extra pivots and alternate poses add production work without improving hash-based assembly.

**Options:**

- **A — Fixed-pose digital joints:** Use keyed socket transforms and overlap the shells beneath a visible joint cap. Parts do not move after assembly. This is simple to validate and fast to render, but does not prepare animation behavior.
- **B — Articulated ball joints:** Define rotation pivots and allowed ranges at shoulders, hips, neck, and wrists. This supports posing but increases authoring and combination validation work.

**Recommendation: A — Fixed-pose digital joints for the POC.** The current scope is deterministic static avatars. Keep joint centers and axes explicit so a later animation proposal can build on them; do not require mechanical motion now.

### Q3. Should all body connections use one connector size or named size profiles?

**Why it matters:** A single connector is easy to author, but can look too large at the neck or too small at the hips. Per-asset custom connectors make every combination harder to validate.

**Worked example:** A 48 mm hip joint reused at the shoulders can dominate the arm silhouette, while a 32 mm neck joint reused at the hips can look too small to support the leg shells.

**Options:**

- **A — Three shared profiles:** Use small, medium, and large connector profiles for neck, shoulder, and hip joints. This balances visual scale with a small compatibility set, but requires three reusable profiles.
- **B — One universal profile:** Use the same diameter and construction everywhere. This simplifies the manifest but limits proportions and can look clumsy on the face.
- **C — Custom profile per socket:** Tune every joint independently. This allows maximum silhouette freedom but makes the 1M-combination interface guarantee difficult to maintain.

**Recommendation: A — Three shared profiles.** It preserves universal compatibility within each slot while allowing joints to scale with their location. Face details use named attachment planes rather than body-joint profiles.

### Q4. Should components be allowed to vary beyond their slot envelopes?

**Why it matters:** Parts that attach correctly can still collide with adjacent groups or make some combinations look incomplete if they extend into uncontrolled space.

**Worked example:** If one hairstyle hangs to the shoulder line, it can intersect every ear and shoulder combination even though its head socket is correct.

**Options:**

- **A — Fixed slot envelopes:** Every option fits its group's documented bounds. This makes every choice freely combinable and easy to count, but constrains unusual silhouettes.
- **B — Explicit compatibility exceptions:** Allow assets to exceed the common bounds and list incompatible pairings in the manifest. This permits more variety but reduces the number of freely combinable recipes and complicates selection.

**Recommendation: A — Fixed slot envelopes for the POC.** The project's million-combination target is easiest to audit when every option in a slot can attach to the shared interfaces. Revisit exceptions only if the Pocket Pal study proves a compelling silhouette cannot fit; an approved exception must version the interface and its compatibility rules.

### Q5. Should facial features attach through common named datums or custom per-design transforms?

**Why it matters:** Hair, eyes, nose, mouth, and ears need to fit one shared head shell even as each slot changes independently.

**Worked example:** A nose designed for one head can float or clip into another if its height and face depth are chosen by eye rather than by a shared mount frame.

**Options:**

- **A — Shared named head datums:** Fix anchor positions and a common faceplate envelope; every variant in a slot uses those transforms. This guarantees interchangeability but limits placement changes between variants.
- **B — Per-asset offsets in the manifest:** Let each design provide a custom attachment transform. This allows more expressive variation but requires compatibility rules and increases review effort.

**Recommendation: A — Shared named head datums.** It fits the POC's independently selectable face parts and keeps the same hash recipe compatible across all head options. Use the shape of each part for variation, not its attachment location.

### Q6. What interface tolerance should asset review enforce?

**Why it matters:** Without a numeric limit, two assets can both claim to fit the same socket while producing a visible gap or intersection after transform composition.

**Worked example:** A shoulder socket placed 4 mm too high can leave a gap above the joint cap on one arm choice and bury the cap into another, despite both models using the same socket name.

**Options:**

- **A — Tight digital interface tolerance:** Require socket origins within 1 mm, socket axes within 1 degree, and document intentional shell overlap. This is practical for digital transforms but requires automated checks and visual seam review.
- **B — Broad visual tolerance:** Allow up to 5 mm and 5 degrees, then fix only visible defects. This gives artists more freedom but can permit noticeable mismatches across the catalog.

**Recommendation: A — Tight digital interface tolerance.** Coordinates are authored data, not manufactured parts, so 1 mm and 1 degree are achievable and make deviations measurable. Keep visual review for shell intersections that bounds checks cannot detect.

## Status and scope

**Status:** First draft for review  
**Date:** 2026-12-14  
**Related proposal:** [Proposal 001: Modular deterministic 3D avatars](./001-modular-3d-avatars.md)

This proposal turns the Pocket Pal direction into a dimensional target for the first static avatar catalog. The user has selected Pocket Pal as the visual reference and Proposal 001 Q1 now records that choice. Other styles can be explored later without changing the POC direction.

This document proposes interface conventions and initial dimensions for the 1 m POC. The values are design targets to approve before production modeling, not claims that the current concept images are dimensionally accurate. The gallery contains raster concept studies; it is not a source of socket geometry.

## Goals

- Give every body and face component a shared coordinate system, root datum, attachment frame, and bounding envelope.
- Let every option in a component slot connect to every other slot option without per-pair offsets.
- Make the target scale, silhouette proportions, socket profiles, and face anchors measurable.
- Support fast, fixed-pose browser assembly with no runtime fitting or backend.
- Define checks that catch incorrect units, missing sockets, out-of-envelope geometry, and misaligned seams before assets enter the catalog.

## Non-goals

- Physical 3D-print fit, snap-fit stress analysis, or manufacturing tolerances.
- Runtime articulation, inverse kinematics, or animation-ready rigs.
- Arbitrary character scaling or multiple body-size classes in the first catalog.
- A final mesh topology, material, renderer, or asset-compression decision; those remain in Proposal 001.

## Proposed interface convention

### Coordinate frame and units

- Use a right-handed coordinate system: **+Y up**, **+Z toward the avatar's front**, and **+X toward the avatar's left**.
- Put the origin on the ground plane midway between the feet. The ground/support plane is `Y = 0`.
- Use meters in source scenes, exported glTF/GLB assets, socket transforms, and the manifest. Do not apply a per-part scale at runtime.
- Store all attachment transforms as a translation in meters and a normalized quaternion in `(x, y, z, w)` order. Do not encode rotations as Euler angles in the manifest.
- All values below describe the canonical unposed avatar. Left and right are named from the avatar's perspective; the right-hand side has negative X.

### Canonical landmarks

| Landmark | Target coordinate / extent | Purpose |
| --- | --- | --- |
| Sole plane | `Y = 0.000 m` | Grounding and camera framing |
| Hip joint centers | `X = ±0.075 m, Y = 0.405 m, Z = 0.000 m` | Paired leg attachment frames |
| Shoulder joint centers | `X = ±0.165 m, Y = 0.685 m, Z = 0.000 m` | Paired arm attachment frames |
| Neck joint center | `X = 0.000 m, Y = 0.735 m, Z = 0.000 m` | Shared head-base attachment frame |
| Head shell | `Y = 0.735–0.985 m`; width ≤ `0.300 m`; depth ≤ `0.250 m` | Selectable shell silhouettes share one neck root and the same face attachment cage |
| Avatar top | `Y = 1.000 m` | Overall height, including selected hairstyle |
| Full avatar envelope | `X = ±0.300 m`; `Y = 0.000–1.000 m`; `Z = -0.160–+0.200 m` | Bounds for camera, asset checks, and catalog review |

Every selectable head shell and face attachment must stay within the full avatar envelope. The 1.000 m total height includes the selected hairstyle and antenna set; the shell itself leaves up to 15 mm above it for these crown components and up to 15 mm below the shell for the neck transition. Each shell variant preserves the exact shared neck, face, and ear mount coordinates below.

### Component roots and slot envelopes

Each component asset has one named root frame. Root transforms are attached to the corresponding parent socket; variants in the same slot must use the same root convention. Paired parts are authored and selected as one left/right set, following Proposal 001 Q3's recommendation.

| Slot | Root datum | Allowed geometry envelope in avatar coordinates | Notes |
| --- | --- | --- | --- |
| Legs | Midpoint of the hip pair | `X ±0.150 m`, `Y 0.000–0.435 m`, `Z -0.160–+0.190 m` | Includes feet and the hip receivers around the shared hip centers |
| Torso | Midpoint between hip centers | `X ±0.205 m`, `Y 0.375–0.755 m`, `Z -0.150–+0.170 m` | Exposes hip and shoulder joint covers plus the neck mount; the neck cover intentionally overlaps the head base |
| Arms | Midpoint between shoulder centers | `X ±0.300 m`, `Y 0.390–0.715 m`, `Z -0.150–+0.190 m` | One paired set; both shoulder receivers align to the torso |
| Head shell | Neck center | `X ±0.150 m`, `Y 0.735–0.985 m`, `Z -0.125–+0.125 m` | Selectable shell geometry; every option carries the same root and seven sockets |
| Hairstyle | Head center plane | `X ±0.150 m`, `Y 0.940–1.000 m`, `Z -0.120–+0.150 m` | Mounts to `head.hair`; may overlap the top of the shell, but includes no head shell |
| Antenna set | Head center plane | `X ±0.150 m`, `Y 0.940–1.000 m`, `Z -0.120–+0.150 m` | Mounts on the shared `head.hair` datum; keep all antenna tips at or below 1.000 m |
| Robot eyes | Face center plane | Width ≤ `0.220 m`, height ≤ `0.100 m`, depth ≤ `0.030 m` beyond the face plane | Includes matched eyes and a consistently sized smoked-glass faceplate |
| Nose | Face center plane | Width ≤ `0.060 m`, height ≤ `0.055 m`, protrusion ≤ `0.035 m` | One centered sensor/nose module |
| Mouth | Face center plane | Width ≤ `0.120 m`, height ≤ `0.050 m`, protrusion ≤ `0.025 m` | One centered speaker/expression module |
| Ears | Head center plane | Attachment centers at `X = ±0.150 m`; total width ≤ `0.400 m` | One matched left/right set |

The envelope table sets maximum reach. These per-slot intervals are the allowed overall dimensions of a selectable asset, including joint covers/receivers for body slots. Width for a paired set is measured across both sides. Width and depth are measured along X and Z; height is measured along Y. Face-module depth is the outward projection from its named mount plane. Every variant must stay inside both its slot envelope and its size interval while using the exact shared socket centers above.

| Slot | Allowed width | Allowed height | Allowed depth / projection |
| --- | ---: | ---: | ---: |
| Legs (paired set) | `0.180–0.300 m` | `0.405–0.435 m` | `0.200–0.350 m` |
| Torso | `0.300–0.410 m` | `0.330–0.380 m` | `0.240–0.320 m` |
| Arms (paired set) | `0.400–0.600 m` | `0.200–0.325 m` | `0.160–0.340 m` |
| Head shell | `0.220–0.300 m` | `0.220–0.250 m` | `0.180–0.250 m` |
| Hairstyle | `0.060–0.300 m` | `0.015–0.060 m` | `0.040–0.270 m` |
| Antenna set | `0.045–0.090 m` | `0.030–0.050 m` | `0.045–0.080 m` |
| Robot eyes and faceplate | `0.160–0.220 m` | `0.060–0.100 m` | `0.005–0.030 m` projection |
| Nose | `0.015–0.060 m` | `0.015–0.055 m` | `0.005–0.035 m` projection |
| Mouth | `0.040–0.120 m` | `0.012–0.050 m` | `0.003–0.025 m` projection |
| Ears (paired set) | `0.200–0.400 m` | `0.025–0.140 m` | `0.015–0.180 m` |

Geometry from neighboring slots may intersect only at their named sockets and documented shell overlaps. Any other intentional overlap must be documented in the asset metadata and shown in the component review renders. Slot envelopes can overlap; the actual surfaces cannot intersect outside an approved join. No asset may be silently scaled to fit its envelope.

### Body-joint profiles

The parent component owns the visible spherical joint cover; the child component provides a recessed receiving collar. The numbers below define the reusable visual profile and fixed digital seating depth. They do not specify a working mechanical bearing or printable clearance.

| Profile ID | Joint cover diameter | Receiver opening diameter | Receiver depth | Intended slots |
| --- | ---: | ---: | ---: | --- |
| `joint-small-v1` | `0.032 m` | `0.035 m` | `0.012 m` | Neck |
| `joint-medium-v1` | `0.040 m` | `0.043 m` | `0.015 m` | Shoulders |
| `joint-large-v1` | `0.048 m` | `0.052 m` | `0.018 m` | Hips |

Socket names and roles are stable within the interface version:

| Parent socket | Child socket | Parent slot | Child slot | Profile |
| --- | --- | --- | --- | --- |
| `hip.left` / `hip.right` | `leg.left` / `leg.right` | Torso | Legs | `joint-large-v1` |
| `shoulder.left` / `shoulder.right` | `arm.left` / `arm.right` | Torso | Arms | `joint-medium-v1` |
| `neck` | `head.neck` | Torso | Head base | `joint-small-v1` |

The avatar is assembled in a neutral, fixed pose. Socket frames define final child orientation; shoulder and hip receivers must not be rotated independently during generation. The joint cover and collar may intersect by design to hide seams, with the receiving collar extending over the ball by the profile depth. Keep the cover silhouette inside the component envelope.

### Face attachment datums

Face features use named transforms on the shared head attachment cage present in every selectable head shell. These are attachment frames, not physical body-joint profiles. Each selectable feature must use the same frame and keep its geometry inside its slot envelope.

| Datum | Target coordinate | Socket orientation | Attached module |
| --- | --- | --- | --- |
| `head.hair` | `(0.000, 0.985, 0.000) m` | Local +Z faces forward | Hairstyle and antenna set |
| `head.eyes` | `(0.000, 0.875, 0.125) m` | Local +Z faces forward | Paired eyes and faceplate |
| `head.nose` | `(0.000, 0.835, 0.135) m` | Local +Z faces forward | Nose/sensor |
| `head.mouth` | `(0.000, 0.785, 0.125) m` | Local +Z faces forward | Mouth/speaker |
| `head.ear.left` / `head.ear.right` | `(±0.150, 0.855, 0.000) m` | Local +Z faces forward | Matched ear pair |

The eye module's faceplate is part of the selected eye design, but its outside width, height, center, and mount plane are fixed so every faceplate sits on the same head. Nose, mouth, ears, and hairstyle remain separate choices. Feature geometry may change shape and surface detail; attachment datums may not drift by design.

## Asset and manifest contract

Each exported component must provide:

- A stable `componentId`, `slotId`, and `interfaceVersion`.
- One root frame at the slot's documented root datum, with no hidden scale transform.
- Named empty transform nodes for each socket, using the exact IDs above and the correct local transforms.
- A slot envelope and measured local-space bounds in meters.
- For every socket: profile ID, parent/child role, local translation, and normalized quaternion.
- A note for each intentional overlap or envelope exception; any approved exception must update this proposal's interface version and the asset compatibility rules.

Example metadata shape (illustrative):

```json
{
  "componentId": "torso-01",
  "slotId": "torso",
  "interfaceVersion": "pocket-pal-v1",
  "unit": "meter",
  "asset": "torso-01.glb",
  "bounds": { "min": [-0.205, -0.030, -0.150], "max": [0.205, 0.350, 0.170] },
  "sockets": {
    "shoulder.left": { "node": "socket_shoulder_left", "profile": "joint-medium-v1", "role": "parent" },
    "shoulder.right": { "node": "socket_shoulder_right", "profile": "joint-medium-v1", "role": "parent" }
  }
}
```

Socket node transforms are the single source of transform truth in the GLB; the manifest names the nodes and records their expected profile and role. The build-time validator reads the nodes and checks them against the shared landmarks, avoiding two independently edited copies of a socket transform.

## Assembly rule

Compose a child's root transform from its parent's socket frame and the child's matching socket frame:

`world(child.root) = world(parent.root) × local(parent.socket) × inverse(local(child.socket))`

The selected child receiver is therefore seated exactly on its parent joint frame. Apply transforms only; do not resize, deform, or search for a visually fitting position at runtime. If a part fails the interface checks, reject it from the catalog instead of adding per-recipe correction logic.

## Tolerance and validation proposal

- Socket origin: within **1 mm** of the canonical target.
- Socket orientation: within **1 degree** of the canonical frame.
- Root scale: exactly `(1, 1, 1)`; coordinates and bounds are in meters.
- Bounds: no vertex outside the slot envelope by more than **1 mm**.
- Contact: no unintended open gap at a joined cover/collar; intentional overlap is listed by socket and depth.
- Combinability: every option in one slot must pass with the common parent interface, without per-option offsets. Review all adjacent-part pairings before expanding the catalog, in line with Proposal 001 Q9.
- Face fit: every hairstyle, eye/faceplate, nose, mouth, and ear option is checked on the same head base and within the full avatar envelope.
- Assembly: a representative recipe is checked from front, side, and three-quarter views; inspect the maximum/minimum envelope combinations as well as a seeded sample.

The existing Pocket Pal PNG studies help judge visual style only. Modeling assets should be authored or measured against this document's coordinates and submitted with orthographic front/side views or an equivalent dimensioned report.

## Milestones

1. Resolve Q1–Q6 and record the accepted interface version.
2. Make a dimensioned head base, torso, one leg pair, and one arm pair using the proposed datums and profiles.
3. Assemble the four representative assets with all face attachments and inspect joints from front, side, and three-quarter views.
4. Adjust shared dimensions once if needed, then freeze `pocket-pal-v1`; do not tune individual variants to compensate for a drifting interface.
5. Add the remaining options and automatically validate IDs, units, bounds, socket presence, transforms, profiles, and all pairwise contacts before counting recipes toward the million target.

## Risks and mitigations

- **The proposed 1 m silhouette does not match later art direction.** Confirm the canonical scale and landmarks on the representative set before full production; changing the shared scale later requires a new interface version.
- **Fixed envelopes constrain distinctive components.** Review the 27 Pocket Pal concept studies against the bounds first, then change shared limits once rather than allowing individual exceptions.
- **Raster studies are mistaken for dimensioned source assets.** Label them as visual references and require actual mesh bounds and socket nodes for catalog acceptance.
- **Ball-cover intersections look like clipping.** Treat the visible joint cover and receiver collar as a shared visual system; review every connected slot pairing and document intentional overlaps.
- **A later renderer or animation layer interprets transforms differently.** Keep socket frames in the versioned asset format and use the same frame-composition rule in the renderer adapter.

## Decisions requested

Review Q1–Q6, especially canonical height, fixed versus articulated joints, and acceptance of the proposed slot envelopes and socket diameters. Once approved, use the selected values as the single target for the representative mesh set before producing the full component catalog.
