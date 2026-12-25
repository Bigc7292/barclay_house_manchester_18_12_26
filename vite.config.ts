import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {omitTechnicalPlanPlugin} from './scripts/visitor-plan-assets.mjs';
import {unifiedOutputReviewPlugin,unifiedOutputSourceAlias} from './scripts/lgf-output-fixture-transform.mjs';

export default defineConfig(() => {
  // Pin the verified vendor transform in this release candidate; an explicit
  // build-time =0 retains the completely stock source/bundle as a rollback.
  const unifiedOutputReview = process.env.BH_LGF_UNIFIED_OUTPUT_REVIEW !== '0';
  return {
    plugins: [
      react(),
      tailwindcss(),
      unifiedOutputReviewPlugin(unifiedOutputReview),
      omitTechnicalPlanPlugin(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: [...(unifiedOutputReview?[unifiedOutputSourceAlias()]:[]),{find:'@',replacement:path.resolve(__dirname,'.')}],
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
