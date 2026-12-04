import { PublicCopy, useWebsiteContent } from './websiteContent';
import { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import PublicLayout, { PlaylistEmbed, VideoEmbed } from './PublicLayout';
import PublicIcon from './PublicIcon';
import MonoIcon from '../../components/common/MonoIcon';

const C = { navy:'#0B2447', navyMid:'#14305E', blue:'#1565C0', gold:'#C9A84C', white:'#fff', off:'#F4F7FB', border:'#E2E8F0', text:'#0F1B33', sub:'#475569', muted:'#64748B', light:'#94A3B8' };

const heroPages = {
  '/sermon': 'sermons', '/sermon/sunday': 'sunday-sermon', '/sermon/christian-life': 'christian-life',
  '/world-mission': 'world-mission', '/world-mission/status': 'branch-directory',
  '/introduction': 'introduction', '/introduction/ci': 'church-identity',
};
const PageHero = ({ breadcrumbs, title, sub }) => {
  const { pathname } = useLocation();
  const page = heroPages[pathname];
  const heading = useWebsiteContent(page + '.title', title);
  const subtitle = useWebsiteContent(page + '.subtitle', sub);
  return (
  <div className="page-hero">
    <div className="breadcrumb">
      {breadcrumbs.map((b, i) => (
        <span key={i}>
          {i > 0 && <span> /&nbsp;</span>}
          {b.path ? <Link to={b.path}>{b.label}</Link> : <span>{b.label}</span>}
        </span>
      ))}
    </div>
    <h1>{heading}</h1>
    {subtitle && <p>{subtitle}</p>}
  </div>
);
};

// ── SERMON INDEX ──────────────────────────────────────────────
export function SermonPage() {
  const items = [
    { path: '/sermon/latest', icon: 'play', title: 'Latest Sermon', desc: 'Watch the most recent message from Manila Central Church, updated weekly.' },
    { path: '/sermon/sunday', icon: 'sun', title: 'Sunday Sermon', desc: 'Full archive of Sunday morning and afternoon messages from our services.' },
    { path: '/sermon/christian-life', icon: 'dove', title: 'Christian Life Seminar', desc: 'A series of teachings on living a godly, Spirit-filled Christian life.' },
  ];
  return (
    <PublicLayout>
      <PageHero breadcrumbs={[{label:'Home',path:'/'},{label:'Sermon'}]} title="Sermon" sub="Messages from the Word of God — for the building up of the Church." />
      <section style={{ background: C.white, padding: '72px 24px' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {items.map(item => (
              <Link key={item.path} to={item.path} style={{ display:'flex', gap:20, alignItems:'center', background:C.off, border:`1.5px solid ${C.border}`, borderRadius:14, padding:'24px 28px', transition:'all 0.22s' }}
                onMouseEnter={e => { e.currentTarget.style.background='#fff'; e.currentTarget.style.borderColor='rgba(21,101,192,0.35)'; e.currentTarget.style.boxShadow='0 4px 20px rgba(11,36,71,0.09)'; }}
                onMouseLeave={e => { e.currentTarget.style.background=C.off; e.currentTarget.style.borderColor=C.border; e.currentTarget.style.boxShadow='none'; }}>
                <div style={{ width:54, height:54, background:'rgba(21,101,192,0.10)', borderRadius:12, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0, color:C.text }}><MonoIcon name={item.icon} size={24} /></div>
                <div style={{ flex:1 }}>
                  <div style={{ fontFamily:"'Lora',serif", fontSize:'1.1rem', fontWeight:700, color:C.text, marginBottom:5 }}>{item.title}</div>
                  <div style={{ fontSize:14, color:C.sub, lineHeight:1.55 }}>{item.desc}</div>
                </div>
                <div style={{ fontSize:20, color:C.light, flexShrink:0 }}>→</div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}

// ── SUNDAY SERMON ─────────────────────────────────────────────
export function SundaySermonPage() {
  const playlist = useWebsiteContent('sunday-sermon.playlist', 'PLT0Pgr_m_NoI2Y9-ACC5Je43gHaGHEyKK');
  return (
    <PublicLayout>
      <PageHero breadcrumbs={[{label:'Home',path:'/'},{label:'Sermon',path:'/sermon'},{label:'Sunday Sermon'}]} title="Sunday Sermon" sub="Messages preached every Sunday at Manila Central Church" />
      <section style={{ background: C.white, padding: '72px 24px' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto' }}>
          <div style={{ marginBottom: 32 }}>
            <div style={{ display:'flex', gap:20, flexWrap:'wrap', marginBottom:24 }}>
              {[{time:'9:30 AM', label:'Filipino Sunday Service', pastor:'Pastor Park HS'},{time:'2:00 PM', label:'Korean Sunday Service', pastor:'Pastor Park HS'}].map(s => (
                <div key={s.time} style={{ flex:1, minWidth:200, background:C.off, border:`1.5px solid ${C.border}`, borderRadius:10, padding:'14px 18px' }}>
                  <div style={{ fontSize:11, fontWeight:700, color:C.blue, textTransform:'uppercase', letterSpacing:'0.5px', marginBottom:4 }}>{s.time}</div>
                  <div style={{ fontSize:14, fontWeight:700, color:C.text, marginBottom:3 }}>{s.label}</div>
                  <div style={{ fontSize:13, color:C.muted }}>{s.pastor}</div>
                </div>
              ))}
            </div>
          </div>
          <PlaylistEmbed playlistId={playlist} title="Sunday Sermons — Manila Central Church" start={227} />
          <div style={{ marginTop:24, textAlign:'center' }}>
            <a href="https://www.youtube.com/@PLWMManilaCentralChurch" target="_blank" rel="noopener noreferrer">
              <button style={{ background:'#FF0000', color:'#fff', border:'none', padding:'11px 24px', borderRadius:8, fontSize:14, fontWeight:600, cursor:'pointer', fontFamily:'inherit', display:'inline-flex', alignItems:'center', gap:8 }}>
                ▶ View All on YouTube
              </button>
            </a>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}

// ── CHRISTIAN LIFE SEMINAR ────────────────────────────────────
export function ChristianLifePage() {
  const SERMONS = [
    { id: 'Y08A1zp1QH8', title: 'Christian Life Seminar — Sermon 1' },
    { id: 'tkGdumFkYPk', title: 'Christian Life Seminar — Sermon 2' },
  ];
  const videos = useWebsiteContent('christian-life.videos', SERMONS);
  return (
    <PublicLayout>
      <PageHero breadcrumbs={[{label:'Home',path:'/'},{label:'Sermon',path:'/sermon'},{label:'Christian Life Seminar'}]} title="Christian Life Seminar" sub="Teachings on living a godly, Spirit-filled Christian life" />
      <section style={{ background: C.white, padding: '72px 24px' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto' }}>
          <div style={{ maxWidth:600, marginBottom:32 }}>
            <p style={{ fontSize:15, color:C.sub, lineHeight:1.75 }}><PublicCopy field="christian-life.copy-1">The Christian Life Seminar is a teaching series that helps believers understand what it means to live as a child of God — walking in the Spirit, growing in faith, and bearing fruit for His Kingdom.</PublicCopy></p>
          </div>
          <div style={{ display:'flex', flexDirection:'column', gap:28 }}>
            {videos.map((s, i) => (
              <div key={s.id}>
                <div style={{ fontSize:11, fontWeight:700, letterSpacing:'1.5px', textTransform:'uppercase', color:C.blue, marginBottom:10 }}>Sermon {i + 1}</div>
                <VideoEmbed videoId={s.id} title={s.title} />
              </div>
            ))}
          </div>
          <div style={{ marginTop:28, textAlign:'center' }}>
            <a href="https://www.youtube.com/@PLWMManilaCentralChurch" target="_blank" rel="noopener noreferrer">
              <button style={{ background:'#FF0000', color:'#fff', border:'none', padding:'11px 24px', borderRadius:8, fontSize:14, fontWeight:600, cursor:'pointer', fontFamily:'inherit', display:'inline-flex', alignItems:'center', gap:8 }}>
                ▶ View Full Channel on YouTube
              </button>
            </a>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}

// ── WORLD MISSION ─────────────────────────────────────────────
export function WorldMissionPage() {
  const churches = useWebsiteContent('branch-directory.churches', CHURCHES);
  const branches = useWebsiteContent('branch-directory.mission-branches', MISSION_BRANCHES);
  const regions = useWebsiteContent('world-mission.regional-directory', [
    { title: 'Manila Region', body: 'Metro Manila, Calabarzon, Cavite, Batangas' },
    { title: 'Visayas', body: 'Cebu, Iloilo, Leyte, Samar, Bohol' },
    { title: 'Mindanao', body: 'CDO, Davao, Cotabato, Sultan Kudarat' },
    { title: 'Palawan & Islands', body: 'Palawan, Masbate, Catanduanes, Basilan' },
  ]);
  return (
    <PublicLayout>
      <PageHero breadcrumbs={[{label:'Home',path:'/'},{label:'World Mission'}]} title="World Mission" sub="Spreading the Gospel across every island of the Philippines and beyond" />
      <section style={{ background: C.white, padding: '72px 24px' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto' }}>
          <div className="pub-2col" style={{ marginBottom: 56 }}>
            <div>
              <div style={{ background:C.navy, borderRadius:12, padding:'20px 22px', marginBottom:24, position:'relative', overflow:'hidden' }}>
                <div style={{ position:'absolute', right:12, top:-10, fontFamily:"'Lora',serif", fontSize:80, color:'rgba(255,255,255,0.05)', lineHeight:1 }}>"</div>
                <p style={{ fontFamily:"'Lora',serif", fontSize:'1.05rem', color:'#fff', lineHeight:1.6, marginBottom:8 }}><PublicCopy field="world-mission.copy-1">"I shall not die, but live, And declare the works of the LORD."</PublicCopy></p>
                <span style={{ fontSize:12, color:C.gold, fontWeight:700 }}>— Psalm 118:17</span>
              </div>
              <p style={{ fontSize:15, color:C.sub, lineHeight:1.75, marginBottom:20 }}><PublicCopy field="world-mission.copy-2">
                Manila Central Church stands as the mother church of PLWM — the Philippine Life Word Mission. Through decades of faithful ministry, we have grown to plant churches and establish mission branches across every region of the Philippines.
              </PublicCopy></p>
              <div style={{ display:'flex', gap:14, flexWrap:'wrap' }}>
                {[[churches.length,'PLWM Churches'],[branches.length,'Mission Branches'],['3','Major Island Groups']].map(([num,label])=>(
                  <div key={label} style={{ flex:1, minWidth:100, background:C.off, border:`1.5px solid ${C.border}`, borderRadius:10, padding:'14px', textAlign:'center' }}>
                    <div style={{ fontFamily:"'Lora',serif", fontSize:'1.8rem', fontWeight:900, color:C.blue }}>{num}</div>
                    <div style={{ fontSize:11, color:C.muted, fontWeight:600, textTransform:'uppercase', letterSpacing:'0.5px', marginTop:3 }}>{label}</div>
                  </div>
                ))}
              </div>
              <div style={{ marginTop:24 }}>
                <Link to="/world-mission/status">
                  <button style={{ background:C.blue, color:'#fff', border:'none', padding:'12px 22px', borderRadius:8, fontSize:14, fontWeight:600, cursor:'pointer', fontFamily:'inherit' }}>
                    View Mission Status →
                  </button>
                </Link>
              </div>
            </div>
            <div>
              <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
                {regions.map(({ title: name, body: places }, index)=>(
                  <div key={name} style={{ display:'flex', gap:14, alignItems:'flex-start', background:C.off, border:`1.5px solid ${C.border}`, borderRadius:10, padding:'14px 16px' }}>
                    <span style={{ fontSize:22, flexShrink:0 }}><PublicIcon name={['pin', 'island', 'palm', 'wave'][index] || 'pin'} size={20} /></span>
                    <div>
                      <div style={{ fontWeight:700, color:C.text, fontSize:14, marginBottom:3 }}>{name}</div>
                      <div style={{ fontSize:12.5, color:C.muted }}>{places}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}

  // ── PLWM Churches (108 total from official map) ──────────
const CHURCHES = [
    'Manila Central Church','Naga Church','Quezon City Church','Cavite Church','Ortigas Church',
    'Pili Church','Subic Church','Malolos Church','Bani Church','Tagkawayan Church',
    'Angat Church','Lapidario Church','Dasmariñas Church','Palawan Church','Calauan Church',
    'Ligao Church','San Jose Del Monte Church','Bato Catanduanes Church','Manila City Church','Castillejos Church',
    'Kaylavay Church','Davao Toril Church','Siit Church','Cebu Church','Cagayan De Oro Church',
    'Tanauan Church (Taal Galilee Retreat Center)','Sultan Kudarat Church','Malasiqui Church','Iloilo Church','Palawan Quezon Church',
    'Hilongos, Leyte Church','Angeles Church','Virac Church','Dumaguete Church','Cabiao Church',
    'Caloocan Church','Sta. Magdalena Church','Bagong Silang Church','Santa Rosa Church','Marilao Church',
    'Tambac Church','Tanza Church','San Narciso Church','Ilagan Church','Tarlac Church',
    'Camalig Church','Palawan Roxas Church','Imus Church','Ragay Church','Sipocot Church',
    'Agno Church','Sta. Cruz Church','Valenzuela Church','Baclaran Church','Bacolod Church',
    'Pamplona Church','San Fabian Church','Hagonoy Church','Sta. Maria Church (Isabela)','Guinayangan Church',
    'Gigmoto Church','Palawan Sta. Teresita Church','Umingan Church','Quezon City East Church','Española Church (Palawan)',
    'San Rafael Church (Iloilo)','Ballesteros Church (Cagayan)','Antonino Church (Palawan)','Davao City Church','Baybay Church (Leyte)',
    'Burias Church (Masbate)','Tinambac Church (Naga)','Bataan Church','Tablon Church (CDO)','Langkaan Church',
    'Calauag Church','Capalonga Church','Burgos Ilocos Sur Church','San Manuel Church','Bocaue Church',
    'Abongan Church','Tanatanaon Church','Antipolo Church','Panitan Church','Iloilo City Church',
    'Sto. Nino Church','Bacoor Church','Gingoog City Church','Apalit Church','Sagay Bato Church',
    'Ramon Church','Tondo Church','Tagaytay Church','Pandi Church','Sual Church',
    'Baguio Church','Iba Church','Tubao Church','Tumarbong Church','Dumaran Island Church',
    'Legaspi Church','Pasacao Church','Tiaong Church','Sibuyan Romblon Church','Catubig Church (Northern Samar)',
    'Mariveles Church','Siaton Church','Meycauayan Church',
  ];

  // ── PLWM Mission Branches (60 total from official map) ───
const MISSION_BRANCHES = [
    'Gapan (Cabiao)','Iriga (Naga)','Daet (Sipocot)','Caramoan (Naga)','Talisay (Sipocot)',
    'Concepcion (Angeles)','Carmen, Bohol (Cebu, Ortigas)','Pitogo (Cebu)','Rosario (Ortigas)','Lipa (Tanauan)',
    'Lopez (Tagkawayan)','Capoocan (Ortigas)','Tacloban (Cebu)','Hitaasan (Imus)','General Trias (Lapidario)',
    'Indang (Tanza)','Dumangas (Iloilo)','Pozorrubio (Malasiqui)','Baco Oriental Mindoro (Ortigas)','Payao (Baclaran)',
    'Ipil (Manila City)','Liloan (Cebu)','Simpocan (Palawan)','Bolinao (Bani)','Malatgao (Palawan)',
    'Bataraza (Palawan)','Aborlan (Palawan)','Dumarao (Palawan)','Aparri (Ballesteros)','DRT Area (Angat)',
    'Bamban (Angeles)','Buenavista (Sta. Rosa)','Ternate (Cavite)','Cabangan (San Narciso)','Reina Mercedes (Isabela)',
    'Talibon Bohol (Cebu)','Banilad (Kaylavay)','Lupi (Ragay)','El Nido (Palawan)','Tubli Caramoan (Virac)',
    'Hiyop Pandan (Virac)','Magsaysay (Davao)','Ocampo (Naga)','Tigaon (Pili)','Lobo (MCC)',
    'Daan Bantayan (Cebu)','Calapan Mindoro (Tanauan)','Santa Rita Samar (Cavite)','San Juan (San Fabian)','Benito Soliven (Ilagan)',
    'Kabankalan (Bagong Silang)','Opol (CDO)','Luna (Ilagan)','Tiwi (Langkaan)',"T'Boli (Sto. Nino)",
    'Calamba (Calauan)','Iniwaran (Burias)','San Vicente (Abongan)','Medellin (Cebu)','Gen. M. Natividad Nueva Ecija (Tarlac)',
  ];

// ── MISSION STATUS ────────────────────────────────────────────
export function MissionStatusPage() {
  const [activeTab, setActiveTab] = useState('churches');
  const [churchesExpanded, setChurchesExpanded] = useState(false);
  const [branchesExpanded, setBranchesExpanded] = useState(false);

  const churches = useWebsiteContent('branch-directory.churches', CHURCHES.map(name => ({ name })));
  const branches = useWebsiteContent('branch-directory.mission-branches', MISSION_BRANCHES.map(name => ({ name })));

  const PREVIEW_COUNT = 30;
  const isChurches   = activeTab === 'churches';
  const items        = isChurches ? churches : branches;
  const dotColor     = isChurches ? '#E53E3E' : C.gold;
  const expanded     = isChurches ? churchesExpanded : branchesExpanded;
  const setExpanded  = isChurches ? setChurchesExpanded : setBranchesExpanded;
  const visibleItems = expanded ? items : items.slice(0, PREVIEW_COUNT);

  return (
    <PublicLayout>
      <PageHero breadcrumbs={[{label:'Home',path:'/'},{label:'World Mission',path:'/world-mission'},{label:'Status'}]} title="Status of World Mission" sub="PLWM Churches and Mission Branches across the Philippines — 2026" />
      <section style={{ background:C.white, padding:'56px 24px 72px' }}>
        <div style={{ maxWidth:1100, margin:'0 auto' }}>

          {/* Stats — 2×2 on mobile, 4-col on desktop */}
          <div className="pub-stat-grid" style={{ marginBottom:48 }}>
            {[
              [churches.length,'PLWM Churches','Mother churches'],
              [branches.length,'Mission Branches','Nationwide'],
              ['3','Island Groups','Luzon · Visayas · Mindanao'],
              ['17','Metro Cellgroups','Active in Manila'],
            ].map(([num,label,sub])=>(
              <div key={label} style={{ background:C.off, border:`1.5px solid ${C.border}`, borderRadius:12, padding:'18px 16px', textAlign:'center' }}>
                <div style={{ fontFamily:"'Lora',serif", fontSize:'2rem', fontWeight:900, color:C.blue, lineHeight:1 }}>{num}</div>
                <div style={{ fontSize:13, fontWeight:700, color:C.text, margin:'5px 0 2px' }}>{label}</div>
                <div style={{ fontSize:11, color:C.muted }}>{sub}</div>
              </div>
            ))}
          </div>

          {/* Tab switcher */}
          <div style={{ borderBottom:`2px solid ${C.border}`, marginBottom:24, display:'flex', gap:0 }}>
            <button
              className={`ms-tab ms-tab-churches${activeTab==='churches' ? ' ms-active' : ''}`}
              onClick={() => setActiveTab('churches')}
            >
              <PublicIcon name="church" size={14} style={{ marginRight:6 }} />
              Churches <span style={{ fontSize:12, marginLeft:4, opacity:0.65 }}>({churches.length})</span>
            </button>
            <button
              className={`ms-tab ms-tab-branches${activeTab==='branches' ? ' ms-active' : ''}`}
              onClick={() => setActiveTab('branches')}
            >
              <PublicIcon name="leaf" size={14} style={{ marginRight:6 }} />
              Mission Branches <span style={{ fontSize:12, marginLeft:4, opacity:0.65 }}>({branches.length})</span>
            </button>
          </div>

          {/* Chip list */}
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(200px,1fr))', gap:7, marginBottom:16 }}>
            {visibleItems.map((ch,i)=>(
              <div key={i} style={{ display:'flex', alignItems:'center', gap:8, padding:'7px 12px', background:C.off, borderRadius:8, border:`1px solid ${C.border}` }}>
                <div style={{ width:6, height:6, borderRadius:'50%', background:dotColor, flexShrink:0 }} />
                <div style={{ minWidth: 0, overflowWrap: 'anywhere', fontSize: 12.5, color: C.text }}>
                  {ch.url ? <a href={ch.url} target="_blank" rel="noreferrer">{ch.name}</a> : <strong>{ch.name}</strong>}
                  {ch.address && <div>{ch.address}</div>}
                  {ch.phone && <div>{ch.phone}</div>}
                </div>
              </div>
            ))}
          </div>

          {/* Expand / collapse */}
          {items.length > PREVIEW_COUNT && (
            <div style={{ textAlign:'center', marginBottom:40 }}>
              <button
                onClick={() => setExpanded(e => !e)}
                style={{ background:C.off, border:`1.5px solid ${C.border}`, color:C.sub, fontSize:13, fontWeight:600, padding:'9px 22px', borderRadius:8, cursor:'pointer', fontFamily:'inherit' }}
              >
                {expanded ? '▲ Show less' : `▼ Show all ${items.length}`}
              </button>
            </div>
          )}

          {/* CTA */}
          <div style={{ background:C.navy, borderRadius:14, padding:'28px 32px', textAlign:'center' }}>
            <div style={{ fontFamily:"'Lora',serif", fontSize:'1.3rem', color:'#fff', fontWeight:700, marginBottom:10 }}>See the Full 2026 PLWM Map</div>
            <p style={{ fontSize:14, color:'rgba(255,255,255,0.6)', marginBottom:18, lineHeight:1.6 }}><PublicCopy field="branch-directory.copy-1">For the complete list of all PLWM churches and mission branches, visit the PLWM International website.</PublicCopy></p>
            <a href="https://www.jbch.org/en/mission/?cId=451" target="_blank" rel="noopener noreferrer">
              <button style={{ background:C.gold, color:C.navy, border:'none', padding:'12px 28px', borderRadius:8, fontSize:14, fontWeight:700, cursor:'pointer', fontFamily:'inherit' }}>Visit PLWM International →</button>
            </a>
          </div>

        </div>
      </section>
    </PublicLayout>
  );
}

// ── INTRODUCTION ──────────────────────────────────────────────
export function IntroductionPage() {
  return (
    <PublicLayout>
      <PageHero breadcrumbs={[{label:'Home',path:'/'},{label:'Introduction'}]} title="Welcome to Manila Central Church" sub="The mother church of Philippine Life Word Mission (PLWM)" />
      <section style={{ background:C.white, padding:'72px 24px' }}>
        <div style={{ maxWidth:1060, margin:'0 auto' }}>
          <div className="pub-2col" style={{ marginBottom:56 }}>
            <div>
              <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:14, fontSize:11, fontWeight:700, letterSpacing:2, textTransform:'uppercase', color:C.blue }}>
                <span style={{ width:20, height:2, background:C.blue, borderRadius:2, display:'inline-block' }} />Our Purpose
              </div>
              <h2 style={{ fontFamily:"'Lora',serif", fontSize:'clamp(1.5rem,2.5vw,2rem)', fontWeight:700, color:C.text, marginBottom:20, lineHeight:1.3 }}><PublicCopy field="introduction.copy-1">Three Core Commitments</PublicCopy></h2>
              {[
                { icon:'lightbulb', title:'Prove the existence of God', body:'You can meet the living God who created the heavens and the earth, governs the history of mankind, loves humanity, solidifies the foundation of righteousness, and judges the world with righteousness and holiness.' },
                { icon:'book', title:"Testify to the truthfulness of the Bible", body:"The Bible is written by the inspiration of God that contains the amazing grace of the living God, the destiny of mankind and the gospel of Jesus Christ. The beginning and the end of human history is written in the Bible. The Bible is not a mere religious book but God's history." },
                { icon:'cross', title:'Preach the Gospel of Jesus Christ', body:'Through Jesus Christ, a good gospel news of redemption is delivered to the people who are suffering from sins. Moreover, we help them to live a new life with the hope of heaven that has been attained from salvation.' },
              ].map((item,i)=>(
                <div key={i} style={{ marginBottom:20 }}>
                  <div style={{ display:'flex', alignItems:'flex-start', gap:12 }}>
                    <div style={{ width:38, height:38, background:'rgba(21,101,192,0.10)', borderRadius:9, display:'flex', alignItems:'center', justifyContent:'center', fontSize:17, flexShrink:0, marginTop:2 }}><PublicIcon name={item.icon} size={17} /></div>
                    <div>
                      <div style={{ fontFamily:"'Lora',serif", fontSize:'1rem', fontWeight:700, color:C.text, marginBottom:6 }}>{item.title}</div>
                      <div style={{ fontSize:14, color:C.sub, lineHeight:1.7 }}>{item.body}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div>
              <div style={{ background:C.navy, borderRadius:14, padding:'28px', marginBottom:20 }}>
                <div style={{ fontFamily:"'Lora',serif", fontSize:'1.25rem', color:'#fff', fontWeight:700, marginBottom:8 }}>Manila Central Church</div>
                <div style={{ fontSize:12, color:C.gold, fontWeight:700, textTransform:'uppercase', letterSpacing:'1px', marginBottom:16 }}>PLWM — Parañaque City, Philippines</div>
                <p style={{ fontSize:14, color:'rgba(255,255,255,0.65)', lineHeight:1.75, marginBottom:20 }}><PublicCopy field="introduction.copy-2">
                  Manila Central Church is the mother church of the Philippine Life Word Mission (PLWM) — a Gospel-centered, Bible-based mission organization with churches and mission branches across all major islands of the Philippines.
                </PublicCopy></p>
                <div style={{ borderTop:'1px solid rgba(255,255,255,0.12)', paddingTop:16, display:'flex', flexDirection:'column', gap:10 }}>
                  {[
                    ['pin', 'Address', 'Lot 2 Block 2 Filipinas Ave. UPS 5, Brgy. San Isidro, Parañaque City'],
                    ['calendar', 'Founded', 'Manila Central Church — PLWM Philippines'],
                    ['cross', 'Mission', 'Prove God · Testify the Bible · Preach the Gospel'],
                  ].map(([icon,label,val])=>(
                    <div key={label} style={{ display:'flex', alignItems:'flex-start', gap:10 }}>
                      <div style={{ width:28, height:28, background:'rgba(255,255,255,0.07)', borderRadius:6, display:'flex', alignItems:'center', justifyContent:'center', fontSize:12, flexShrink:0 }}><PublicIcon name={icon} size={12} /></div>
                      <div>
                        <div style={{ fontSize:10, fontWeight:700, color:'rgba(255,255,255,0.4)', textTransform:'uppercase', letterSpacing:'0.5px' }}>{label}</div>
                        <div style={{ fontSize:13, color:'rgba(255,255,255,0.75)' }}>{val}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div style={{ display:'flex', gap:10 }}>
                <Link to="/introduction/beliefs" style={{ flex:1 }}>
                  <button style={{ background:C.blue, color:'#fff', border:'none', padding:'11px', borderRadius:8, fontSize:13, fontWeight:600, cursor:'pointer', fontFamily:'inherit', width:'100%' }}>What We Believe</button>
                </Link>
                <Link to="/introduction/ci" style={{ flex:1 }}>
                  <button style={{ background:C.off, color:C.text, border:`1.5px solid ${C.border}`, padding:'11px', borderRadius:8, fontSize:13, fontWeight:600, cursor:'pointer', fontFamily:'inherit', width:'100%' }}>C.I</button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}

// ── WHAT WE BELIEVE ───────────────────────────────────────────
export function WhatWeBelievePage() {
  const BELIEFS = [
    {
      title: 'The Holy Bible',
      image: '/bible.webp',
      items: [
        "The Old and New Testaments of the Bible are the complete word of God, and they are accurate and without error.",
        "The 66 books of the Bible were written through God's revelation and the inspiration of the Holy Spirit.",
        "Complete knowledge of God is given only through the Bible.",
        "Salvation can only be obtained through the Bible.",
      ],
    },
    {
      title: 'God',
      image: '/god.webp',
      items: [
        "God is spirit, self-existent, all-knowing, all-powerful, omnipresent, and one in essence.",
        "God is supremely holy, righteous, perfectly loving, and merciful.",
        "God is one in essence but exists in three persons: the Father, the Son, and the Holy Spirit.",
        "God is the Creator, Sustainer, Provider, and Judge.",
      ],
    },
    {
      title: 'Jesus Christ',
      image: '/jesus.webp',
      items: [
        "Jesus Christ is one of the persons of the Trinity and is God.",
        "Jesus Christ, as the Son of God, came as a man and is the only mediator between God and humanity.",
        "Jesus Christ bore the sins of the world and, through His death on the cross, achieved eternal atonement.",
        "Jesus Christ rose from the dead three days after His crucifixion and ascended to heaven forty days later, where He lives as our mediator.",
      ],
    },
    {
      title: 'The Holy Spirit',
      image: '/hs.webp',
      items: [
        "The Holy Spirit is one of the persons of the Trinity and is God.",
        "The Holy Spirit convicts people of sin and gives new birth through the Word of God.",
        "The Holy Spirit dwells in the hearts of believers and helps them grow in faith.",
        "The Holy Spirit unites believers, building up the Church, which is the body of Christ.",
      ],
    },
    {
      title: 'Humans',
      image: '/humans.webp',
      items: [
        "Humans were created in the image of God as spiritual beings for the purpose of glorifying God.",
        "God gave humans free will, but Adam sinned by disobeying God's command.",
        "All people will face death, and after that, there will be God's judgment.",
      ],
    },
    {
      title: 'Salvation',
      image: '/salvation.webp',
      items: [
        "Salvation is by God's grace, not based on human actions, and can only be obtained through faith.",
        "Repentance, which leads to the forgiveness of sins, must precede salvation.",
        "One is justified by faith.",
        "A person receives salvation by believing in Jesus Christ and through the forgiveness of sins.",
        "Salvation is certain, eternal, and complete.",
        "After salvation, one must live a sanctified life, becoming more like Christ.",
        "When Christ returns, Christians will be glorified.",
      ],
    },
    {
      title: 'Church',
      image: '/church.webp',
      items: [
        "The Church is a spiritual, personal community of born-again Christians united by the Holy Spirit.",
        "The Church is the body of Christ, and Christians are members of that body, each with their own role.",
        "God provides His Word through the Church and helps believers grow in their faith.",
        "The Church administers the sacraments as commanded by Jesus.",
        "The Church should be devoted to the Word, prayer, fellowship, and evangelism.",
      ],
    },
    {
          title: 'The Millennial Kingdom & Eternal Kingdom',
          image: '/mk.png',
          items: [
            "Christ, who returns to the earth, will reign over the world for a thousand years.",
            "Born-again Christians will enjoy eternal life and blessedness with Christ in heaven.",
          ],
        },
  ];

  const publishedBeliefs = useWebsiteContent('beliefs.sections', null);
  const beliefs = publishedBeliefs ? publishedBeliefs.map(({ title, image, body }) => ({ title, image, items: body.split('\n').map(line => line.trim()).filter(Boolean) })) : BELIEFS;

  // Scroll-reveal: observe each belief section
  const rowRefs = useRef([]);
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => entries.forEach(e => {
        if (e.isIntersecting) e.target.classList.add('wwb-visible');
      }),
      { threshold: 0.15 }
    );
    rowRefs.current.forEach(el => { if (el) observer.observe(el); });
    return () => observer.disconnect();
  }, [publishedBeliefs]);

  // TOC dot active tracking
  const tocRef = useRef([]);
  useEffect(() => {
    const sectionObserver = new IntersectionObserver(
      (entries) => entries.forEach(e => {
        const idx = rowRefs.current.indexOf(e.target);
        if (idx !== -1 && tocRef.current[idx]) {
          tocRef.current.forEach(d => d && d.classList.remove('wwb-dot-active'));
          if (e.isIntersecting) tocRef.current[idx].classList.add('wwb-dot-active');
        }
      }),
      { threshold: 0.4 }
    );
    rowRefs.current.forEach(el => { if (el) sectionObserver.observe(el); });
    return () => sectionObserver.disconnect();
  }, [publishedBeliefs]);

  const scrollTo = (i) => {
    rowRefs.current[i]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  return (
    <PublicLayout>
      {/* Inject Playfair Display + Crimson Pro */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,600;0,700;1,400&family=Crimson+Pro:wght@300;400;600&display=swap');

        /* Scroll-reveal */
        .wwb-row {
          opacity: 0;
          transform: translateY(28px);
          transition: opacity 0.7s ease, transform 0.7s ease;
        }
        .wwb-row.wwb-visible {
          opacity: 1;
          transform: translateY(0);
        }

        /* Image zoom on hover */
        .wwb-img-wrap { overflow: hidden; }
        .wwb-img-wrap img { transition: transform 0.6s ease; display: block; width: 100%; height: 100%; object-fit: cover; }
        .wwb-row:hover .wwb-img-wrap img { transform: scale(1.04); }

        /* TOC dots */
        .wwb-toc {
          position: fixed; right: 20px; top: 50%;
          transform: translateY(-50%);
          display: flex; flex-direction: column; gap: 10px;
          z-index: 500;
        }
        .wwb-dot {
          width: 9px; height: 9px; border-radius: 50%;
          background: rgba(11,36,71,0.18);
          border: 1.5px solid rgba(11,36,71,0.3);
          cursor: pointer;
          transition: all 0.25s;
          position: relative;
        }
        .wwb-dot:hover, .wwb-dot.wwb-dot-active {
          background: #C9A84C;
          border-color: #C9A84C;
          transform: scale(1.5);
        }
        .wwb-dot[data-label]:hover::before {
          content: attr(data-label);
          position: absolute; right: 18px; top: 50%;
          transform: translateY(-50%);
          background: #0B2447; color: #fff;
          font-family: 'Inter', sans-serif;
          font-size: 11px; font-weight: 500;
          padding: 4px 10px; border-radius: 6px;
          white-space: nowrap; pointer-events: none;
        }

        /* Scripture quote mark */
        .wwb-scripture { position: relative; overflow: hidden; }
        .wwb-scripture::before {
          content: '"';
          position: absolute; left: 50%; top: -60px;
          transform: translateX(-50%);
          font-family: 'Playfair Display', serif;
          font-size: 20rem; line-height: 1;
          color: rgba(255,255,255,0.03);
          pointer-events: none; user-select: none;
        }

        @media (max-width: 800px) {
          .wwb-row { grid-template-columns: 1fr !important; }
          .wwb-row .wwb-img-panel { order: 0 !important; min-height: 220px !important; }
          .wwb-row .wwb-text-panel { order: 1 !important; }
          .wwb-watermark { display: none !important; }
          .wwb-toc { display: none !important; }
        }
      `}</style>

      {/* Page hero */}
      <div className="page-hero">
        <div className="breadcrumb">
          <Link to="/">Home</Link> /&nbsp;
          <Link to="/introduction">Introduction</Link> /&nbsp;
          <span>What We Believe</span>
        </div>
        <h1 style={{ fontFamily: "'Playfair Display', 'Lora', Georgia, serif" }}><PublicCopy field="beliefs.copy-1">What We Believe</PublicCopy></h1>
        <p><PublicCopy field="beliefs.copy-2">The doctrinal foundation of Manila Central Church — Philippine Life Word Mission</PublicCopy></p>
      </div>

      {/* Intro strip */}
      <div style={{ background: '#F8F5F0', borderBottom: '1px solid #E8E2D8', padding: '28px 48px', textAlign: 'center' }}>
        <p style={{ fontFamily: "'Crimson Pro', 'Georgia', serif", fontSize: '1.15rem', color: C.sub, lineHeight: 1.85, maxWidth: 660, margin: '0 auto', fontStyle: 'italic' }}><PublicCopy field="beliefs.copy-3">
          These are the core beliefs that form the doctrinal foundation of our church, rooted in the Word of God and built on the Gospel of Jesus Christ.
        </PublicCopy></p>
      </div>

      {/* Belief rows */}
      <div>
        {beliefs.map((b, i) => {
          const imageLeft = i % 2 === 0;
          const padNum = String(i + 1).padStart(2, '0');
          return (
            <div
              key={i}
              ref={el => rowRefs.current[i] = el}
              className="wwb-row"
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                minHeight: 460,
                borderBottom: i < beliefs.length - 1 ? '1px solid #E8E2D8' : 'none',
                background: i % 2 === 0 ? '#FFFFFF' : '#F8F5F0',
              }}
            >
              {/* Image panel */}
              <div
                className="wwb-img-panel wwb-img-wrap"
                style={{ order: imageLeft ? 0 : 1, minHeight: 380, position: 'relative' }}
              >
                {b.image ? (
                  <img
                    src={process.env.PUBLIC_URL + b.image}
                    alt={b.title}
                    style={{ minHeight: 380 }}
                  />
                ) : (
                  <div style={{
                    width: '100%', height: '100%', minHeight: 380,
                    background: 'linear-gradient(135deg, #0B2447, #1A3D72)',
                    display: 'flex', flexDirection: 'column',
                    alignItems: 'center', justifyContent: 'center', gap: 14,
                  }}>
                    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="1.2">
                      <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
                    </svg>
                    <span style={{ fontFamily: "'Crimson Pro', serif", fontSize: 13, color: 'rgba(255,255,255,0.35)', letterSpacing: '2px', textTransform: 'uppercase' }}>
                      Image coming soon
                    </span>
                  </div>
                )}
                {/* Subtle diagonal overlay */}
                <div style={{
                  position: 'absolute', inset: 0, pointerEvents: 'none',
                  background: imageLeft
                    ? 'linear-gradient(to right, rgba(11,36,71,0.10), transparent)'
                    : 'linear-gradient(to left, rgba(11,36,71,0.10), transparent)',
                }} />
              </div>

              {/* Text panel */}
              <div
                className="wwb-text-panel"
                style={{
                  order: imageLeft ? 1 : 0,
                  padding: 'clamp(36px, 5vw, 68px)',
                  display: 'flex', flexDirection: 'column', justifyContent: 'center',
                  position: 'relative', overflow: 'hidden',
                }}
              >
                {/* Watermark number */}
                <div
                  className="wwb-watermark"
                  style={{
                    position: 'absolute',
                    [imageLeft ? 'right' : 'left']: -8,
                    top: '50%', transform: 'translateY(-55%)',
                    fontFamily: "'Playfair Display', serif",
                    fontSize: 'clamp(7rem, 13vw, 10rem)',
                    fontWeight: 700, lineHeight: 1,
                    color: C.navy, opacity: 0.045,
                    userSelect: 'none', pointerEvents: 'none',
                    letterSpacing: -4,
                  }}
                >
                  {padNum}
                </div>

                {/* Number badge */}
                <div style={{
                  width: 32, height: 32, borderRadius: 8,
                  background: C.navy, color: '#fff',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontFamily: "'Inter', sans-serif",
                  fontSize: 12, fontWeight: 700,
                  marginBottom: 16, flexShrink: 0,
                  position: 'relative', zIndex: 1,
                }}>
                  {i + 1}
                </div>

                {/* Gold accent + title */}
                <div style={{ marginBottom: 22, position: 'relative', zIndex: 1 }}>
                  <div style={{ width: 36, height: 3, background: C.gold, borderRadius: 2, marginBottom: 10 }} />
                  <h2 style={{
                    fontFamily: "'Playfair Display', 'Lora', Georgia, serif",
                    fontSize: 'clamp(1.3rem, 2.5vw, 1.75rem)',
                    fontWeight: 700, color: C.navy,
                    lineHeight: 1.2, margin: 0,
                  }}>
                    {b.title}
                  </h2>
                </div>

                {/* Belief points */}
                <ol style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 13, position: 'relative', zIndex: 1 }}>
                  {b.items.map((item, j) => (
                    <li key={j} style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                      <span style={{
                        flexShrink: 0, width: 22, height: 22, borderRadius: '50%',
                        background: 'rgba(21,101,192,0.1)', color: C.blue,
                        fontFamily: "'Inter', sans-serif",
                        fontSize: 10, fontWeight: 700,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        marginTop: 3,
                      }}>
                        {j + 1}
                      </span>
                      <span style={{
                        fontFamily: "'Crimson Pro', Georgia, serif",
                        fontSize: '1.05rem', color: C.sub, lineHeight: 1.75,
                      }}>
                        {item}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          );
        })}
      </div>

      {/* Scripture footer */}
      <div className="wwb-scripture" style={{ background: C.navy, padding: '72px 24px', textAlign: 'center' }}>
        <blockquote style={{
          fontFamily: "'Playfair Display', 'Lora', Georgia, serif",
          fontSize: 'clamp(1.1rem, 2.8vw, 1.55rem)',
          fontStyle: 'italic', color: 'rgba(255,255,255,0.88)',
          lineHeight: 1.7, maxWidth: 680, margin: '0 auto 16px',
          position: 'relative', zIndex: 1,
        }}>
          &ldquo;All Scripture is God-breathed and is useful for teaching, rebuking, correcting and training in righteousness.&rdquo;
        </blockquote>
        <cite style={{
          fontFamily: "'Inter', sans-serif",
          fontSize: 12, fontWeight: 700,
          color: C.gold, letterSpacing: '1.5px',
          textTransform: 'uppercase',
          position: 'relative', zIndex: 1,
        }}>
          — 2 Timothy 3:16
        </cite>
      </div>

      {/* Sticky TOC dots */}
      <div className="wwb-toc">
        {beliefs.map((b, i) => (
          <div
            key={i}
            ref={el => tocRef.current[i] = el}
            className="wwb-dot"
            data-label={b.title}
            onClick={() => scrollTo(i)}
          />
        ))}
      </div>

    </PublicLayout>
  );
}
// ── C.I (Church Identity) ─────────────────────────────────────
export function CIPage() {
  return (
    <PublicLayout>
      <PageHero breadcrumbs={[{label:'Home',path:'/'},{label:'Introduction',path:'/introduction'},{label:'C.I'}]} title="C.I — Church Identity" sub="The identity and symbol of Manila Central Church — Philippine Life Word Mission" />
      <section style={{ background:C.white, padding:'72px 24px' }}>
        <div style={{ maxWidth:860, margin:'0 auto' }}>
          <div className="pub-ci-col" style={{ marginBottom:56 }}>
            <div>
              {/* Church Identity Banner */}
              <div style={{ borderRadius:16, overflow:'hidden', aspectRatio:'1', background:C.navy }}>
                <img
                  src={process.env.PUBLIC_URL + '/banner.webp'}
                  alt="Manila Central Church — PLWM"
                  style={{ width:'100%', height:'100%', objectFit:'cover', display:'block' }}
                />
              </div>
            </div>
            <div>
              <h2 style={{ fontFamily:"'Lora',serif", fontSize:'1.5rem', fontWeight:700, color:C.text, marginBottom:20 }}><PublicCopy field="church-identity.copy-1">Philippine Life Word Mission</PublicCopy></h2>
              <p style={{ fontSize:15, color:C.sub, lineHeight:1.75, marginBottom:20 }}>
                The name "Life Word Mission" comes from the core mission of the organization: to bring the <strong>Word of Life</strong> — the Gospel of Jesus Christ — to all people across the Philippines and the world.
              </p>
              <p style={{ fontSize:15, color:C.sub, lineHeight:1.75, marginBottom:24 }}><PublicCopy field="church-identity.copy-2">
                Manila Central Church serves as the anchor and mother church of PLWM in the Philippines, coordinating missions, training evangelists, and supporting the planting of churches across every region.
              </PublicCopy></p>
              <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
                {[
                  [(<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>), 'Life', 'The Gospel of Jesus Christ — the Word that gives eternal life'],
                  [(<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>), 'Word', "The Bible — God's complete and infallible revelation to mankind"],
                  [(<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>), 'Mission', 'The calling to go and declare the works of the LORD to all nations']
                ].map(([icon,title,desc])=>(
                  <div key={title} style={{ display:'flex', gap:12, alignItems:'flex-start', background:C.off, borderRadius:10, padding:'12px 14px', border:`1px solid ${C.border}` }}>
                    <span style={{ fontSize:18 }}>{icon}</span>
                    <div>
                      <div style={{ fontSize:14, fontWeight:700, color:C.text, marginBottom:2 }}>{title}</div>
                      <div style={{ fontSize:13, color:C.muted }}>{desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Verse */}
          <div style={{ background:C.navy, borderRadius:14, padding:'28px 32px', textAlign:'center' }}>
            <p style={{ fontFamily:"'Lora',serif", fontSize:'1.3rem', color:'#fff', lineHeight:1.65, marginBottom:10, fontStyle:'italic' }}><PublicCopy field="church-identity.copy-3">
              "Declare his glory among the nations, his marvelous works among all the peoples."
            </PublicCopy></p>
            <span style={{ fontSize:13, color:C.gold, fontWeight:700 }}>— Psalm 96:3</span>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
