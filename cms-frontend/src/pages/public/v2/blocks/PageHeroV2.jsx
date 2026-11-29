import { Link } from 'react-router-dom';

export default function PageHeroV2({ title, deck, breadcrumbs = [], action, media, tone, children }) {
  const className = [
    'v2-page-hero',
    media && 'v2-page-hero--photo',
    tone === 'navy' && 'v2-page-hero--navy v2-dark',
  ].filter(Boolean).join(' ');
  return (
    <header className={className}>
      <div className="v2-wrap v2-page-hero-inner">
        <div className="v2-page-hero-copy">
          {breadcrumbs.length > 0 && (
            <nav className="v2-crumbs" aria-label="Breadcrumb">
              <ol>
                {breadcrumbs.map((crumb) => (
                  <li key={crumb.label}>
                    {crumb.href ? (
                      <Link to={crumb.href}>{crumb.label}</Link>
                    ) : (
                      <span aria-current="page">{crumb.label}</span>
                    )}
                  </li>
                ))}
              </ol>
            </nav>
          )}
          <h1>{title}</h1>
          {deck && <p className="v2-page-hero-deck">{deck}</p>}
          {children}
          {action && <div className="v2-cta-row">{action}</div>}
        </div>
        {media && (
          <figure className="v2-page-hero-photo">
            <img
              src={media.src}
              srcSet={media.srcSet}
              sizes={media.srcSet && '(max-width: 760px) 91vw, (max-width: 1200px) 52vw, 650px'}
              alt={media.alt}
              width={media.width}
              height={media.height}
              fetchPriority="high"
              decoding="async"
            />
          </figure>
        )}
      </div>
    </header>
  );
}
