# Proposal 003: Robot poses and camera views

## Open questions

### Q1. Which coordinate convention should pose records use?

**Why it matters:** Pose data needs one interpretation across authored rigs and runtime adapters.

**Worked example:** A wave stored as `-1.2` around Z raises an arm only if every adapter agrees on local axes, handedness, and the sign used for the avatar's left side.

**Options:**

- **A — Local joint rotations:** Store local XYZ Euler rotations in radians relative to each neutral rig pivot, plus optional local translation offsets in meters. This is compact and easy to author, but adapters must map semantic pivots consistently.
- **B — World-space transforms:** Store each pivot's world transform in the canonical avatar frame. This is explicit for a single rig, but parent motion must be recomputed and reused across differing component proportions.
- **C — Normalized controls:** Store unitless controls such as arm raise `0..1` and resolve them per rig. This supports limit-aware adaptation, but requires a control vocabulary and more adapter logic.

**Recommendation: A — Local joint rotations.** Use radians and meters, matching Proposal 002's physical scale and keeping poses independent of a specific mesh. Establish a pivot contract before animation; switch to normalized controls only if adapters need materially different joint limits.

### Q2. Should poses affect deterministic avatar identity?

**Why it matters:** The same digest should continue to describe the same avatar even when a user changes how it is presented.

**Worked example:** If a user selects `wave` from a viewer menu, a new avatar hash should not be required and the selected components should remain identical.

**Options:**

- **A — Display state only:** Pose and camera are optional presentation parameters outside Proposal 001's hash-to-component mapping. This preserves existing identity semantics, but the chosen presentation must be saved separately when reproducing a screenshot.
- **B — Hash-selected defaults:** Derive a default pose and view from separate hash domains. This makes a full presentation reproducible from one digest, but ties a display choice to identity and changes the published mapping contract.
- **C — Versioned presentation seed:** Keep component identity stable but allow an optional second seed to choose pose/view. This is reproducible, but adds another public input and persistence requirement.

**Recommendation: A — Display state only.** Camera angle is explicitly a viewer choice, not identity. Keep poses outside the canonical hash mapping too; a future product can add an optional presentation seed without changing the component recipe.

### Q3. How much articulation belongs in the first pose-capable catalog?

**Why it matters:** A pose record alone cannot move geometry: a rig needs pivots, hierarchy, and validated motion limits.

**Worked example:** The current component groups assemble in a fixed pose. A `wave` record cannot lift a hand until the selected arm and torso geometry is exposed beneath a shared shoulder and elbow pivot hierarchy.

**Options:**

- **A — Semantic pivots with adapter:** Define pivots for head, torso, paired upper/lower arms, and paired upper/lower legs. Keep poses declarative; a separate rig adapter maps current or future component geometry to them. This creates a useful pose vocabulary, but does not animate today's assets by itself.
- **B — Full production rig now:** Require every component to ship skinning or a complete articulated hierarchy. This enables immediate animation, but expands the static catalog scope and requires redesigning assets that were authored for fixed assembly.
- **C — Upper-body subset:** Start with head and arm pivots only. This is cheaper, but creates poses that cannot express full-body stance and may require a later schema break.

**Recommendation: A — Semantic pivots with adapter.** It creates a stable data contract without claiming existing static geometry can articulate. A later implementation must add adapter and asset work, and validate that parts remain visually coherent through approved ranges.

## Status and scope

**Status:** Proposal for review  
**Date:** 2026-12-14  
**Related proposals:** [001: Modular deterministic 3D avatars](./001-modular-3d-avatars.md); [002: Pocket Pal component interfaces and dimensions](./002-component-interfaces.md)

This proposal adds two related but distinct presentation concepts: reusable **robot poses**, which describe joint transforms and communicate personality, and **camera/view presets**, which place the viewer around the avatar. They are presentation state, not selected body or face components.

Proposal 002 explicitly scopes the POC to fixed-pose digital joints and excludes runtime articulation, inverse kinematics, and animation-ready rigs. Proposal 003 supersedes that non-goal only as a future design direction and extends Proposal 002's static interface with a proposed semantic pivot and rig-adapter layer. It does **not** assert that current fixed-pose assets expose the hierarchy or pivots needed to animate. Current static assets remain valid and must continue to assemble and render unchanged; until assets and an adapter are added, pose records are descriptive data only.

## Goals

- Define reusable, named poses that communicate a simple personality or action.
- Define repeatable camera views for front, three-quarter, profile, rear, and close-up inspection.
- Keep view selection independent from avatar identity and component selection.
- Describe transforms in Proposal 002's coordinate frame and meter scale, with rotations in radians.
- Make a future adapter boundary explicit without altering current model factories or static geometry.

