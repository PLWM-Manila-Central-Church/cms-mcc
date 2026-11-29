export default function CollectionsStrip({ collections = [], activeKey, onOpen }) {
  if (collections.length === 0) return null;

  return (
    <section className="v2-collections" id="other-collections" aria-labelledby="v2-collections-heading">
      <div className="v2-wrap">
        <h2 id="v2-collections-heading">Other collections</h2>
        <ul className="v2-collection-list">
          {collections.map((collection) => {
            const cover = collection.photos[0];
            const count = collection.photos.length;
            return (
              <li
                key={collection.id}
                className="v2-collection"
                data-album-chapter={collection.key}
                data-active={collection.key === activeKey}
              >
                <button
                  type="button"
                  className="v2-collection-open"
                  aria-label={`Open ${collection.title}`}
                  onClick={(event) => onOpen?.(collection, event.currentTarget)}
                >
                  <img src={cover.src} width={cover.width} height={cover.height} alt="" loading="lazy" decoding="async" />
                  <span className="v2-collection-meta">
                    <strong>{collection.title}</strong>
                    <span>{count} {count === 1 ? 'photo' : 'photos'} · {collection.year}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
