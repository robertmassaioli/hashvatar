# Project brief

## Purpose

Generate repeatable full-body 3D avatars from an input hash, in the spirit of
RoboHash. Avatars are assembled from selectable legs, torso, arms, hairstyle,
robot eyes, nose, mouth, and ears, with color variation. The browser frontend
constructs and displays the avatar; a backend is not required.

## Goals

- Build a browser experience that deterministically maps a hash to a 3D avatar.
- Create a reusable component asset set with at least one million possible
  combinations.
- Provide a 3D camera view and a 2D screenshot option.

## Non-goals

- The proof of concept does not require a backend.
- Avatar animation and editable 3D model export are not yet in scope.

## Constraints

- The same hash and published generator version should select the same
  components and colors; prepublication development builds may change.
- The POC must work on desktop and mobile; exact device/browser baselines will
  be set during the assembly benchmark. Three.js is the selected renderer; asset
  format remains open. Pocket Pal is the selected visual direction for the
  first catalog.

## Current status

The initial scope proposal is [001-modular-3d-avatars.md](./proposals/001-modular-3d-avatars.md).
The follow-up proposal for Pocket Pal component interfaces and dimensions is
[002-component-interfaces.md](./proposals/002-component-interfaces.md).
No generator has been implemented.
