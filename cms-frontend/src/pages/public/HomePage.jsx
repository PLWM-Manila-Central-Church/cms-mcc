import { PublicCopy, useWebsiteContent } from './websiteContent';
import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import PublicLayout from './PublicLayout';
import PublicIcon from './PublicIcon';
import MonoIcon from '../../components/common/MonoIcon';
import { CHURCHES, MISSION_BRANCHES } from '../../data/missionDirectory';

const C = { navy: '#0B2447', navyMid: '#14305E', navySoft: '#1A3D72', blue: '#1565C0', gold: '#C9A84C', goldL: '#E8C96A', white: '#fff', off: '#F4F7FB', border: '#E2E8F0', text: '#0F1B33', sub: '#475569', muted: '#64748B', light: '#94A3B8', green: '#2E7D32', greenBg: '#E8F5E9' };

const BIBLE_SEMINAR_TOPICS = [
  { n: '1', title: 'God Who Created the Heavens and the Earth Is Alive' },
  { n: '2', title: 'Creation and Historical Events in the Bible' },
  { n: '3', title: "What Is God's Purpose in Choosing Israel?" },
  { n: '4', title: 'Our History and the Future Through the Bible' },
  { n: '5', title: "What Is the End of Human History and God's Kingdom?" },
];
const gatheringStyles = [
  { tag: 'PH', langColor: '#c62828' },
  { tag: 'KR', langColor: C.blue },
  { icon: 'book', langColor: '#5c35b5' },
  { icon: 'house', langColor: '#c07b0a' },
];
const defaultGatherings = [
  { lang: 'Filipino Service', time: 'Sunday 9:30–11:10 AM', title: 'Filipino Sunday Sermon Service', pastor: 'Sr. Pastor Park Heung Soon', loc: 'Main Hall (3rd Floor)' },
  { lang: 'Korean Service', time: 'Sunday 2:00–4:00 PM', title: 'Korean Sunday Sermon Service', pastor: 'Sr. Pastor Park Heung Soon', loc: 'Medium Hall (2nd Floor)' },
  { lang: 'Midweek Service', time: 'Wednesday 7:00–9:00 PM', title: 'Wednesday Midweek Sermon', pastor: 'Pastor Jayson Rolusta', loc: 'Main Hall (3rd Floor)' },
  { lang: 'Youth & Young Adults', time: 'Saturday 2:00 PM & 7:00 PM', title: 'HS & YAG Fellowships', pastor: 'Evg. Romnick Dadangue', loc: 'Medium Hall (2nd Floor)' },
];

function Reveal({ children, delay = 0 }) {
  const [vis, setVis] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) setVis(true); }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, []);
  return (
    <div className="public-reveal" ref={ref} style={{ opacity: vis ? 1 : 0, transform: vis ? 'translateY(0)' : 'translateY(28px)', transition: `opacity 0.65s ease ${delay}s, transform 0.65s ease ${delay}s` }}>
      {children}
    </div>
  );
}


function HeroVideo({ videoId }) {
  const containerRef = useRef(null);
  const playerRef    = useRef(null);
  const intervalRef  = useRef(null);
  const START_SEC    = 227; // 3:47 — loop start
  const END_SEC      = 249; // 4:09 — loop end

  useEffect(() => {
    const container = containerRef.current;
    const apiUrl = 'https://www.youtube.com/iframe_api';
    if (!window.YT?.Player && !document.querySelector(`script[src="${apiUrl}"]`)) {
      const tag = document.createElement('script');
      tag.src = apiUrl;
      document.head.appendChild(tag);
    }

    const init = () => {
      if (playerRef.current) return; // already created
      const mount = document.createElement('div');
      container.appendChild(mount);
      playerRef.current = new window.YT.Player(mount, {
        videoId,
        playerVars: {
          autoplay:       1,
          mute:           1,
          controls:       0,
          showinfo:       0,
          rel:            0,
          disablekb:      1,
          iv_load_policy: 3,
          modestbranding: 1,
          start:          START_SEC,
          playsinline:    1,
        },
        events: {
          onReady: (e) => {
            e.target.getIframe().tabIndex = -1;
            e.target.mute();
            e.target.playVideo();
            // Poll every 500ms — seek back to START_SEC when we reach END_SEC
            intervalRef.current = setInterval(() => {
              try {
                const t = e.target.getCurrentTime();
                if (t >= END_SEC) {
                  e.target.seekTo(START_SEC, true);
                }
              } catch (_) {}
            }, 500);
          },
          onStateChange: (e) => {
            // Fallback: if video somehow ends, restart from START_SEC
            if (e.data === window.YT.PlayerState.ENDED) {
              e.target.seekTo(START_SEC, true);
              e.target.playVideo();
            }
          },
        },
      });
    };

    // If API already loaded, init immediately; otherwise wait for callback
    const previous = window.onYouTubeIframeAPIReady;
    const onReady = () => {
      previous?.();
      init();
    };
    if (window.YT?.Player) {
      init();
    } else {
      window.onYouTubeIframeAPIReady = onReady;
    }

    return () => {
      if (window.onYouTubeIframeAPIReady === onReady) window.onYouTubeIframeAPIReady = previous;
      if (intervalRef.current) clearInterval(intervalRef.current);
      if (playerRef.current) {
        try { playerRef.current.destroy(); } catch (_) {}
        playerRef.current = null;
      }
    };
  }, [videoId]);

  return (
    <div ref={containerRef} className="public-home-video" aria-hidden="true" />
  );
}

