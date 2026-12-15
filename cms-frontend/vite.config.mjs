import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'REACT_APP_');
  const deploymentEnvironment = process.env.VERCEL_ENV || '';
  const isVercelBuild = process.env.VERCEL === '1' || Boolean(deploymentEnvironment);
  const previewFlag = env.REACT_APP_PREVIEW_MODE === 'true';

  if (deploymentEnvironment === 'production' && previewFlag) {
    throw new Error('REACT_APP_PREVIEW_MODE cannot be enabled for a Vercel production build.');
  }

  const isSyntheticPreview = previewFlag || deploymentEnvironment === 'preview';
  // All Vercel deployments use same-origin API paths. vercel.json sends only
  // the canonical production hostname to Render; every preview host is local.
  const apiUrl = isVercelBuild ? '/api' : (env.REACT_APP_API_URL || '');

  return {
    plugins: [react()],
    define: {
      // Keep existing local and Vercel API URL configuration working during
      // the toolchain transition. This URL is public and is not a secret.
      'process.env.REACT_APP_API_URL': JSON.stringify(apiUrl),
      'process.env.REACT_APP_PREVIEW_MODE': JSON.stringify(isSyntheticPreview ? 'true' : 'false'),
      'process.env.PUBLIC_URL': JSON.stringify(''),
    },
    server: {
      port: 3000,
      proxy: {
        '/api': {
          target: env.REACT_APP_API_PROXY_TARGET || 'http://127.0.0.1:5000',
          changeOrigin: true,
        },
      },
    },
    build: {
      outDir: 'build',
      assetsDir: 'assets',
      emptyOutDir: true,
    },
    test: {
      globals: true,
      environment: 'jsdom',
      setupFiles: ['./src/setupTests.js'],
      // Multi-step portal and form tests can exceed 15s under parallel jsdom load.
      testTimeout: 30000,
    },
  };
});
