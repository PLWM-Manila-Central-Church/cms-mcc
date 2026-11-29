import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigationType } from 'react-router-dom';
import './v2.css';
import './interiors.css';
import { CONTACT, MOTTO } from './content';
import { HAS_MEMBER_AREA, v2Path } from './base';
import {
  LANGS,
  getLangCode,
  loadGTScript,
  saveLangCode,
  applyGTLang,
  dispatchLangChange,
} from '../../../utils/langUtils';

const NAV = [
  { label: 'Bible Seminar', href: v2Path('/bible-seminar') },
  { label: 'Sermons', href: v2Path('/sermon') },
  { label: 'World Mission', href: v2Path('/world-mission') },
  { label: 'About', href: v2Path('/introduction') },
  { label: 'Album', href: v2Path('/album') },
];

export default function PublicLayoutV2({ children }) {
  const { pathname, hash, key: locationKey } = useLocation();
  const navigationType = useNavigationType();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [langCode, setLangCode] = useState(getLangCode);
  const root = useRef(null);
  const header = useRef(null);
  const menuButton = useRef(null);
  const translation = useRef(null);

  useEffect(() => {
    const TranslateElement = window.google?.translate?.TranslateElement;
    if (TranslateElement && translation.current && !translation.current.childElementCount) {
      try {
        new TranslateElement({ pageLanguage: 'en', autoDisplay: false }, translation.current.id);
      } catch {
        // The site remains usable in English if the translation widget is unavailable.
      }
    } else {
      loadGTScript('google_translate_element');
    }
  }, []);

  useLayoutEffect(() => {
    const update = () => {
      if (header.current?.offsetHeight) {
        root.current?.style.setProperty('--v2-header-height', `${header.current.offsetHeight}px`);
      }
    };
    update();
    if (typeof ResizeObserver !== 'function') return undefined;
    const observer = new ResizeObserver(update);
    observer.observe(header.current);
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    if (!hash) {
      document.scrollingElement?.scrollTo({ top: 0, behavior: 'instant' });
      return;
    }
    const target = document.getElementById(hash.slice(1));
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    target?.scrollIntoView?.({
      block: hash.startsWith('#year-') ? 'center' : 'start',
      behavior: navigationType === 'PUSH' && !reduced ? 'smooth' : 'instant',
    });
  }, [pathname, hash, locationKey, navigationType]);

  useEffect(() => {
    if (!mobileOpen) return undefined;

    const dismissOutside = (event) => {
      if (!header.current?.contains(event.target)) setMobileOpen(false);
    };
    const dismissOnEscape = (event) => {
      if (event.key !== 'Escape') return;
      setMobileOpen(false);
      menuButton.current?.focus();
    };
    document.addEventListener('pointerdown', dismissOutside);
    document.addEventListener('keydown', dismissOnEscape);
    return () => {
      document.removeEventListener('pointerdown', dismissOutside);
      document.removeEventListener('keydown', dismissOnEscape);
    };
  }, [mobileOpen]);

  const chooseLanguage = (event) => {
    const language = LANGS.find(({ code }) => code === event.target.value);
    if (!language) return;
    saveLangCode(language.code);
    applyGTLang(language);
    dispatchLangChange(language.code);
    setLangCode(language.code);
  };

  return (
    <div className="v2-root" ref={root}>
      <a className="v2-skip" href="#v2-main">Skip to content</a>
      <div className="v2-gt" id="google_translate_element" ref={translation} aria-hidden="true" />

      <header className="v2-nav" ref={header}>
        <nav className="v2-wrap v2-nav-inner" aria-label="Main">
          <Link to={v2Path('/')} className="v2-brand" onClick={() => setMobileOpen(false)}>
            <img src="/v2/mcc-blue.png" alt="Manila Central Church" width="640" height="72" />
          </Link>

          <button
            type="button"
            className="v2-menu-toggle"
            aria-expanded={mobileOpen}
            aria-controls="v2-site-menu"
            ref={menuButton}
            onClick={() => setMobileOpen((open) => !open)}
          >
            <span className="v2-menu-icon" aria-hidden="true"><i /><i /></span>
            Menu
          </button>

          <div className="v2-nav-panel" id="v2-site-menu" data-open={mobileOpen}>
            <ul className="v2-links">
              {NAV.map(({ label, href }) => {
                const current = pathname === href || pathname.startsWith(`${href}/`);
                return (
                  <li key={href}>
                    <Link
                      to={href}
                      className="v2-link"
                      aria-current={current ? 'page' : undefined}
                      onClick={() => setMobileOpen(false)}
                    >
                      {label}
                    </Link>
                  </li>
                );
              })}
            </ul>
            <div className="v2-nav-actions">
              <label className="v2-language notranslate">
                <span className="v2-visually-hidden">Language</span>
                <select value={langCode} onChange={chooseLanguage}>
                  {LANGS.map(({ code, label, native }) => (
                    <option key={code} value={code}>{code === 'en' ? label : native}</option>
                  ))}
                </select>
              </label>
              {HAS_MEMBER_AREA && (
                <Link className="v2-login" to={v2Path('/login')}>Member login</Link>
              )}
            </div>
          </div>
        </nav>
      </header>

      <main id="v2-main" tabIndex={-1}>{children}</main>

      <footer className="v2-footer v2-dark">
        <div className="v2-wrap v2-footer-inner">
          <div>
            <Link className="v2-footer-brand" to={v2Path('/')}>
              <img src="/v2/mcc-white.png" alt="Manila Central Church" width="640" height="71" loading="lazy" />
            </Link>
            <address>{CONTACT.address}</address>
            <a href={`tel:${CONTACT.tel}`}>{CONTACT.phone}</a>
          </div>
          <div>
            <p className="v2-footer-head">Explore</p>
            <Link to={v2Path('/bible-seminar')}>Bible Seminar</Link>
            <Link to={v2Path('/watch')}>Watch</Link>
            <Link to={v2Path('/album')}>Praise Night album</Link>
            {HAS_MEMBER_AREA && <Link to={v2Path('/login')}>Member login</Link>}
          </div>
          <div>
            <p className="v2-footer-head">Connect</p>
            <a href={CONTACT.youtube} target="_blank" rel="noopener noreferrer">YouTube</a>
            <a href={CONTACT.facebook} target="_blank" rel="noopener noreferrer">Facebook</a>
            <a href={CONTACT.website} target="_blank" rel="noopener noreferrer">PLWM website</a>
          </div>
        </div>
        <p className="v2-wrap v2-footer-motto">{MOTTO.join(' · ')}</p>
      </footer>
    </div>
  );
}
