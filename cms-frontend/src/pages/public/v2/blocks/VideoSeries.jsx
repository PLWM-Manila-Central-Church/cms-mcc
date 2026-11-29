import { useState } from 'react';
import EmbedFrame from './EmbedFrame';

export default function VideoSeries({ videos, label = 'Sessions', itemLabel = 'Session' }) {
  const [current, setCurrent] = useState(0);
  const video = videos[current];

  return (
    <div className="v2-video-series">
      <div className="v2-series-player">
        <EmbedFrame
          key={video.id}
          id={video.id}
          title={video.title}
        />
        <h2>{video.title}</h2>
        {video.verse && <p className="v2-verse-ref">{video.verse}</p>}
        {video.description && <p>{video.description}</p>}
      </div>
      <section className="v2-series-list">
        <h2>{label}</h2>
        <ol>
          {videos.map((item, index) => (
            <li key={item.id}>
              <button
                type="button"
                aria-current={index === current ? 'true' : undefined}
                onClick={() => setCurrent(index)}
              >
                <span className="v2-series-number">{itemLabel} {index + 1}</span>{' '}
                <strong>{item.title}</strong>{' '}
                {item.verse && <span>{item.verse}</span>}
              </button>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
