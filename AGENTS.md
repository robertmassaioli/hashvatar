# Agent notes

## Preview the website

- Run `npm run dev` to start Vite on the local development server.
- For a branch-specific public preview on `rmdev.uk`, run
  `./scripts/dev-environment.sh start`.
- The public hostname is `https://meshvatar-<branch-slug>.rmdev.uk`; for
  example, branch `codex/integration-guide` uses
  `https://meshvatar-integration-guide.rmdev.uk`.
- Check managed processes and the assigned port with
  `./scripts/dev-environment.sh status`.
- Stop the branch's Vite server and Cloudflare Tunnel with
  `./scripts/dev-environment.sh stop`.

The remote development script exposes this branch's local Vite app through
Cloudflare Tunnel and records its process state and logs in the ignored
`.dev-environment/` directory.
