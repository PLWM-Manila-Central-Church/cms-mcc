import { Link } from 'react-router-dom';
import { ALBUMS } from '../../data';
import { v2Path } from '../../base';

export default function AlbumSection() {
  const album = ALBUMS[0];
  const congregation = album.photos[0];
  const candlelight = album.photos.find(({ slug }) => slug.startsWith('pn-04-'));

  return (
    <section className="v2-praise-feature" aria-labelledby="v2-album-heading">
      <h2 id="v2-album-heading">Praise Night</h2>
      <p className="v2-praise-theme">{album.theme}</p>

      <div className="v2-praise-photos">
        {[congregation, candlelight].filter(Boolean).map((photo, index) => (
          <figure className="v2-praise-photo" key={photo.slug}>
            <img
              src={photo.src}
              srcSet={photo.srcSet}
              sizes={index === 0 ? '(max-width: 760px) 100vw, 55vw' : '(max-width: 760px) 33vw, 22vw'}
              width={photo.width}
              height={photo.height}
              alt={photo.alt}
              loading="lazy"
              decoding="async"
            />
          </figure>
        ))}
      </div>

      <Link className="v2-btn v2-praise-action" to={v2Path('/album')}>Explore Praise Night</Link>
    </section>
  );
}
