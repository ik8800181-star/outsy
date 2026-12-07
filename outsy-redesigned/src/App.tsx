import { useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { OutsyProvider, useOutsy } from './context/OutsyContext';
import { Activity } from './types/outsy';
import { AppLayout } from './components/AppLayout';
import { ActivityDetailModal } from './components/ActivityDetailModal';
import { ProfilePreviewModal } from './components/ProfilePreviewModal';
import { HomePage } from './pages/HomePage';
import { DiscoverPage } from './pages/DiscoverPage';
import { ImFreePage } from './pages/ImFreePage';
import { CreateActivityPage } from './pages/CreateActivityPage';
import { SavedPage } from './pages/SavedPage';
import { MyActivitiesPage } from './pages/MyActivitiesPage';
import { ProfilePage } from './pages/ProfilePage';
import { AuthPage } from './pages/AuthPage';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useOutsy();
  const location = useLocation();
  if (loading) return null;
  if (!user) {
    return <Navigate to="/auth" state={{ from: location.pathname }} replace />;
  }
  return <>{children}</>;
}

function OutsyRoutes() {
  const { activities } = useOutsy();
  const [selectedActivityId, setSelectedActivityId] = useState<string | null>(null);
  const [selectedUsername, setSelectedUsername] = useState<string | null>(null);

  const selectedActivity: Activity | null = selectedActivityId
    ? activities.find((a) => a.id === selectedActivityId) ?? null
    : null;

  return (
    <AppLayout>
      <Routes>
        <Route
          path="/"
          element={
            <HomePage
              onOpenActivity={(a) => setSelectedActivityId(a.id)}
              onOpenUser={(u) => setSelectedUsername(u)}
            />
          }
        />
        <Route
          path="/discover"
          element={
            <DiscoverPage
              onOpenActivity={(a) => setSelectedActivityId(a.id)}
              onOpenUser={(u) => setSelectedUsername(u)}
            />
          }
        />
        <Route
          path="/im-free"
          element={<ImFreePage onOpenActivity={(a) => setSelectedActivityId(a.id)} />}
        />
        <Route
          path="/create"
          element={
            <ProtectedRoute>
              <CreateActivityPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/saved"
          element={
            <ProtectedRoute>
              <SavedPage
                onOpenActivity={(a) => setSelectedActivityId(a.id)}
                onOpenUser={(u) => setSelectedUsername(u)}
              />
            </ProtectedRoute>
          }
        />
        <Route
          path="/my-activities"
          element={
            <ProtectedRoute>
              <MyActivitiesPage
                onOpenActivity={(a) => setSelectedActivityId(a.id)}
                onOpenUser={(u) => setSelectedUsername(u)}
              />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <ProfilePage onOpenActivity={(a) => setSelectedActivityId(a.id)} />
            </ProtectedRoute>
          }
        />
        <Route path="/auth" element={<AuthPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      <ActivityDetailModal
        activity={selectedActivity}
        onClose={() => setSelectedActivityId(null)}
        onOpenUser={(u) => setSelectedUsername(u)}
      />

      <ProfilePreviewModal
        username={selectedUsername}
        activities={activities}
        onClose={() => setSelectedUsername(null)}
        onSelectActivity={(a) => setSelectedActivityId(a.id)}
      />
    </AppLayout>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <OutsyProvider>
        <OutsyRoutes />
      </OutsyProvider>
    </BrowserRouter>
  );
}
