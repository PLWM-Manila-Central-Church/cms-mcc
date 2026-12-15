import './homePage.css';
import { useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { PublicCopy, useWebsiteContent } from './websiteContent';
import { CHURCH_ADDRESS, CHURCH_DIRECTIONS_URL, useChurchGatherings } from './churchVisit';
import PublicLayout from './PublicLayout';
import PublicIcon from './PublicIcon';
import HomeAgenda, { AgendaTeaser, orderPublicEvents } from './HomeAgenda';
import HomeHeroVideo, { DEFAULT_HERO_VIDEO } from './HomeHeroVideo';
import { CHURCHES, MISSION_BRANCHES } from '../../data/missionDirectory';

const C = {
  navy: '#0B2447', blue: '#1565C0', gold: '#C9A84C', white: '#fff',
  off: '#F4F7FB', border: '#E2E8F0', text: '#0F1B33', sub: '#475569', muted: '#64748B',
};
const EVENTS_REFRESH_MS = 60_000;

async function fetchHomeStats({ signal }) {
  const prefix = (process.env.REACT_APP_API_URL || '/api').replace(/\/+$/, '');
  const response = await fetch(prefix + '/public/stats', { signal });
  if (!response.ok) throw new Error('The church calendar is unavailable.');
  const { data } = await response.json();
  if (!Array.isArray(data?.upcomingEvents)) throw new Error('The church calendar response is incomplete.');
  return data;
}

const BIBLE_SEMINAR_TOPICS = [
  { n: '1', title: 'God Who Created the Heavens and the Earth Is Alive' },
  { n: '2', title: 'Creation and Historical Events in the Bible' },
  { n: '3', title: "What Is God's Purpose in Choosing Israel?" },
  { n: '4', title: 'Our History and the Future Through the Bible' },
  { n: '5', title: "What Is the End of Human History and God's Kingdom?" },
];

function VisitSection({ gatherings }) {
  return (
    <section id="visit" className="public-home-visit" aria-labelledby="public-visit-heading" tabIndex={-1}>
      <div className="public-home-section-inner">
        <h2 id="public-visit-heading" className="public-home-section-heading">Plan your visit</h2>
        <div className="public-visit-grid">
          <div>
            <h3><PublicCopy field="home.copy-6">Church Gatherings Schedule</PublicCopy></h3>
            <p className="public-visit-intro"><PublicCopy field="home.copy-7">Join us every week for worship, Word, and fellowship.</PublicCopy></p>
            {gatherings.length > 0 ? (
              <ul className="public-visit-gatherings">
                {gatherings.map((gathering, index) => (
                  <li key={gathering.title + '-' + index}>
                    <h4>{gathering.title}</h4>
                    {gathering.lang && gathering.lang !== gathering.title && <span className="public-gathering-label">{gathering.lang}</span>}
                    <p className="public-gathering-time">{gathering.time}</p>
                    {gathering.loc && <p><PublicIcon name="pin" size={15} /> {gathering.loc}</p>}
                    {gathering.pastor && <p>{gathering.pastor}</p>}
                  </li>
                ))}
              </ul>
            ) : <p className="public-visit-intro">The weekly schedule is being updated. Contact the church for gathering times.</p>}
          </div>
          <div className="public-visit-location">
            <PublicIcon name="pin" size={25} />
            <h3>Manila Central Church</h3>
            <address>{CHURCH_ADDRESS}</address>
            <a className="public-home-link-button" href={CHURCH_DIRECTIONS_URL} target="_blank" rel="noopener noreferrer">
              Get directions<span aria-hidden="true"> ↗</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function HomePage() {
  const heroRef = useRef(null);
  const heroVideo = useWebsiteContent('home.hero-video', DEFAULT_HERO_VIDEO);
  const gatherings = useChurchGatherings();
  const topics = useWebsiteContent('bible-seminar.topics', BIBLE_SEMINAR_TOPICS);
  const churches = useWebsiteContent('branch-directory.churches', CHURCHES);
  const branches = useWebsiteContent('branch-directory.mission-branches', MISSION_BRANCHES);
  const {
    data: stats, isLoading, isError, isFetching, refetch,
  } = useQuery({
    queryKey: ['public-home-stats'],
    queryFn: fetchHomeStats,
    staleTime: EVENTS_REFRESH_MS,
    refetchOnWindowFocus: true,
    refetchInterval: EVENTS_REFRESH_MS,
    refetchIntervalInBackground: false,
  });
  const events = orderPublicEvents(stats?.upcomingEvents ?? []);
  const missionStats = [[churches.length, 'PLWM Churches'], [branches.length, 'Mission Branches'], [3, 'Major Islands']];
  if (!isError && Number.isInteger(stats?.cellGroups)) missionStats.push([stats.cellGroups, 'Cell Groups']);

  return (
    <PublicLayout>
      <div className="public-home">
        <section ref={heroRef} className="public-home-hero">
          <div className="public-home-hero-body">
            <div className="public-home-desktop-intro">
              <p className="public-home-affiliation">Philippine Life Word Mission — Manila Central Church</p>
              <h1>
                <PublicCopy field="home.hero-welcome">Welcome to Our</PublicCopy>{' '}
                <em><PublicCopy field="home.hero-accent">Church</PublicCopy></em>
              </h1>
              <p className="public-home-subtitle"><PublicCopy field="home.copy-1">Join us in Sermons, Fellowships, and Retreats</PublicCopy></p>
              <p className="public-home-description"><PublicCopy field="home.copy-3">A community rooted in faith, love, and mission — serving Manila and the Philippines for His glory.</PublicCopy></p>
            </div>
            <div className="public-home-mobile-intro">
              <p className="public-home-affiliation"><PublicCopy field="home.copy-4">Philippine Life Word Mission</PublicCopy></p>
              <h1><PublicCopy field="home.church-name">Manila Central Church</PublicCopy></h1>
              <p className="public-home-description"><PublicCopy field="home.copy-5">Join us for sermons, Bible study, and fellowship.</PublicCopy></p>
            </div>
            <div className="public-home-actions">
              <Link to="#visit" className="public-home-link-button public-home-link-gold">Plan your visit</Link>
              <Link to="/sermon/latest" className="public-home-link-button public-home-sermon-link">
                <PublicIcon name="play" size={16} /> Watch the latest sermon
              </Link>
            </div>
            <AgendaTeaser event={events[0]} loading={isLoading} unavailable={isError} gathering={gatherings[0]} />
          </div>
          <img className="public-home-photo" src="/church.webp" alt="Manila Central Church entrance" fetchPriority="high" />
          <HomeHeroVideo videoId={heroVideo} heroRef={heroRef} />
        </section>

        <blockquote className="public-home-scripture">
          <PublicCopy field="home.copy-2">“I shall not die, but live, and declare the works of the LORD” — Psalm 118:17</PublicCopy>
        </blockquote>

        <HomeAgenda
          events={events}
          loading={isLoading}
          unavailable={isError}
          refreshing={isFetching}
          onRetry={refetch}
        />

        <VisitSection gatherings={gatherings} />

        {/* ── BIBLE SEMINAR PROMO ── */}
        <section style={{ background: C.white, padding: 'var(--public-section-padding)' }}>
          <div style={{ maxWidth: 1100, margin: '0 auto' }}>
            <div className="public-home-columns">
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
                <Link to="/bible-seminar" className="public-home-link-button">Explore the Bible Seminar<span aria-hidden="true"> →</span></Link>
              </div>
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
            </div>
          </div>
        </section>

        {/* ── MISSION SECTION ── */}
        <section style={{ background: C.off, padding: 'var(--public-section-padding)' }} aria-labelledby="public-mission-heading">
          <div style={{ maxWidth: 1100, margin: '0 auto' }}>
            <h2 id="public-mission-heading" className="public-home-section-heading">Our church and mission</h2>
            <div className="public-home-columns">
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
                <div className="public-home-metrics">
                  {missionStats.map(([num, label]) => (
                    <div key={label} style={{ flex: 1, background: '#fff', border: `1.5px solid ${C.border}`, borderRadius: 10, padding: 16, textAlign: 'center' }}>
                      <div style={{ fontFamily: "'Lora',serif", fontSize: '1.8rem', fontWeight: 900, color: C.blue }}>{num}</div>
                      <div style={{ fontSize: 11, color: C.muted, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px', marginTop: 3 }}>{label}</div>
                    </div>
                  ))}
                </div>
              </div>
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
                  <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.65)', display:'flex', alignItems:'flex-start', gap:6 }}><PublicIcon name="pin" size={12} style={{ flexShrink:0, marginTop:2 }} /> {CHURCH_ADDRESS}</div>
                  <div style={{ display: 'flex', gap: 8, marginTop: 4, flexWrap: 'wrap' }}>
                    <a href="https://www.youtube.com/@PLWMManilaCentralChurch" target="_blank" rel="noopener noreferrer" style={{ background: 'rgba(255,255,255,0.12)', color: 'rgba(255,255,255,0.85)', fontSize: 11, fontWeight: 700, padding: '4px 10px', borderRadius: 6, textDecoration: 'none', display:'inline-flex', alignItems:'center', gap:5 }}><PublicIcon name="play" size={11} /> YouTube</a>
                    <a href="https://www.facebook.com/groups/plwmmcc" target="_blank" rel="noopener noreferrer" style={{ background: 'rgba(255,255,255,0.12)', color: 'rgba(255,255,255,0.85)', fontSize: 11, fontWeight: 700, padding: '4px 10px', borderRadius: 6, textDecoration: 'none', display:'inline-flex', alignItems:'center', gap:5 }}><PublicIcon name="facebook" size={11} /> Facebook</a>
                    <a href="https://www.jbch.org/en/" target="_blank" rel="noopener noreferrer" style={{ background: 'rgba(255,255,255,0.12)', color: 'rgba(255,255,255,0.8)', fontSize: 11, fontWeight: 700, padding: '4px 10px', borderRadius: 6, textDecoration: 'none', display:'inline-flex', alignItems:'center', gap:5 }}><PublicIcon name="globe" size={11} /> Website</a>
                  </div>
                </div>
              </div>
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
            <p style={{ fontSize: 15, color: 'rgba(255,255,255,0.58)', marginBottom: 32, lineHeight: 1.7 }}><PublicCopy field="home.copy-14">
              Join our community and experience the joy of Fellowship, Sermon, and Retreats. Every person belongs here.
            </PublicCopy></p>
            <Link to="/introduction" className="public-home-link-button public-home-link-gold">Get to know our church<span aria-hidden="true"> →</span></Link>
          </div>
        </section>

      </div>
    </PublicLayout>
  );
}
