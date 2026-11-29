import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// Standalone public-site build.
//
// Produces a bundle that contains only the public church pages: no management
// system, no auth screens, and no member portal. The same V2 components are
// reused from src/pages/public/v2. This build serves them at the site root.
const OUT_DIR = 'build-public';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'REACT_APP_');

  return {
    plugins: [
      react(),
      {
        // Vite names the emitted HTML after the input file. Serve it as
        // index.html so the deployment root resolves without extra rewrites.
        name: 'public-site-index-html',
        closeBundle() {
          const out = path.resolve(process.cwd(), OUT_DIR);
          const from = path.join(out, 'index.public.html');
          const to = path.join(out, 'index.html');
          if (fs.existsSync(from)) fs.renameSync(from, to);
        },
      },
    ],
    define: {
      'import.meta.env.VITE_PUBLIC_BASE': JSON.stringify(''),
      'process.env.REACT_APP_API_URL': JSON.stringify(env.REACT_APP_API_URL || '/api'),
      'process.env.PUBLIC_URL': JSON.stringify(''),
    },
    build: {
      outDir: OUT_DIR,
      assetsDir: 'assets',
      emptyOutDir: true,
      rollupOptions: {
        input: 'index.public.html',
      },
    },
  };
});
