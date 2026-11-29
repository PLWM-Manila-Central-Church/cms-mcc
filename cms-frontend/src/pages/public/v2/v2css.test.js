import { describe, test, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const cssPath = path.join(process.cwd(), 'src/pages/public/v2/v2.css');

describe('v2 stylesheet', () => {
  test('is scoped and defines the type scale', () => {
    const css = fs.readFileSync(cssPath, 'utf8');
    expect(css).toMatch(/\.v2-root h1 \{ font-size: clamp\(2\.2rem/);
    expect(css).toMatch(/\.v2-root h2 \{ font-size: clamp\(1\.55rem/);
    expect(css).toMatch(/--v2-blue: #124d8c/);
    expect(css).toMatch(/\.v2-root/);
    expect(css).not.toMatch(/^body\s*\{/m);
    expect(css).not.toMatch(/^html\s*\{/m);
  });
});
