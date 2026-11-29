import { Link } from 'react-router-dom';

export default function YearChapter({ entry, pinned, priority, active, onOpen }) {
  const { year, photos } = entry;
  const yearKey = `year-${year}`;
  const cover = photos[0];
  const countLabel = photos.length === 1 ? '1 photo' : `${photos.length} photos`;

  return (
    <section
      className="v2-ychapter"
      id={yearKey}
      data-album-chapter={yearKey}
      data-active={active}
      aria-labelledby={`${yearKey}-label`}
    >
      <div className="v2-year-copy">
        <h2 id={`${yearKey}-label`}>
          <Link to={`#${yearKey}`} aria-current={active ? 'location' : undefined}>{year}</Link>
        </h2>
        <p>{countLabel}</p>
        {!pinned && (
          <button
            type="button"
            className="v2-btn v2-btn--ghost"
            aria-label={`View photos from ${year}`}
            onClick={(event) => onOpen(event.currentTarget)}
          >
            View photos
          </button>
        )}
      </div>

      {!pinned && (
        <figure className="v2-year-cover">
          <img
            src={cover.src}
            width={cover.width}
            height={cover.height}
            alt={cover.alt}
            loading={priority ? 'eager' : 'lazy'}
            decoding="async"
          />
        </figure>
      )}
      <span className="v2-year-node" aria-hidden="true" />
    </section>
  );
}
