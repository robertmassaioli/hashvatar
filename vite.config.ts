import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  // Keep built URLs relative so the demo can be hosted below a GitHub Pages path.
  base: './',
  plugins: [react()],
  server: {
    // Permit the branch-specific rmdev.uk hostnames used by the dev tunnel.
    allowedHosts: ['.rmdev.uk'],
  },
});
