import { useLayoutEffect, useRef, useState } from 'react';
import Modal from '../../blocks/Modal';

export default function PhotoGallery({ album, onClose, returnFocus }) {
  const { photos, title } = album;
  const [selected, setSelected] = useState(null);
  const gallery = useRef(null);
  const countLabel = photos.length === 1 ? '1 photo' : `${photos.length} photos`;
  const previousTile = useRef(null);
  const gridScroll = useRef(0);
  const photoHeading = useRef(null);
  const thumbnails = useRef([]);
  const showingPhoto = selected !== null;

  useLayoutEffect(() => {
    const scrollArea = gallery.current;
    if (showingPhoto) {
      scrollArea.scrollTop = 0;
      photoHeading.current?.focus({ preventScroll: true });
    } else if (previousTile.current !== null) {
      scrollArea.scrollTop = gridScroll.current;
      thumbnails.current[previousTile.current]?.focus({ preventScroll: true });
    }
  }, [showingPhoto]);

  function viewPhoto(index) {
    previousTile.current = index;
    gridScroll.current = gallery.current.scrollTop;
    setSelected(index);
  }

  function move(step) {
    setSelected((index) => Math.max(0, Math.min(photos.length - 1, index + step)));
  }

  function handleKeys(event) {
    if (!showingPhoto) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      move(event.key === 'ArrowLeft' ? -1 : 1);
    }
  }

  return (
    <Modal
      title={title}
      summary={countLabel}
      onDismiss={onClose}
      onEscape={showingPhoto ? () => setSelected(null) : onClose}
      onKeyDown={handleKeys}
      returnFocus={returnFocus}
      className="v2-gallery-dialog v2-dark"
    >
      <div className="v2-gallery-body" ref={gallery}>
        {showingPhoto ? (
          <div className="v2-photo-view">
            <div className="v2-photo-toolbar">
              <button type="button" className="v2-btn v2-btn--ghost" onClick={() => setSelected(null)}>
                Back to photos
              </button>
              <p role="status" tabIndex={-1} ref={photoHeading}>Photo {selected + 1} of {photos.length}</p>
            </div>
            <figure className="v2-photo-view-image">
              <img
                key={photos[selected].src}
                src={photos[selected].src}
                alt={photos[selected].alt}
                width={photos[selected].width}
                height={photos[selected].height}
                draggable={false}
                decoding="async"
              />
            </figure>
            {photos.length > 1 && (
              <div className="v2-photo-controls">
                <button type="button" className="v2-btn v2-btn--ghost" aria-disabled={selected === 0} onClick={() => move(-1)}>
                  Previous
                </button>
                <button type="button" className="v2-btn v2-btn--ghost" aria-disabled={selected === photos.length - 1} onClick={() => move(1)}>
                  Next
                </button>
              </div>
            )}
          </div>
        ) : (
          <ul className="v2-thumbnail-grid">
            {photos.map((photo, index) => (
              <li key={photo.src}>
                <button
                  type="button"
                  ref={(element) => { thumbnails.current[index] = element; }}
                  aria-label={`View photo ${index + 1}`}
                  onClick={() => viewPhoto(index)}
                >
                  <img src={photo.src} width={photo.width} height={photo.height} alt={photo.alt} loading="lazy" draggable={false} decoding="async" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Modal>
  );
}
