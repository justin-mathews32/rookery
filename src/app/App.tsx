import {
  ChartNoAxesCombined, ClipboardCheck, GraduationCap, Swords, Target,
} from 'lucide-react';
import { useEffect } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { AnalysisPage } from '@/features/analysis/AnalysisPage';
import { LibraryPage } from '@/features/openings/LibraryPage';
import { OpeningPage } from '@/features/openings/OpeningPage';
import { ComingSoon } from '@/features/placeholder/ComingSoon';
import { SettingsPage } from '@/features/settings/SettingsPage';
import { hydrateSettings } from '@/stores/settingsStore';

export function App() {
  useEffect(() => {
    void hydrateSettings();
  }, []);
  return (
    <HashRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<Navigate to="/analysis" replace />} />
          <Route path="play" element={<ComingSoon title="Play" icon={Swords} phase={6} />} />
          <Route path="learn" element={<ComingSoon title="Learn" icon={GraduationCap} phase={4} />} />
          <Route path="drill" element={<ComingSoon title="Drill" icon={Target} phase={5} />} />
          <Route path="openings" element={<LibraryPage />} />
          <Route path="openings/:id" element={<OpeningPage />} />
          <Route path="review" element={<ComingSoon title="Review" icon={ClipboardCheck} phase={7} />} />
          <Route path="analysis" element={<AnalysisPage />} />
          <Route path="progress" element={<ComingSoon title="Progress" icon={ChartNoAxesCombined} phase={9} />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/analysis" replace />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
