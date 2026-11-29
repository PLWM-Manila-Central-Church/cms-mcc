export default function PhotoStage({ scene, activeAlbum, onOpen }) {
  const displayed = scene.layers[scene.front];
  const album = displayed?.album ?? activeAlbum;
  if (!album) return null;

  const count = album.photos.length;
  const countLabel = count === 1 ? '1 photo' : `${count} photos`;

  return (
    <section className="v2-photo-stage" aria-label="Featured year" data-cover-key={displayed?.album.key}>
      <div className="v2-stage-frame">
        {scene.layers.map((layer, index) => {
          const front = index === scene.front;
          return (
            <div key={index} className="v2-stage-layer" data-front={front} aria-hidden={!front}>
              {layer?.cover && (
                <img
                  src={layer.cover.src}
                  width={layer.cover.width}
                  height={layer.cover.height}
                  alt={layer.cover.alt}
                  decoding="async"
                  draggable={false}
                />
              )}
            </div>
          );
        })}
        {displayed && !displayed.cover && <p className="v2-stage-message">Photo preview is unavailable.</p>}
      </div>
      <div className="v2-stage-caption">
        <div>
          <p className="v2-stage-year">{album.key.startsWith('year-') ? album.year : album.title}</p>
          <p>{countLabel}</p>
        </div>
        <button
          type="button"
          className="v2-btn v2-btn--ghost"
          aria-label={`View photos from ${album.key.startsWith('year-') ? album.year : album.title}`}
          onClick={(event) => onOpen(album, event.currentTarget)}
        >
          View photos
        </button>
      </div>
    </section>
  );
}
