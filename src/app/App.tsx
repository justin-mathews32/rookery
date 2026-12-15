import {
  ChartNoAxesCombined,
} from 'lucide-react';
import { useEffect } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { AnalysisPage } from '@/features/analysis/AnalysisPage';
import { DrillPage } from '@/features/drill/DrillPage';
import { PlayPage } from '@/features/play/PlayPage';
import { ReviewIndex } from '@/features/review/ReviewIndex';
import { ReviewPage } from '@/features/review/ReviewPage';
import { LearnIndex } from '@/features/learn/LearnIndex';
import { LessonPage } from '@/features/learn/LessonPage';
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
          <Route path="play" element={<PlayPage />} />
          <Route path="learn" element={<LearnIndex />} />
          <Route path="learn/:id" element={<LessonPage />} />
          <Route path="drill" element={<DrillPage />} />
          <Route path="openings" element={<LibraryPage />} />
          <Route path="openings/:id" element={<OpeningPage />} />
          <Route path="review" element={<ReviewIndex />} />
          <Route path="review/:gameId" element={<ReviewPage />} />
          <Route path="analysis" element={<AnalysisPage />} />
          <Route path="progress" element={<ComingSoon title="Progress" icon={ChartNoAxesCombined} phase={9} />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/analysis" replace />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
