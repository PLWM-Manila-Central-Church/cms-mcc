import { describe, test, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { ALBUMS, humanizeAlt } from './album';

describe('album manifest', () => {
  test('has 22 photos with alt text and both widths', () => {
    const photos = ALBUMS[0].photos;
    expect(photos).toHaveLength(22);
    for (const photo of photos) {
      expect(photo.alt.length).toBeGreaterThan(10);
      expect(photo.srcSet).toMatch(/-800\.webp 800w, .*-1600\.webp 1600w$/);
    }
  });

  test('every referenced file exists and is under 200 KB', () => {
    for (const photo of ALBUMS[0].photos) {
      const rels = [photo.src, photo.srcSet.split(', ')[0].split(' ')[0]];
      for (const rel of rels) {
        const abs = path.join(process.cwd(), 'public', rel.replace(/^\//, ''));
        expect(fs.existsSync(abs)).toBe(true);
        expect(fs.statSync(abs).size).toBeLessThan(200 * 1024);
      }
    }
  });

  test('humanizeAlt turns a filename into readable alt text', () => {
    expect(humanizeAlt('PN-04_Choir_WomensCandlelight.jpg')).toBe('Choir — womens candlelight');
    expect(humanizeAlt('PN-17_Backstage_MensGroup_HeartSigns.jpg')).toBe(
      'Backstage — mens group heart signs'
    );
  });
});
