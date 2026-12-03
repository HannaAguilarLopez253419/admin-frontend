import React from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Layout from './components/Layout';
import { AuthProvider, useAuth } from './context/AuthContext';
import { UnsavedProvider } from './context/UnsavedContext';
import DashboardPage from './pages/DashboardPage';
import EditorPage from './pages/EditorPage';
import LoginPage from './pages/LoginPage';
import LandingPage from './pages/LandingPage';
import MediaPage from './pages/MediaPage';
import PostsPage from './pages/PostsPage';
import StatsPage from './pages/StatsPage';
import TemplatesPage from './pages/TemplatesPage';

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="login-wrap">
        <div className="login-card" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
          Cargando sesión...
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <UnsavedProvider>
        <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route path="/" element={<DashboardPage />} />
            <Route path="/entradas" element={<PostsPage />} />
            <Route path="/entradas/:id" element={<EditorPage />} />
            <Route path="/landing" element={<LandingPage />} />
            <Route path="/plantillas" element={<TemplatesPage />} />
            <Route path="/estadisticas" element={<StatsPage />} />
            <Route path="/medios" element={<MediaPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
      </UnsavedProvider>
    </AuthProvider>
  );
}
