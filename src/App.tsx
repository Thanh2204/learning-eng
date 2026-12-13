import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { AppProvider, useApp } from './context/AppContext';
import { AppLayout } from './components/layout/AppLayout';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { RoadmapPage } from './pages/RoadmapPage';
import { IeltsHubPage } from './pages/IeltsHubPage';
import { TopicDetailPage } from './pages/TopicDetailPage';
import {
  ConversationHubPage,
  GrammarHubPage,
  PracticeHubPage,
  ShadowingHubPage,
  VocabularyHubPage,
} from './pages/HubPages';
import { SmartReviewPage } from './pages/SmartReviewPage';
import { NotebookPage } from './pages/NotebookPage';
import { ProgressPage } from './pages/ProgressPage';
import { SettingsPage } from './pages/SettingsPage';
import { SpeakingWritingLabPage } from './pages/SpeakingWritingLabPage';

const AppRoutes: React.FC = () => {
  const { isAuthenticated } = useApp();

  if (!isAuthenticated) {
    return <AuthPage />;
  }

  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/roadmap" element={<RoadmapPage />} />
        <Route path="/ielts" element={<IeltsHubPage />} />
        <Route path="/topics/:slug" element={<TopicDetailPage />} />
        <Route path="/vocabulary" element={<VocabularyHubPage />} />
        <Route path="/grammar" element={<GrammarHubPage />} />
        <Route path="/practice" element={<PracticeHubPage />} />
        <Route path="/conversation" element={<ConversationHubPage />} />
        <Route path="/shadowing" element={<ShadowingHubPage />} />
        <Route path="/studio" element={<SpeakingWritingLabPage />} />
        <Route path="/review" element={<SmartReviewPage />} />
        <Route path="/notebook" element={<NotebookPage />} />
        <Route path="/progress" element={<ProgressPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
};

export function App() {
  return (
    <ThemeProvider>
      <AppProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </AppProvider>
    </ThemeProvider>
  );
}

export default App;
