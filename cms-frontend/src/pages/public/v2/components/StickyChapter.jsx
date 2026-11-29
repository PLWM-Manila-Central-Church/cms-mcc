import GlassPanel from './GlassPanel';

/**
 * One chapter of the sticky narrative: a photograph pins while its text scrolls.
 * CSS-only pinning (position: sticky) so it can never trap the scrollbar.
 */
export default function StickyChapter({ id, media, caption, children, tone = 'dark' }) {
  return (
    <section className="v2-chapter" id={id}>
      <div className="v2-sticky">
        <figure className="v2-sticky-media">
          <img
            src={media.src}
            alt={media.alt}
            width={media.width}
            height={media.height}
            loading="lazy"
            decoding="async"
          />
          {caption && (
            <GlassPanel tone={tone} className="v2-chapter-caption">
              {caption}
            </GlassPanel>
          )}
        </figure>
        <div className="v2-chapter-body">{children}</div>
      </div>
    </section>
  );
}
