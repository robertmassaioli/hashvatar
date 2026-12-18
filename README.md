# Meshvatar

Meshvatar is a client-side project for deterministic, modular 3D avatars. It
keeps the reusable hash-selection library separate from its browser demo:

- [Open the live demo](https://robertmassaioli.github.io/meshvatar/), deployed
  to GitHub Pages from the `main` branch.

- [`packages/meshvatar`](./packages/meshvatar/) is a dependency-free TypeScript
  library that maps a SHA-256 digest to component and palette IDs. Its build
  publishes ESM JavaScript and generated TypeScript declarations.
- The repository root is a React and Vite demo app that builds the selected Meshvatar
  from 119 component choices and eight color palettes. The catalog has
  401,790,034,800 possible component-and-palette recipes.

The geometry is authored in TypeScript with Three.js primitives and shared
materials. Named sockets follow [Proposal 002](./ai/proposals/002-component-interfaces.md).
Enter a 64-character hexadecimal SHA-256 digest to choose an avatar. The demo
also offers camera presets, part visibility, free orbit/zoom, and PNG capture.
Pose examples are recorded separately in [Proposal 003](./ai/proposals/003-pose-catalog.md);
the current models are still fixed-pose and need a rig adapter before they can
move.

## Run locally

Requires Node.js 20.19+ or 22.12+.

```sh
npm install
npm run dev
```

Create a production build with:

```sh
npm run build
```

## Remote development URL

To serve the Vite app through a branch-specific Cloudflare Tunnel, install and
authenticate `cloudflared`, then run:

```sh
./scripts/dev-environment.sh start
```

The script serves this static client at `https://meshvatar-<branch>.rmdev.uk`.
Use `./scripts/dev-environment.sh status` to inspect it and
`./scripts/dev-environment.sh stop` to stop it. This requires `rmdev.uk` to be
active in the Cloudflare account used by `cloudflared`. Logs and process state
are kept in the ignored `.dev-environment/` directory.

Project proposals and design notes live in [`ai/`](./ai/README.md).

The library API and its input/output contract are documented in
[`packages/meshvatar/API.md`](./packages/meshvatar/API.md). The demo build uses
relative asset URLs so it can be hosted under a project path on GitHub Pages.

## License

Meshvatar's original source code and model assets are licensed under the MIT
License. This includes the procedural 3D component designs and bundled geometry,
and permits commercial use of the library and avatars assembled from those
assets, subject to the MIT notice requirement. Third-party dependencies and
content with separate notices retain their own licenses. The license does not
grant rights to Meshvatar trademarks or branding.
