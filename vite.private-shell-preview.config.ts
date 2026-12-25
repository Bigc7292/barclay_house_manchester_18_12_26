import {defineConfig} from 'vite';import react from '@vitejs/plugin-react';import path from 'node:path';
/** Separate loopback QA bundle, no public dir, no app routes or assets copied. */
export default defineConfig({root:path.resolve('private-shell-preview'),publicDir:false,plugins:[react()],build:{outDir:path.resolve(process.env.BH_PRIVATE_SHELL_DIST??'private-shell-preview-dist'),emptyOutDir:false}});
