import PublicLayoutV2 from './PublicLayoutV2';
import HeroSection from './components/sections/HeroSection';
import ThisWeek from './components/sections/ThisWeek';
import EventsSection from './components/sections/EventsSection';
import MissionSection from './components/sections/MissionSection';
import FilmBand from './components/sections/FilmBand';
import AlbumSection from './components/sections/AlbumSection';
import './home.css';

export default function HomePageV2() {
  return (
    <PublicLayoutV2>
      <HeroSection />

      <div className="v2-wrap v2-home-wide v2-visit-panel">
        <ThisWeek />
        <EventsSection />
      </div>

      <div className="v2-life v2-dark">
        <div className="v2-wrap v2-home-wide v2-life-inner">
          <AlbumSection />
          <div className="v2-life-aside">
            <FilmBand />
            <MissionSection />
          </div>
        </div>
      </div>
    </PublicLayoutV2>
  );
}
