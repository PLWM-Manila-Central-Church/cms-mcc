import generated from './album.generated.json';

const titleCase = (word) => word.charAt(0).toUpperCase() + word.slice(1);

/**
 * "PN-04_Choir_WomensCandlelight.jpg" → "Choir — womens candlelight"
 * The filename taxonomy is subject_pose, so the alt text can stay honest
 * without inventing scene descriptions nobody verified.
 */
export function humanizeAlt(file) {
  const parts = file.replace(/\.\w+$/, '').split('_');
  const subject = parts[1] || 'Praise Night';
  const poseRaw = parts.slice(2).join(' ');
  const pose = poseRaw.replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase().trim();
  return pose ? `${subject} — ${pose}` : subject;
}

export function photoFor(entry) {
  return {
    slug: entry.slug,
    src: `/album/2026/${entry.slug}-1600.webp`,
    srcSet: `/album/2026/${entry.slug}-800.webp 800w, /album/2026/${entry.slug}-1600.webp 1600w`,
    width: entry.width,
    height: entry.height,
    alt: humanizeAlt(entry.file),
  };
}

const photos = generated.map(photoFor);

export const ALBUMS = [
  {
    year: 2026,
    title: 'Praise Night',
    theme: 'Through the Wilderness into the Land of Praise and Thanksgiving',
    cover: photos[0]?.src,
    photos,
  },
];

export const ALL_PHOTOS = photos;
