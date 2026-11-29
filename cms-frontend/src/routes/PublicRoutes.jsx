import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { v2Path } from '../pages/public/v2/base';

// Public church website only. The management system, auth flows, and member
// portal are intentionally absent from this bundle.
const HomePageV2 = lazy(() => import('../pages/public/v2/HomePageV2'));
const AlbumV2 = lazy(() => import('../pages/public/v2/AlbumV2'));
const IntroductionV2 = lazy(() => import('../pages/public/v2/pages/IntroductionV2'));
const BeliefsV2 = lazy(() => import('../pages/public/v2/pages/BeliefsV2'));
const ChurchIdentityV2 = lazy(() => import('../pages/public/v2/pages/ChurchIdentityV2'));
const WorldMissionV2 = lazy(() => import('../pages/public/v2/pages/WorldMissionV2'));
const MissionStatusV2 = lazy(() => import('../pages/public/v2/pages/MissionStatusV2'));
const SermonHubV2 = lazy(() => import('../pages/public/v2/pages/SermonHubV2'));
const WatchV2 = lazy(() => import('../pages/public/v2/pages/WatchV2'));
const LatestSermonV2 = lazy(() => import('../pages/public/v2/pages/LatestSermonV2'));
const SundaySermonV2 = lazy(() => import('../pages/public/v2/pages/SundaySermonV2'));
const ChristianLifeV2 = lazy(() => import('../pages/public/v2/pages/ChristianLifeV2'));
const BibleSeminarV2 = lazy(() => import('../pages/public/v2/pages/BibleSeminarV2'));
const BibleSeminarAdultsV2 = lazy(() => import('../pages/public/v2/pages/BibleSeminarAdultsV2'));

export default function PublicRoutes() {
  return (
    <Suspense fallback={<div style={{ minHeight: '60vh', padding: 32 }}>Loading…</div>}>
      <Routes>
        <Route path="/" element={<HomePageV2 />} />
        <Route path="/album" element={<AlbumV2 />} />
        <Route path="/introduction" element={<IntroductionV2 />} />
        <Route path="/introduction/beliefs" element={<BeliefsV2 />} />
        <Route path="/introduction/ci" element={<ChurchIdentityV2 />} />
        <Route path="/world-mission" element={<WorldMissionV2 />} />
        <Route path="/world-mission/status" element={<MissionStatusV2 />} />
        <Route path="/sermon" element={<SermonHubV2 />} />
        <Route path="/watch" element={<WatchV2 />} />
        <Route path="/sermon/latest" element={<LatestSermonV2 />} />
        <Route path="/sermon/sunday" element={<SundaySermonV2 />} />
        <Route path="/sermon/christian-life" element={<ChristianLifeV2 />} />
        <Route path="/bible-seminar" element={<BibleSeminarV2 />} />
        <Route path="/bible-seminar/adults" element={<BibleSeminarAdultsV2 />} />
        <Route path="*" element={<Navigate to={v2Path('/')} replace />} />
      </Routes>
    </Suspense>
  );
}
