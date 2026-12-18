import { useEffect } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { ErrorBoundary } from '@/components/layout/ErrorBoundary';
import { AnalysisPage } from '@/features/analysis/AnalysisPage';
import { DrillPage } from '@/features/drill/DrillPage';
import { ExplorePage } from '@/features/explore/ExplorePage';
import { HomePage } from '@/features/home/HomePage';
import { PlayPage } from '@/features/play/PlayPage';
import { ProgressPage } from '@/features/progress/ProgressPage';
import { ReviewIndex } from '@/features/review/ReviewIndex';
import { ReviewPage } from '@/features/review/ReviewPage';
import { LearnIndex } from '@/features/learn/LearnIndex';
import { LessonPage } from '@/features/learn/LessonPage';
import { LibraryPage } from '@/features/openings/LibraryPage';
import { OpeningPage } from '@/features/openings/OpeningPage';
import { SettingsPage } from '@/features/settings/SettingsPage';
import { hydrateSettings } from '@/stores/settingsStore';
import { useApplyTheme } from '@/stores/useApplyTheme';

export function App() {
  useApplyTheme();
  useEffect(() => {
    void hydrateSettings();
  }, []);
  return (
    <HashRouter>
      <ErrorBoundary>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<HomePage />} />
          <Route path="play" element={<PlayPage />} />
          <Route path="learn" element={<LearnIndex />} />
          <Route path="learn/:id" element={<LessonPage />} />
          <Route path="drill" element={<DrillPage />} />
          <Route path="openings" element={<LibraryPage />} />
          <Route path="openings/:id" element={<OpeningPage />} />
          <Route path="review" element={<ReviewIndex />} />
          <Route path="review/:gameId" element={<ReviewPage />} />
          <Route path="explore" element={<ExplorePage />} />
          <Route path="analysis" element={<AnalysisPage />} />
          <Route path="progress" element={<ProgressPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
      </ErrorBoundary>
    </HashRouter>
  );
}
