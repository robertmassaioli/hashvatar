# Hashvatar

Hashvatar is a client-side experiment in deterministic, modular 3D avatars.
This first built result assembles one Pocket Pal model in the browser from nine
component slots: legs, torso, arms, head shell, crest, eyes and visor, nose,
mouth, and ears.

The geometry is authored in JavaScript with Three.js primitives and shared
materials. Named sockets follow the dimensions in [Proposal 002](./ai/proposals/002-component-interfaces.md).
At startup, the prototype checks all 11 parent/child socket pairs against the
1 mm position tolerance, then renders the assembled model. Use the inspector to
hide parts, drag to orbit, pinch or scroll to zoom, and save a 2D PNG.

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

Project proposals and design notes live in [`ai/`](./ai/README.md).
