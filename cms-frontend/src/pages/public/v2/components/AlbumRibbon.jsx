import { ALBUMS } from '../data';

export default function AlbumRibbon({ photos = [], year = 2026 }) {
  return (
    <ul className="v2-ribbon">
      {photos.map((photo) => (
        <li key={photo.slug} className="v2-ribbon-item">
          <img
            src={photo.src}
            srcSet={photo.srcSet}
            sizes="(max-width: 700px) 70vw, 320px"
            width={photo.width}
            height={photo.height}
            alt={photo.alt}
            decoding="async"
          />
          <span className="v2-ribbon-year">{year}</span>
        </li>
      ))}
    </ul>
  );
}

export const RIBBON_PHOTOS = ALBUMS[0].photos.slice(0, 8);
