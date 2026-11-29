import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import PublicLayoutV2 from './PublicLayoutV2';
import YearBackdrop, { useAlbumScene } from './components/album/YearBackdrop';
import YearChapter from './components/album/YearChapter';
import YearMinimap from './components/album/YearMinimap';
import CollectionsStrip from './components/album/CollectionsStrip';
import PhotoGallery from './components/album/PhotoGallery';
import PhotoStage from './components/album/PhotoStage';
import useAlbumJourney from './components/album/useAlbumJourney';
import { useReducedMotion } from './motion';
import { YEARS, totalPhotos, COLLECTIONS } from './data';
import './album.css';

const yearAlbums = YEARS.filter(({ photos }) => photos.length > 0).map((entry) => ({
  ...entry,
  key: `year-${entry.year}`,
  title: `Praise Night ${entry.year}`,
}));
const collections = COLLECTIONS.filter(({ photos }) => photos.length > 0).map((entry) => ({
  ...entry,
  key: `collection-${entry.id}`,
}));
const archiveAlbums = [...yearAlbums, ...collections];
const byKey = new Map(archiveAlbums.map((entry) => [entry.key, entry]));
const yearList = yearAlbums.map((entry) => entry.year);
const stageMedia = '(min-width: 1000px) and (min-height: 645px)';

function usePinnedStage() {
  const [pinned, setPinned] = useState(() => window.matchMedia?.(stageMedia).matches ?? false);
  useEffect(() => {
    const media = window.matchMedia?.(stageMedia);
    if (!media) return undefined;
    const sync = () => setPinned(media.matches);
    sync();
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);
  return pinned;
}

export default function AlbumV2() {
  const { hash } = useLocation();
  const archive = useRef(null);
  const timeline = useRef(null);
  const [viewer, setViewer] = useState(null);
  const reduced = useReducedMotion();
  const pinned = usePinnedStage();
  const firstKey = archiveAlbums[0]?.key;
  const initialKey = useRef(byKey.has(hash.slice(1)) ? hash.slice(1) : firstKey).current;
  const activeKey = useAlbumJourney(archive, timeline, firstKey, reduced, initialKey);
  const activeAlbum = byKey.get(activeKey);
  const activeYear = activeKey?.startsWith('year-') ? activeAlbum.year : undefined;
  const scene = useAlbumScene(archiveAlbums, activeKey);
  const openGallery = (album, trigger) => setViewer({ album, trigger });

  return (
    <PublicLayoutV2>
      <div className="v2-archive v2-dark" ref={archive} data-active-album={activeKey}>
        <YearBackdrop scene={scene} />
        <header className="v2-wrap v2-archive-wide v2-album-hero">
          <div>
            <h1>Praise Night</h1>
            {yearList.length > 0 && (
              <p>Photos of worship and fellowship at Manila Central Church, from {yearList.at(-1)} to {yearList[0]}.</p>
            )}
          </div>
          <p className="v2-archive-total">{totalPhotos} photos across {yearList.length} years</p>
        </header>

        <YearMinimap years={yearList} activeYear={activeYear} hasCollections={collections.length > 0} />

        <div className="v2-wrap v2-archive-wide v2-timeline" ref={timeline} data-pinned={pinned}>
          {pinned && <PhotoStage scene={scene} activeAlbum={activeAlbum} onOpen={openGallery} />}
          <div className="v2-year-list">
            {yearAlbums.map((entry) => (
              <YearChapter
                key={entry.key}
                entry={entry}
                pinned={pinned}
                priority={entry.key === initialKey}
                active={entry.key === activeKey}
                onOpen={(trigger) => openGallery(entry, trigger)}
              />
            ))}
          </div>
        </div>

        <CollectionsStrip collections={collections} activeKey={activeKey} onOpen={openGallery} />
      </div>

      {viewer && (
        <PhotoGallery album={viewer.album} returnFocus={viewer.trigger} onClose={() => setViewer(null)} />
      )}
    </PublicLayoutV2>
  );
}
