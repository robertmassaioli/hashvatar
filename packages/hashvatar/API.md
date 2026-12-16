# Hashvatar selection API

`@hashvatar/hashvatar` selects component IDs from a SHA-256 digest without browser APIs, DOM access, Three.js, or runtime dependencies. Import `selectHashvatar` from the package entry point.

```js
import { selectHashvatar } from '@hashvatar/hashvatar';

const selection = selectHashvatar(sha256Hex, {
  slots: {
    legs: catalog.legs,
    torso: catalog.torso,
    arms: catalog.arms,
    headShell: catalog.headShell,
    antennae: catalog.antennae,
    hairstyle: catalog.hairstyle,
    robotEyes: catalog.robotEyes,
    nose: catalog.nose,
    mouth: catalog.mouth,
    ears: catalog.ears,
  },
  palettes: catalog.palettes,
});
```

## Input and catalog

The first argument must be exactly 64 hexadecimal characters, representing a SHA-256 digest. Uppercase and lowercase are accepted and normalized to lowercase before selection.

The catalog must provide ID arrays with these exact lengths: `legs` 11, `torso` 14, `arms` 11, `headShell` 15, `antennae` 11, `hairstyle` 15, `robotEyes` 11, `nose` 9, `mouth` 11, `ears` 11, and `palettes` 8. Each ID must be a unique, non-empty string within its array. The catalog owns the IDs; this package defines no component or palette asset IDs. Head shell, antennae, and face details are independently selectable.

Invalid digest type throws `TypeError`; a string that is not exactly 64 hexadecimal characters throws `RangeError`. Missing, incorrectly sized, or malformed catalog arrays throw `TypeError` with the relevant field in the message.

## Return value

The function returns `{ components, palette }`. `components` maps each of the ten slot names to one ID from the corresponding supplied array; `palette` is one ID from `catalog.palettes`.

## Determinism

Selections are synchronous and deterministic. The digest is canonicalized to lowercase. Each slot uses a separate domain label (`slot:<name>`), and palette selection uses `palette`, so changing the count or order of IDs in one slot does not change the selected index in another slot. Within a slot, array order defines the mapping from selected index to ID, so reordering that array can change its selected ID. The derivation is a stable, non-cryptographic 32-bit mixer; it is intended for deterministic variety, not security or proof of randomness. Slot definitions may change during the pre-publication POC; after publication, names, counts, and ordering become part of the stable selection contract.

## Illustrative result

The following IDs are fixture labels supplied by the caller. Use `legs-01` through `legs-11`, `torso-01` through `torso-14`, `arms-01` through `arms-11`, `head-shell-01` through `head-shell-15`, `antennae-01` through `antennae-11`, `hairstyle-01` through `hairstyle-15`, `robot-eyes-01` through `robot-eyes-11`, `nose-01` through `nose-09`, `mouth-01` through `mouth-11`, `ears-01` through `ears-11`, and `palette-01` through `palette-08` with this digest.

```text
ac798d0faa3c383e0515e0130c94e010c592b552ab40f638041f1553fb66d2c5
```

The selection is

```js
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
