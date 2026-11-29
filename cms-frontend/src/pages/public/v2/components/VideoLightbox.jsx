import Modal from '../blocks/Modal';
import EmbedFrame from '../blocks/EmbedFrame';
import { FILM } from '../content';

export default function VideoLightbox({ open, onClose, returnFocus }) {
  if (!open) return null;

  return (
    <Modal
      className="v2-film-dialog"
      title={FILM.title}
      summary={FILM.duration}
      onDismiss={onClose}
      returnFocus={returnFocus}
    >
      <div className="v2-dialog-player">
        <EmbedFrame
          id={FILM.videoId}
          title={FILM.title}
          playOnMount
          onRestore={onClose}
        />
      </div>
    </Modal>
  );
}
