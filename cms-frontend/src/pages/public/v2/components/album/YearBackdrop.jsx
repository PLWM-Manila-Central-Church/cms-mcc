import { useEffect, useRef, useState } from 'react';

function decodeImage(src) {
  const image = new Image();
  if (typeof image.decode === 'function') {
    image.src = src;
    return image.decode().then(() => true, () => false);
  }
  return new Promise((resolve) => {
    image.onload = () => resolve(true);
    image.onerror = () => resolve(false);
    image.src = src;
  });
}

export function useAlbumScene(albums, activeKey) {
  const picks = useRef(new Map());
  const preloaded = useRef(new Map());
  const [scene, setScene] = useState({ front: 0, layers: [null, null] });

  useEffect(() => {
    const index = albums.findIndex((album) => album.key === activeKey);
    if (index < 0) return undefined;

    function pickBackdrop(album) {
      if (!picks.current.has(album.key)) {
        const sources = album.photos.length > 1 ? album.photos.slice(1) : album.photos;
        const photo = sources[Math.floor(Math.random() * sources.length)];
        picks.current.set(album.key, photo?.src);
      }
      return picks.current.get(album.key);
    }

    function load(src) {
      if (!src) return Promise.resolve(false);
      if (!preloaded.current.has(src)) {
        preloaded.current.set(src, decodeImage(src).then((ok) => {
          if (!ok) preloaded.current.delete(src);
          return ok;
        }));
      }
      return preloaded.current.get(src);
    }

    let canceled = false;
    const album = albums[index];
    const cover = album.photos[0];
    const backdrop = pickBackdrop(album);
    Promise.all([load(cover?.src), load(backdrop)]).then(([coverReady, backdropReady]) => {
      if (canceled) return;
      setScene((current) => {
        if (current.layers[current.front]?.album.key === activeKey) return current;
        const next = 1 - current.front;
        const layers = [...current.layers];
        layers[next] = {
          album,
          cover: coverReady ? cover : null,
          backdrop: backdropReady ? backdrop : null,
        };
        return { front: next, layers };
      });
      for (const neighbor of [albums[index - 1], albums[index + 1]]) {
        if (neighbor) {
          load(neighbor.photos[0]?.src);
          load(pickBackdrop(neighbor));
        }
      }
    });

    return () => { canceled = true; };
  }, [activeKey, albums]);

  return scene;
}

export default function YearBackdrop({ scene }) {
  return (
    <div className="v2-backdrop" aria-hidden="true" data-backdrop-key={scene.layers[scene.front]?.album.key}>
      <div className="v2-backdrop-viewport">
        {scene.layers.map((layer, index) => (
          <div className="v2-backdrop-layer" key={index} data-front={index === scene.front}>
            {layer?.backdrop && <img src={layer.backdrop} alt="" decoding="async" />}
          </div>
        ))}
      </div>
    </div>
  );
}