export default function HomePage() {
  const heroVideo = useWebsiteContent('home.hero-video', '4v-66wXlQCE');
  const topics = useWebsiteContent('bible-seminar.topics', BIBLE_SEMINAR_TOPICS);
  const churches = useWebsiteContent('branch-directory.churches', CHURCHES);
  const branches = useWebsiteContent('branch-directory.mission-branches', MISSION_BRANCHES);
  const gatherings = useWebsiteContent('home.gatherings', defaultGatherings).map((entry, index) => ({
    ...entry, ...(gatheringStyles[index] || { icon: 'book', langColor: C.blue }),
  }));
  const [cgCount, setCgCount] = useState(null);
  const [showVideo, setShowVideo] = useState(false);
  const [liveEvents, setLiveEvents] = useState([]);

  useEffect(() => {
    const media = window.matchMedia('(width > 768px) and (prefers-reduced-motion: no-preference)');
    const update = () => setShowVideo(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    const apiPrefix = (process.env.REACT_APP_API_URL || '/api').replace(/\/+$/, '');
    fetch(`${apiPrefix}/public/stats`)
      .then(r => r.json())
      .then(d => {
        setCgCount(d.data?.cellGroups ?? 17);
        setLiveEvents(d.data?.upcomingEvents ?? []);
      })
      .catch(() => setCgCount(17));
  }, []);

  return (
    <PublicLayout>
      <div className="public-home-desktop">
        {/* ── HERO ── */}
        <section style={{ background: C.navy, minHeight: '100vh', position: 'relative', overflow: 'hidden', display: 'flex', alignItems: 'center', padding: '60px 24px 80px' }}>
          {/* Video background (desktop only) — loops from start point via YT IFrame API */}
          {showVideo && <HeroVideo videoId={heroVideo} />}

          {/* Overlay */}
          <div style={{ position: 'absolute', inset: 0, zIndex: 1, background: 'linear-gradient(to bottom, rgba(11,36,71,0.88) 0%, rgba(11,36,71,0.78) 40%, rgba(11,36,71,0.88) 100%)' }} />
          <div style={{ position: 'absolute', inset: 0, zIndex: 2, background: 'radial-gradient(ellipse 70% 55% at 55% 0%, rgba(21,101,192,0.18) 0%, transparent 65%)', pointerEvents: 'none' }} />

          {/* Grid texture */}
          <div style={{ position: 'absolute', inset: 0, zIndex: 2, pointerEvents: 'none', opacity: 0.025, backgroundImage: 'linear-gradient(rgba(255,255,255,1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,1) 1px, transparent 1px)', backgroundSize: '52px 52px' }} />

          {/* Content */}
          <div style={{ position: 'relative', zIndex: 3, maxWidth: 720, margin: '0 auto', textAlign: 'center' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'rgba(201,168,76,0.14)', border: '1px solid rgba(201,168,76,0.32)', color: C.gold, fontSize: 11.5, fontWeight: 700, letterSpacing: '1.6px', textTransform: 'uppercase', padding: '6px 16px', borderRadius: 20, marginBottom: 24, animation: 'fadeUp 0.7s ease both' }}>
              <span style={{ width: 6, height: 6, background: C.gold, borderRadius: '50%', animation: 'pulse 2s infinite' }} />
              Philippine Life Word Mission — Manila Central Church
            </div>

            <h1 style={{ fontFamily: "'Lora',serif", fontSize: 'clamp(2rem,5vw,3.4rem)', fontWeight: 700, color: '#fff', marginBottom: 8, animation: 'fadeUp 0.7s ease 0.1s both', lineHeight: 1.2 }}>
              <PublicCopy field="home.hero-welcome">Welcome to Our</PublicCopy>{' '}<em style={{ color: C.gold, fontStyle: 'normal' }}><PublicCopy field="home.hero-accent">Church</PublicCopy></em>
            </h1>

            <p style={{ fontFamily: "'Lora',serif", fontStyle: 'italic', fontSize: 'clamp(0.9rem,2vw,1.1rem)', color: 'rgba(255,255,255,0.82)', marginBottom: 16, animation: 'fadeUp 0.7s ease 0.15s both' }}><PublicCopy field="home.copy-1">
              Join us in Sermons, Fellowships, and Retreats
            </PublicCopy></p>

            <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.72)', marginBottom: 32, fontStyle: 'italic', animation: 'fadeUp 0.7s ease 0.2s both' }}><PublicCopy field="home.copy-2">
              "I shall not die, but live, and declare the works of the LORD" — Psalm 118:17
            </PublicCopy></p>

            <p style={{ fontSize: 16, color: 'rgba(255,255,255,0.88)', marginBottom: 40, maxWidth: 480, margin: '0 auto 40px', animation: 'fadeUp 0.7s ease 0.25s both', lineHeight: 1.7 }}><PublicCopy field="home.copy-3">
              A community rooted in faith, love, and mission — serving Manila and the Philippines for His glory.
            </PublicCopy></p>

            {/* Cellgroups stat */}
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 16, marginBottom: 40, border: '1px solid rgba(255,255,255,0.14)', borderRadius: 14, padding: '18px 36px', background: 'rgba(255,255,255,0.05)', backdropFilter: 'blur(8px)', animation: 'fadeUp 0.7s ease 0.3s both' }}>
              <div style={{ fontFamily: "'Lora',serif", fontSize: '2.6rem', fontWeight: 900, color: C.gold, lineHeight: 1, letterSpacing: '-1px' }}>
                {cgCount !== null ? cgCount : '—'}
              </div>
              <div style={{ width: 1, height: 36, background: 'rgba(255,255,255,0.18)' }} />
              <div>
                <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.85)', fontWeight: 600 }}>Active Cellgroups</div>
                <div style={{ fontSize: 10.5, color: 'rgba(255,255,255,0.40)', fontWeight: 500, letterSpacing: '0.5px', textTransform: 'uppercase', marginTop: 3 }}>Across Metro Manila</div>
              </div>
            </div>

            {/* CTAs */}
            <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap', animation: 'fadeUp 0.7s ease 0.35s both' }}>
              <Link to="/introduction" className="public-home-desktop-action" style={{ background: C.blue, boxShadow: '0 4px 16px rgba(21,101,192,0.32)' }}>
                Join our community
              </Link>
              <Link to="/sermon/latest" className="public-home-desktop-action" style={{ border: '2px solid rgba(255,255,255,0.5)' }}>
                ▶ Watch Sermon
              </Link>
            </div>
          </div>

          {/* Scroll cue */}
          <div style={{ position: 'absolute', bottom: 28, left: '50%', transform: 'translateX(-50%)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, zIndex: 5, opacity: 0.35 }}>
            <span style={{ fontSize: 10, letterSpacing: '1.5px', textTransform: 'uppercase', color: '#fff' }}>Scroll</span>
            <div style={{ width: 18, height: 18, borderRight: '2px solid rgba(255,255,255,0.7)', borderBottom: '2px solid rgba(255,255,255,0.7)', transform: 'rotate(45deg)', animation: 'arrowBounce 1.8s ease infinite' }} />
          </div>
        </section>

      </div>
      <div className="public-home-mobile">
        <section className="public-home-hero">
          <div className="public-home-hero-inner">
            <div className="public-home-intro">
              <p className="public-home-affiliation"><PublicCopy field="home.copy-4">Philippine Life Word Mission</PublicCopy></p>
              <h1><PublicCopy field="home.church-name">Manila Central Church</PublicCopy></h1>
              <p><PublicCopy field="home.copy-5">Join us for sermons, Bible study, and fellowship.</PublicCopy></p>
              <div className="public-home-actions">
                <Link to="/introduction">Get to know our church</Link>
                <Link to="/sermon/latest">Watch the latest sermon</Link>
              </div>
            </div>
            <img src="/church.webp" alt="Manila Central Church" className="public-home-photo" />
          </div>
        </section>
        <blockquote className="public-home-scripture">
          “I shall not die, but live, and declare the works of the LORD” <cite>Psalm 118:17</cite>
        </blockquote>
      </div>

      {/* PLWM Banner */}
      <div style={{ background: C.navyMid, borderBottom: '1px solid rgba(255,255,255,0.06)', padding: '18px 24px' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto', display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <span style={{ background: C.blue, color: '#fff', fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 4, letterSpacing: '0.5px', textTransform: 'uppercase', flexShrink: 0 }}>PLWM</span>
          <span style={{ fontSize: 13.5, color: 'rgba(255,255,255,0.68)' }}>
            <strong style={{ color: 'rgba(255,255,255,0.90)' }}>Philippine Life Word Mission</strong> — Manila Central Church is the mother church of PLWM, with churches and mission branches across the Philippines.
          </span>
          <span style={{ marginLeft: 'auto', fontSize: 12, fontStyle: 'italic', color: 'rgba(255,255,255,0.35)', whiteSpace: 'nowrap' }}>One Mind · Obedience · Sacrifice</span>
        </div>
      </div>

      {/* ── GATHERINGS ── */}
      <section style={{ background: C.white, padding: 'var(--public-section-padding)' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto' }}>
          <Reveal>
            <div style={{ marginBottom: 48 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12, fontSize: 11, fontWeight: 700, letterSpacing: 2, textTransform: 'uppercase', color: C.blue }}>
                <span style={{ width: 20, height: 2, background: C.blue, borderRadius: 2, display: 'inline-block' }} />Weekly Schedule
              </div>
              <h2 style={{ fontFamily: "'Lora',serif", fontSize: 'clamp(1.6rem,3vw,2.3rem)', fontWeight: 700, color: C.text, marginBottom: 8 }}><PublicCopy field="home.copy-6">Church Gatherings Schedule</PublicCopy></h2>
              <p style={{ fontSize: 15, color: C.muted }}><PublicCopy field="home.copy-7">Join us every week for worship, Word, and fellowship.</PublicCopy></p>
            </div>
          </Reveal>

          <div className="pub-2col" style={{ gap: 14 }}>
            {gatherings.map((s, i) => (
              <Reveal key={i} delay={i * 0.08}>
                <div style={{ background: C.off, border: `1.5px solid ${C.border}`, borderRadius: 12, padding: 20, transition: 'all 0.22s', cursor: 'default' }}
                  onMouseEnter={e => { e.currentTarget.style.background = '#fff'; e.currentTarget.style.borderColor = 'rgba(21,101,192,0.35)'; e.currentTarget.style.boxShadow = '0 4px 20px rgba(11,36,71,0.09)'; }}
                  onMouseLeave={e => { e.currentTarget.style.background = C.off; e.currentTarget.style.borderColor = C.border; e.currentTarget.style.boxShadow = 'none'; }}>
                  <div style={{ width: 34, height: 34, background: 'rgba(21,101,192,0.10)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15, marginBottom: 12 }}>
                    {s.tag
                      ? <span aria-hidden="true" style={{ color:C.text, fontSize:10, fontWeight:800, letterSpacing:'0.4px' }}>{s.tag}</span>
                      : <PublicIcon name={s.icon} size={17} />}
                  </div>
                  <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '1.2px', textTransform: 'uppercase', color: s.langColor, marginBottom: 4 }}>{s.lang}</div>
                  <div style={{ fontSize: 11, color: C.blue, fontWeight: 700, letterSpacing: '0.4px', textTransform: 'uppercase', marginBottom: 5 }}>{s.time}</div>
                  <div style={{ fontFamily: "'Lora',serif", fontSize: '0.95rem', fontWeight: 600, color: C.text, marginBottom: 6, lineHeight: 1.35 }}>{s.title}</div>
                  <div style={{ fontSize: 11.5, color: C.muted, marginBottom: 4 }}>{s.pastor}</div>
                  <div style={{ fontSize: 11.5, color: C.sub, display: 'flex', alignItems: 'center', gap: 5 }}><PublicIcon name="pin" size={11} /> {s.loc}</div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── EVENTS ── */}
      <section id="events" style={{ background: C.off, padding: 'var(--public-section-padding)' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto' }}>
          <Reveal>
            <div style={{ marginBottom: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12, fontSize: 11, fontWeight: 700, letterSpacing: 2, textTransform: 'uppercase', color: C.blue }}>
                <span style={{ width: 20, height: 2, background: C.blue, borderRadius: 2, display: 'inline-block' }} />Events & Announcements
              </div>
              <h2 style={{ fontFamily: "'Lora',serif", fontSize: 'clamp(1.6rem,3vw,2.3rem)', fontWeight: 700, color: C.text, marginBottom: 8 }}><PublicCopy field="home.copy-8">Events / Announcements</PublicCopy></h2>
            </div>
          </Reveal>

          <Reveal delay={0.1}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: C.greenBg, border: '1px solid rgba(46,125,50,0.25)', borderRadius: 10, padding: '10px 16px', marginBottom: 28, fontSize: 13, color: C.green }}>
              <MonoIcon name="check" size={15} /> <strong>Live from Church System</strong> — Events below are posted by our Registration Team and Admins in real time.
            </div>
          </Reveal>

          <div style={{ display: 'flex', gap: 18, overflowX: 'auto', paddingBottom: 12 }}>
            {liveEvents.length === 0 ? (
              <div style={{ padding: '32px 24px', color: C.muted, fontSize: 14, fontStyle: 'italic' }}>
                No upcoming events at this time. Check back soon!
              </div>
            ) : liveEvents.map((ev, i) => {
              const CAT_COLORS = ['linear-gradient(135deg,#0B2447,#1A3D72)', 'linear-gradient(135deg,#14305E,#0B2447)', 'linear-gradient(135deg,#1a3d2e,#0f2416)', 'linear-gradient(135deg,#4a1a1a,#2d0f0f)', 'linear-gradient(135deg,#1a3a5e,#0f1e3a)'];
              const bg = CAT_COLORS[i % CAT_COLORS.length];
              const catName = ev.timing === 'current' ? 'Happening now' : ev.category?.name || 'Event';
              const fmtDate = (d) => { if (!d) return ''; const dt = new Date(d + 'T00:00:00'); return dt.toLocaleDateString('en-PH', { month: 'short', day: 'numeric' }); };
              const dateStr = ev.end_date && ev.end_date !== ev.start_date
                ? `${fmtDate(ev.start_date)}–${fmtDate(ev.end_date)}`
                : fmtDate(ev.start_date);
              const schedule = [ev.start_time, ev.end_time].filter(Boolean).map((time) => {
                const [hour, minute] = time.split(':');
                const hourNumber = Number(hour);
                return `${hourNumber % 12 || 12}:${minute} ${hourNumber < 12 ? 'AM' : 'PM'}`;
              }).join('–');
              return (
                <div key={ev.id} style={{ flexShrink: 0, width: 250, background: '#fff', border: `1.5px solid ${C.border}`, borderRadius: 12, overflow: 'hidden', transition: 'all 0.22s', cursor: 'default' }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = C.blue; e.currentTarget.style.boxShadow = '0 8px 28px rgba(11,36,71,0.13)'; e.currentTarget.style.transform = 'translateY(-3px)'; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = C.border; e.currentTarget.style.boxShadow = 'none'; e.currentTarget.style.transform = 'none'; }}>
                  <div style={{ height: 130, background: bg, position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                    <span style={{ position: 'absolute', top: 10, left: 10, background: C.gold, color: C.navy, fontSize: 10.5, fontWeight: 800, padding: '3px 9px', borderRadius: 5 }}>{dateStr}</span>
                    <span style={{ position: 'absolute', top: 10, right: 10, background: 'rgba(11,36,71,0.65)', color: 'rgba(255,255,255,0.9)', fontSize: 10, fontWeight: 700, padding: '3px 8px', borderRadius: 5, textTransform: 'uppercase', letterSpacing: '0.4px', backdropFilter: 'blur(4px)' }}>{catName}</span>
                  </div>
                  <div style={{ padding: 16 }}>
                    <div style={{ fontFamily: "'Lora',serif", fontSize: '0.92rem', fontWeight: 600, color: C.text, lineHeight: 1.4, marginBottom: 6 }}>{ev.title}</div>
                    {ev.location && <div style={{ fontSize: 11.5, color: C.muted, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 5 }}><MonoIcon name="location" size={13} /> {ev.location}</div>}
                    {(schedule || ev.description) && <details>
                      <summary aria-label={`Event details for ${ev.title}`} style={{ background: C.blue, color: '#fff', borderRadius: 7, padding: '8px 12px', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>Event details</summary>
                      {schedule && <p style={{ margin: '10px 0 0', fontSize: 13, color: C.text }}>{schedule} Manila time</p>}
                      {ev.description && <p style={{ margin: '8px 0 0', color: C.sub, fontSize: 13, whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>{ev.description}</p>}
                    </details>}
                  </div>
                </div>
              );
            })}
          </div>

        </div>
      </section>

      {/* ── BIBLE SEMINAR PROMO ── */}
      <section style={{ background: C.white, padding: 'var(--public-section-padding)' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 48, alignItems: 'center' }}>
            <Reveal>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12, fontSize: 11, fontWeight: 700, letterSpacing: 2, textTransform: 'uppercase', color: C.blue }}>
                  <span style={{ width: 20, height: 2, background: C.blue, borderRadius: 2, display: 'inline-block' }} />Bible Seminar
                </div>
                <h2 style={{ fontFamily: "'Lora',serif", fontSize: 'clamp(1.6rem,3vw,2.3rem)', fontWeight: 700, color: C.text, marginBottom: 16, lineHeight: 1.25 }}><PublicCopy field="home.copy-9">
                  Are you looking for answers about life and eternal life?
                </PublicCopy></h2>
                <p style={{ fontSize: 15, color: C.sub, lineHeight: 1.75, marginBottom: 24 }}><PublicCopy field="home.copy-10">
                  The Bible Seminar covers 5 sessions that share the Gospel message — exploring how the Bible is true and how God saved us through Jesus Christ.
                </PublicCopy></p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 28 }}>
                  {topics.map((t, index) => (
                    <div key={index} style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                      <div style={{ width: 24, height: 24, background: C.navy, color: '#fff', borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, flexShrink: 0, marginTop: 1 }}>{index + 1}</div>
                      <span style={{ fontSize: 14, color: C.sub, lineHeight: 1.4 }}>{t.title}</span>
                    </div>
                  ))}
                </div>
                <Link to="/bible-seminar">
                  <button style={{ background: C.blue, color: '#fff', border: 'none', padding: '12px 24px', borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>
                    Learn More →
                  </button>
                </Link>
              </div>
            </Reveal>
            <Reveal delay={0.2}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {[
                  {
                    icon: (
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: C.text }}>
                        <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
                        <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
                      </svg>
                    ),
                    title: 'Prove the existence of God',
                    desc: 'Meet the living God who created the heavens and earth and governs human history.'
                  },
                  {
                    icon: (
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: C.text }}>
                        <path d="M12 2v20M8 8h8" />
                      </svg>
                    ),
                    title: 'Testify to the truthfulness of the Bible',
                    desc: 'The Bible is not a mere religious book — it is God\'s history, containing His amazing grace.'
                  },
                  {
                    icon: (
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: C.text }}>
                        <path d="M21 2c-3.26.1-6.42 1.63-8.8 4.2C9.82 3.63 6.66 2.1 3.4 2.2c.36 3.23 1.89 6.36 4.45 8.71C5.47 13.35 2.3 14.88 2 18.1c3.23.36 6.36-1.17 8.71-3.73C13.07 16.93 16.2 18.4 19.4 18c-.28-3.23-1.81-6.36-4.37-8.71C17.59 6.94 19.12 3.8 21 2z" />
                      </svg>
                    ),
                    title: 'Preach the Gospel of Jesus Christ',
                    desc: 'Through Jesus Christ, the good news of redemption is delivered to all who are suffering from sin.'
                  },
                ].map((item, i) => (
                  <div key={i} style={{ background: C.off, border: `1.5px solid ${C.border}`, borderRadius: 12, padding: '18px 20px', display: 'flex', gap: 14, alignItems: 'flex-start' }}>
                    <div style={{ width: 38, height: 38, background: 'rgba(15,27,51,0.06)', borderRadius: 9, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{item.icon}</div>
                    <div>
                      <div style={{ fontWeight: 700, color: C.text, fontSize: 14, marginBottom: 5 }}>{item.title}</div>
                      <div style={{ fontSize: 13, color: C.sub, lineHeight: 1.6 }}>{item.desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ── MISSION SECTION ── */}
      <section style={{ background: C.off, padding: 'var(--public-section-padding)' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 48, alignItems: 'center' }}>
            <Reveal>
              <div>
                <div style={{ background: C.navy, borderRadius: 12, padding: '20px 22px', marginBottom: 24, position: 'relative', overflow: 'hidden' }}>
                  <div style={{ position: 'absolute', right: 12, top: -10, fontFamily: "'Lora',serif", fontSize: 80, color: 'rgba(255,255,255,0.06)', lineHeight: 1 }}>"</div>
                  <p style={{ fontFamily: "'Lora',serif", fontSize: '1.05rem', color: '#fff', lineHeight: 1.6, marginBottom: 8 }}><PublicCopy field="home.copy-11">
                    "I shall not die, but live, And declare the works of the LORD."
                  </PublicCopy></p>
                  <span style={{ fontSize: 12, color: C.gold, fontWeight: 700 }}>— Psalm 118:17</span>
                </div>
                <p style={{ fontSize: 15, color: C.sub, lineHeight: 1.75, marginBottom: 20 }}><PublicCopy field="home.copy-12">
                  Manila Central Church stands as the mother church of PLWM — the Philippine Life Word Mission. Through faithful ministry, we have grown to plant churches and establish mission branches across every region of the Philippines.
                </PublicCopy></p>
                <p style={{ fontSize: 13, color: C.blue, fontWeight: 700, fontStyle: 'italic', marginBottom: 20 }}><PublicCopy field="home.copy-13">
                  Vision 26/800 · "Love One Another" · One Mind | Obedience | Sacrifice
                </PublicCopy></p>
                <div style={{ display: 'flex', gap: 16 }}>
                  {[[churches.length, 'PLWM Churches'], [branches.length, 'Mission Branches'], [3, 'Major Islands']].map(([num, label]) => (
                    <div key={label} style={{ flex: 1, background: '#fff', border: `1.5px solid ${C.border}`, borderRadius: 10, padding: 16, textAlign: 'center' }}>
                      <div style={{ fontFamily: "'Lora',serif", fontSize: '1.8rem', fontWeight: 900, color: C.blue }}>{num}</div>
                      <div style={{ fontSize: 11, color: C.muted, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px', marginTop: 3 }}>{label}</div>
                    </div>
                  ))}
                </div>
              </div>
            </Reveal>
            <Reveal delay={0.2}>
              <div style={{ background: C.navy, borderRadius: 12, overflow: 'hidden' }}>
                <div style={{ padding: '18px 20px', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                  <div style={{ fontFamily: "'Lora',serif", color: '#fff', fontSize: '1rem', marginBottom: 2 }}>Manila Central Church Leadership</div>
                  <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.45)' }}>Philippine Life Word Mission · Parañaque City</div>
                </div>
                {[
                  { role: 'Senior Pastor', name: 'Park Heung Soon', phone: '0915-807-6300', icon: 'cross' },
                  { role: 'Pastor',        name: 'Jayson Rolusta',  phone: '0948-425-8472', icon: 'book' },
                  { role: 'Evangelist',    name: 'Romnick Dadangue', phone: '0938-891-0092', icon: 'dove' },
                ].map(p => (
                  <div key={p.name} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 20px', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                    <div style={{ width: 38, height: 38, borderRadius: '50%', background: 'rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, flexShrink: 0 }}><PublicIcon name={p.icon} size={18} style={{ color:'rgba(255,255,255,0.8)' }} /></div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: '#fff' }}>{p.name}</div>
                      <div style={{ fontSize: 11, color: C.gold, fontWeight: 600, marginTop: 1 }}>{p.role}</div>
                    </div>
                    <a href={`tel:${p.phone.replace(/-/g,'')}`} style={{ fontSize: 11.5, color: 'rgba(255,255,255,0.55)', textDecoration: 'none' }}>{p.phone}</a>
                  </div>
                ))}
                <div style={{ padding: '14px 20px', borderTop: '1px solid rgba(255,255,255,0.06)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.45)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Contact & Online</div>
                  <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.65)', display:'flex', alignItems:'center', gap:6 }}><PublicIcon name="phone" size={12} /> (02) 7745-6212</div>
                  <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.65)', display:'flex', alignItems:'flex-start', gap:6 }}><PublicIcon name="pin" size={12} style={{ flexShrink:0, marginTop:2 }} /> Lot 2 Blk 2 Filipinas Ave. UPS 5, Brgy. San Isidro, Parañaque City</div>
                  <div style={{ display: 'flex', gap: 8, marginTop: 4, flexWrap: 'wrap' }}>
                    <a href="https://www.youtube.com/@PLWMManilaCentralChurch" target="_blank" rel="noopener noreferrer" style={{ background: 'rgba(255,255,255,0.12)', color: 'rgba(255,255,255,0.85)', fontSize: 11, fontWeight: 700, padding: '4px 10px', borderRadius: 6, textDecoration: 'none', display:'inline-flex', alignItems:'center', gap:5 }}><PublicIcon name="play" size={11} /> YouTube</a>
                    <a href="https://www.facebook.com/groups/plwmmcc" target="_blank" rel="noopener noreferrer" style={{ background: 'rgba(255,255,255,0.12)', color: 'rgba(255,255,255,0.85)', fontSize: 11, fontWeight: 700, padding: '4px 10px', borderRadius: 6, textDecoration: 'none', display:'inline-flex', alignItems:'center', gap:5 }}><PublicIcon name="facebook" size={11} /> Facebook</a>
                    <a href="https://www.jbch.org/en/" target="_blank" rel="noopener noreferrer" style={{ background: 'rgba(255,255,255,0.12)', color: 'rgba(255,255,255,0.8)', fontSize: 11, fontWeight: 700, padding: '4px 10px', borderRadius: 6, textDecoration: 'none', display:'inline-flex', alignItems:'center', gap:5 }}><PublicIcon name="globe" size={11} /> Website</a>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section style={{ background: C.navy, padding: 'var(--public-cta-padding)', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 65% 75% at 100% 50%, rgba(21,101,192,0.22) 0%, transparent 70%)', pointerEvents: 'none' }} />
        <div style={{ position: 'relative', zIndex: 2, maxWidth: 600, margin: '0 auto', textAlign: 'center' }}>
          <h2 style={{ fontFamily: "'Lora',serif", fontSize: 'clamp(1.8rem,3.5vw,2.4rem)', fontWeight: 700, color: '#fff', marginBottom: 16 }}>
            Become a <em style={{ color: C.gold, fontStyle: 'normal' }}>Member</em>
          </h2>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 28, flexWrap: 'wrap', marginBottom: 24 }}>
            {['Join our church family', 'Experience Fellowship', 'Grow through Retreat'].map(f => (
              <div key={f} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ width: 6, height: 6, background: C.gold, borderRadius: '50%' }} />
                <span style={{ fontSize: 13.5, color: 'rgba(255,255,255,0.68)', fontWeight: 500 }}>{f}</span>
              </div>
            ))}
          </div>
          <p style={{ fontSize: 15, color: 'rgba(255,255,255,0.58)', marginBottom: 32, lineHeight: 1.7 }}><PublicCopy field="home.copy-14">
            Join our community and experience the joy of Fellowship, Sermon, and Retreats. Every person belongs here.
          </PublicCopy></p>
          <Link to="/introduction">
            <button style={{ background: C.gold, color: C.navy, border: 'none', fontWeight: 700, padding: '15px 36px', borderRadius: 8, fontSize: 15, cursor: 'pointer', fontFamily: 'inherit' }}>
              Learn More →
            </button>
          </Link>
        </div>
      </section>

      <style>{`
        @keyframes pulse { 0%,100%{opacity:1;} 50%{opacity:0.35;} }
        @keyframes arrowBounce { 0%,100%{transform:rotate(45deg) translateY(0);} 50%{transform:rotate(45deg) translateY(5px);} }
        @keyframes fadeUp { from{opacity:0;transform:translateY(28px);} to{opacity:1;transform:translateY(0);} }

        /* Collapse all 2-col grids on tablet and below */
        @media(max-width:900px) {
          section > div > div[style*="grid-template-columns: minmax"] { grid-template-columns: 1fr !important; }
          section > div > div[style*="grid-template-columns: 1fr 1fr"] { grid-template-columns: 1fr !important; }
          section > div > div[style*="grid-template-columns: 1fr 300px"] { grid-template-columns: 1fr !important; }
        }

        /* Mobile: hero CTAs stack */
        @media(max-width:600px) {
          section > div > div[style*="grid-template-columns"] { grid-template-columns: 1fr !important; }
        }

        /* Samsung Fold closed (280px) */
        @media(max-width:320px) {
          section { padding-left: 8px !important; padding-right: 8px !important; }
        }
      `}</style>
    </PublicLayout>
  );
}
