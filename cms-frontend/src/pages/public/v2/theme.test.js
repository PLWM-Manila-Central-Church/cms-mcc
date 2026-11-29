import { describe, test, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { C } from './theme';

describe('V2 logo palette', () => {
  test('the shared stylesheet and artwork use the same colors', () => {
    const css = readFileSync('src/pages/public/v2/v2.css', 'utf8');
    expect(C.blue).toBe('#124d8c');
    expect(C.sky).toBe('#52b5e7');
    for (const [name, value] of Object.entries(C)) {
      expect(css).toContain(`--v2-${name}: ${value};`);
    }
  });
});
