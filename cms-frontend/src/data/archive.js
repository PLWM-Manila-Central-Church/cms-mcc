import RAW from './archive.generated.json';

/**
 * Archive data, normalised once.
 * Each photo carries everything the helix needs: year, position, src and alt.
 */
export const YEARS = RAW.map(({ year, photos }) => ({
  year,
  photos: photos.map((photo, index) => ({
    ...photo,
    year,
    index: index + 1,
    src: `/album/${year}/${photo.file}`,
    alt: `Praise Night ${year} — photograph ${index + 1}`,
  })),
}));

export const totalPhotos = YEARS.reduce((sum, entry) => sum + entry.photos.length, 0);

export const altFor = (photo) => photo.alt;

export const yearEntry = (year) => YEARS.find((entry) => entry.year === Number(year));

export const yearCover = (year) => yearEntry(year)?.photos[0];

/** One lead photograph plus up to `size - 1` companions for a year chapter. */
export function clustersFor(year, size = 3) {
  const entry = yearEntry(year);
  if (!entry) return { lead: null, companions: [] };
  const [lead, ...rest] = entry.photos;
  return { lead, companions: rest.slice(0, Math.max(0, size - 1)) };
}
