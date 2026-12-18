# meshvatar

Build deterministic, modular Meshvatar robots from a SHA-256 digest. The package
provides a lightweight selection API, an optional Three.js model entry point
that dynamically loads selected components, and a `./worlds` subpath for
independently loaded display environments.

## Install

```sh
npm install meshvatar
```

For 3D model rendering, install Three.js too:

```sh
npm install three
```

## Select components from a hash

The root entry has no runtime dependencies and does not import Three.js:

```ts
import { selectMeshvatar } from 'meshvatar';

const ids = (prefix: string, count: number) =>
  Array.from({ length: count }, (_, index) => `${prefix}-${String(index + 1).padStart(2, '0')}`);

const catalog = {
  slots: {
    legs: ids('legs', 11),
    torso: ids('torso', 14),
    arms: ids('arms', 11),
    headShell: ids('head-shell', 15),
    antennae: ids('antennae', 11),
    hairstyle: ids('hairstyle', 15),
    robotEyes: ids('robot-eyes', 11),
    nose: ids('nose', 9),
    mouth: ids('mouth', 11),
    ears: ids('ears', 11),
  },
  palettes: ids('palette', 8),
};

const avatar = selectMeshvatar(
  'ac798d0faa3c383e0515e0130c94e010c592b552ab40f638041f1553fb66d2c5',
  catalog,
);
console.log(avatar.components, avatar.palette);
```

The same digest and catalog always produce the same IDs. Use `parseSha256Hex`
when you want a validated, lowercase `Sha256Hex` value before selection.

## Load a 3D avatar

Import the models subpath only in code paths that render 3D avatars. Its model
factories use literal dynamic imports, so bundlers can split model code and
fetch only the selected components:

```ts
import { selectMeshvatar } from 'meshvatar';
import { createMeshvatarAvatar } from 'meshvatar/models';

const selection = selectMeshvatar(hash, catalog);
const avatar = await createMeshvatarAvatar(selection);
scene.add(avatar.group);

// When finished with this avatar:
scene.remove(avatar.group);
avatar.dispose();
```

See [API.md](./API.md) for complete catalog requirements, exported types,
lower-level model loading, palette materials, and disposal details.

## Load a worldbox

The `meshvatar/worlds` subpath contains five procedural Three.js environments.
It loads only the selected worldbox and follows the browser's light/dark
preference by default:

```ts
import { loadMeshvatarWorld } from 'meshvatar/worlds';

const world = await loadMeshvatarWorld('orbital-dusk');
scene.background = world.background;
scene.add(world.group);

// Remove it from the scene before releasing its resources.
scene.remove(world.group);
world.dispose();
```

Pass `{ colorScheme: 'light' }` or `{ colorScheme: 'dark' }` to choose a fixed
appearance. A worldbox is independent of the avatar hash and can be switched
without rebuilding the avatar. When using a renderer that only draws on demand,
pass `onColorSchemeChange: () => renderer.render(scene, camera)` so system theme
changes redraw the scene.

## License

The original Meshvatar package source and model assets, including the bundled
procedural component geometry, are licensed under the MIT License. You may use
the library and those models in commercial projects and distribute avatars
assembled from them, provided you retain the copyright and license notice.
Third-party dependencies or content with separate notices retain their own
licenses. The MIT license does not grant rights to Meshvatar trademarks or
branding. See the included `LICENSE` file.
