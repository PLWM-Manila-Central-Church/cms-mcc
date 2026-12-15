import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const vercelConfig = JSON.parse(fs.readFileSync(path.join(projectRoot, 'vercel.json'), 'utf8'));

describe('Vercel release and preview routing', () => {
  it('uses the Vite build output with same-origin API routing', () => {
    expect(vercelConfig.framework).toBe('vite');
    expect(vercelConfig.installCommand).toBe('npm ci');
    expect(vercelConfig.buildCommand).toBe('npm run build');
    expect(vercelConfig.outputDirectory).toBe('build');
  });

  it('forwards API requests only on the canonical production hostname', () => {
    const [productionRoute, previewRoute] = vercelConfig.rewrites;
    expect(productionRoute.has).toContainEqual({ type: 'host', value: 'cms-mcc.vercel.app' });
    expect(productionRoute.destination).toBe('https://plwm-mcc-api.onrender.com/api/:path*');
    expect(previewRoute.source).toBe('/api/:path*');
    expect(previewRoute.destination).toBe('/api/preview-unhandled');
  });

  it('marks every non-production host as non-indexable', () => {
    expect(vercelConfig.headers[0].missing).toContainEqual({ type: 'host', value: 'cms-mcc.vercel.app' });
    expect(vercelConfig.headers[0].headers).toContainEqual({ key: 'X-Robots-Tag', value: 'noindex, nofollow' });
  });
});
