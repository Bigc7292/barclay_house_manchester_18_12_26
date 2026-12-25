import { defineConfig } from 'vite';
// Build-check only; actual same-origin assets served in ordinary dev mode.
export default defineConfig({publicDir:false,build:{rollupOptions:{input:'lower-gf-worker-review.html'}}});