## Non-goals

- Implementing a rig, animation player, IK solver, or interactive pose editor in the current POC.
- Requiring skinning, joints, or pose-specific variants from existing assets.
- Changing Proposal 001's hash-to-component mapping, component counts, or published identity rules.
- Making camera position or pose a hidden component-selection input.

## Proposed data contract

### Coordinate and transform conventions

Use Proposal 002's right-handed frame: +Y up, +Z toward the avatar front, and +X toward the avatar's left. Coordinates and translation offsets are meters. Pose rotations are local XYZ Euler angles in radians relative to a future rig adapter's neutral joint frames. Euler angles are an authoring interchange format only; an adapter may convert them to quaternions for runtime composition. Positive/negative rotation meaning must be verified against the adapter's mapped axes before catalog approval.

Every pose contains transforms for named semantic pivots: `head`, `torso`, `leftUpperArm`, `leftLowerArm`, `rightUpperArm`, `rightLowerArm`, `leftUpperLeg`, `leftLowerLeg`, `rightUpperLeg`, and `rightLowerLeg`. Missing overrides mean zero rotation and translation. Each pose has a stable ID, label, and short intent description. Initial examples are `neutral`, `wave`, `curious`, and `proud`.

The initial schema deliberately excludes per-pose mesh selection, scale, facial morphs, and timing. Pose authors provide local rotation and translation; the rig adapter owns pivot placement, hierarchy, joint limits, and conversion to renderer transforms. Pose values are proposals, not universal mechanical limits.

### Camera/view presets

A camera preset has a stable ID, label, camera position, target position (both meters in the canonical frame), and field of view in degrees. Initial views are `front`, `three-quarter`, `profile`, `rear`, and `close-up`. A view preset may be selected, changed, or omitted without modifying the hash, component recipe, or avatar identity. The viewer may still support free orbit/zoom and reset; presets are named starting positions, not restrictions.

Camera preset values describe a viewer setup and do not alter geometry. They should be validated against the assembled avatar bounds so a close-up or rear view does not clip or point away from the character.

### Relationship to component datums

Proposal 002's attachment sockets and named face datums define where static components connect in the canonical **neutral** avatar. They remain the source of truth for unposed assembly. A future rig adapter maps semantic pivots to articulated geometry while preserving the canonical socket locations in neutral pose. Pose offsets are applied after static component assembly, in the rig hierarchy; they do not replace socket transforms or introduce per-component fitting offsets. Camera target defaults may use Proposal 002 landmarks and bounds, but camera values remain viewer data.

The initial catalog in `src/poses/index.js` is data-only JavaScript with JSDoc typedefs. It is not consumed by model factories or the demo. A dedicated adapter and rig-capable assets are prerequisites for visible movement.

## Compatibility and migration

- Existing assets with no rig metadata continue to render in their fixed neutral arrangement.
- A consumer that cannot apply poses ignores pose data and uses neutral static geometry.
- Do not reinterpret a static component's root or socket transform as a joint pivot.
- Rig-capable assets must declare how their semantic pivots map to Proposal 002 datums and preserve neutral assembly before they can opt into poses.
- Pose and camera identifiers are catalog data. Changing camera presets cannot change a component recipe. If a future published pose catalog needs reproducibility, version that presentation catalog separately from the hash-to-component mapping.

## Risks and mitigations

- **Data looks like working animation before a rig exists.** Label pose data as declarative and require an adapter before promising visible articulation.
- **Pose values collide with component geometry.** Establish joint limits and validate every enabled pose against representative component combinations once a rig exists.
- **Left/right conventions invert.** Use the avatar-perspective side names from Proposal 002 and test an asymmetric pose such as `wave` in front and profile views.
- **Camera targets clip the avatar.** Check each preset against canonical and assembled bounds; preserve free orbit and zoom as alternatives.
- **Presentation changes are mistaken for identity changes.** Keep pose and camera out of hash derivation and component recipe serialization.

## Validation and next steps

1. Resolve Q1–Q3 and record the accepted pivot/adapter contract.
2. Keep current static assembly valid when pose data is absent or unsupported.
3. When a rig is implemented, validate neutral-pose alignment against Proposal 002 sockets and datums before enabling non-neutral poses.
4. Exercise each pose on representative component combinations, inspect collisions and range limits, and check asymmetric side naming from multiple views.
5. Verify camera preset framing against avatar bounds and confirm that changing a preset leaves the same hash's component recipe unchanged.
