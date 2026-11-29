import { describe, test, expect } from 'vitest';
import raw from './archive.generated.json';
import { YEARS, totalPhotos, yearCover, altFor, clustersFor } from './archive';

describe('archive manifest', () => {
  test('every photo has the fields the helix needs', () => {
    const photos = raw.flatMap((entry) => entry.photos);
    expect(photos.length).toBe(296);
    photos.forEach((photo) => {
      expect(typeof photo.file).toBe('string');
      expect(photo.file.endsWith('-1200.webp')).toBe(true);
      expect(photo.width).toBeGreaterThan(0);
      expect(photo.height).toBeGreaterThan(0);
      expect(photo.width).toBeLessThanOrEqual(1200);
      expect(photo.height).toBeLessThanOrEqual(1200);
    });
  });

  test('years are unique and strictly newest-first', () => {
    const years = raw.map((entry) => entry.year);
    expect(new Set(years).size).toBe(years.length);
    const sorted = [...years].sort((a, b) => b - a);
    expect(years).toEqual(sorted);
  });

  test('keeps the edge cases: one photo in 2003, twenty-two in 2026', () => {
    expect(raw.find((e) => e.year === 2003).photos).toHaveLength(1);
    expect(raw.find((e) => e.year === 2026).photos).toHaveLength(22);
  });
});

describe('archive API', () => {
  test('exposes 23 year chapters newest first', () => {
    expect(YEARS).toHaveLength(23);
    expect(YEARS[0].year).toBe(2026);
    expect(YEARS[1].year).toBe(2024);
    expect(YEARS[YEARS.length - 1].year).toBe(2003);
  });

  test('totalPhotos is the sum of the archive', () => {
    expect(totalPhotos).toBe(296);
  });

  test('photos carry a resolvable src and generated alt text', () => {
    const photo = yearCover(2011);
    expect(photo.src).toBe(`/album/2011/${photo.file}`);
    expect(altFor(photo)).toBe('Praise Night 2011 — photograph 1');
  });

  test('clusters give a lead plus companions, and 2003 has none', () => {
    const cluster = clustersFor(2011);
    expect(cluster.lead).toBeTruthy();
    expect(cluster.companions).toHaveLength(2);

    const lonely = clustersFor(2003);
    expect(lonely.lead).toBeTruthy();
    expect(lonely.companions).toHaveLength(0);
  });
});
