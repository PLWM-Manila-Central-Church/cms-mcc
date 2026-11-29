import { useState } from 'react';

export default function MediaCover({ src, className = '' }) {
  const [failedSrc, setFailedSrc] = useState(null);
  const showThumbnail = src && src !== failedSrc;

  return (
    <span className={`v2-media-cover ${className}`.trim()} aria-hidden="true">
      {showThumbnail ? (
        <img
          key={src}
          className="v2-media-cover-image"
          src={src}
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
          onError={() => setFailedSrc(src)}
        />
      ) : (
        <img className="v2-media-cover-logo" src="/v2/mcc-white.png" alt="" aria-hidden="true" />
      )}
    </span>
  );
}
