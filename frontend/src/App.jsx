import { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import './index.css';
import Sidebar from './components/Sidebar';
import TopBar from './components/TopBar';
import { ThresholdProvider } from './context/ThresholdContext';

// Import Pages
import {
  Overview,
  HeatMapPage,
  PredictionsPage,
  SimulatorPage,
  RecommendationsPage,
  AlertsPage,
  SettingsPage,
  Login,
  ActivitiesPage,
  FloodPage
} from './pages';

// Protected Route Component
const ProtectedRoute = ({ children, isAuthenticated, requiredRole, userRole }) => {
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  
  if (requiredRole && userRole !== requiredRole) {
    return <Navigate to="/" replace />; // Redirect to dashboard if unauthorized
  }
  
  return children;
};

const MainLayout = ({ isAuthenticated, userRole, setIsAuthenticated, setUserRole }) => {
  const [refreshKey, setRefreshKey] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');

  const handleRefresh = () => {
    setRefreshKey(prev => prev + 1);
  };

  const handleLogout = () => {
     sessionStorage.removeItem('heat-pulse-auth');
     sessionStorage.removeItem('heat-pulse-role');
     setIsAuthenticated(false);
     setUserRole(null);
  };

  return (
      <div style={{
        display: 'grid',
        gridTemplateColumns: '240px 1fr',
        height: '100vh',
        width: '100vw',
        overflow: 'hidden',
        background: 'var(--bg-base)',
        position: 'relative',
      }}>
        {/* Ambient background orbs */}
        <div style={{
          position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none', overflow: 'hidden',
        }}>
          <div style={{
            position: 'absolute', width: '600px', height: '600px',
            borderRadius: '50%', top: '-200px', left: '-100px',
            background: 'radial-gradient(circle, rgba(0,201,177,0.12) 0%, transparent 70%)',
            animation: 'pulse-orb 8s ease-in-out infinite',
          }} />
          <div style={{
            position: 'absolute', width: '500px', height: '500px',
            borderRadius: '50%', bottom: '-150px', right: '-100px',
            background: 'radial-gradient(circle, rgba(204,102,255,0.10) 0%, transparent 70%)',
            animation: 'pulse-orb 10s ease-in-out infinite 3s',
          }} />
          <div style={{
            position: 'absolute', width: '400px', height: '400px',
            borderRadius: '50%', top: '40%', left: '40%',
            background: 'radial-gradient(circle, rgba(239,68,68,0.07) 0%, transparent 70%)',
            animation: 'pulse-orb 12s ease-in-out infinite 5s',
          }} />
        </div>

        {/* Sidebar */}
        <Sidebar userRole={userRole} isAuthenticated={isAuthenticated} onLogout={handleLogout} refreshKey={refreshKey} />

        {/* Right column: TopBar + Page Content */}
        <div style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', position: 'relative', zIndex: 1 }}>
          <TopBar onRefresh={handleRefresh} userRole={userRole} refreshKey={refreshKey} searchQuery={searchQuery} onSearchChange={setSearchQuery} />
          
          {/* Router Content Layout */}
          <div key={refreshKey} style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
            <Routes>
              {/* Common Routes */}
              <Route path="/" element={<Overview globalSearchQuery={searchQuery} />} />
              <Route path="/overview" element={<Navigate to="/" replace />} />
              <Route path="/heatmap" element={<HeatMapPage globalSearchQuery={searchQuery} />} />
              <Route path="/predictions" element={<PredictionsPage />} />
              <Route path="/simulator" element={<SimulatorPage />} />
              <Route path="/recommendations" element={<RecommendationsPage globalSearchQuery={searchQuery} />} />
              <Route path="/alerts" element={<AlertsPage globalSearchQuery={searchQuery} />} />
              <Route path="/flood" element={<FloodPage />} />
              <Route path="/activities" element={<ActivitiesPage userRole={userRole} globalSearchQuery={searchQuery} />} />
              <Route path="/settings" element={<SettingsPage userRole={userRole} />} />
              
              {/* Role-specific Dashboard fallbacks */}
              <Route path="/dashboard" element={<Navigate to="/" replace />} />
              <Route path="/admin" element={
                 <ProtectedRoute isAuthenticated={isAuthenticated} requiredRole="admin" userRole={userRole}>
                    <Navigate to="/" replace />
                 </ProtectedRoute>
              } />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </div>
        </div>
      </div>
  );
};

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return sessionStorage.getItem('heat-pulse-auth') === 'true';
  });
  
  const [userRole, setUserRole] = useState(() => {
    return sessionStorage.getItem('heat-pulse-role') || null;
  });

  const handleLogin = (role) => {
    sessionStorage.setItem('heat-pulse-auth', 'true');
    sessionStorage.setItem('heat-pulse-role', role);
    setIsAuthenticated(true);
    setUserRole(role);
  };

  return (
    <ThresholdProvider>
      <BrowserRouter>
         <Routes>
             <Route path="/login" element={
                 isAuthenticated ? (
                    <Navigate to={userRole === 'admin' ? '/admin' : '/dashboard'} replace />
                 ) : (
                    <Login onLogin={handleLogin} />
                 )
             } />
             
             <Route path="/*" element={
                 <ProtectedRoute isAuthenticated={isAuthenticated} userRole={userRole}>
                    <MainLayout isAuthenticated={isAuthenticated} userRole={userRole} setIsAuthenticated={setIsAuthenticated} setUserRole={setUserRole} />
                 </ProtectedRoute>
             } />
         </Routes>
      </BrowserRouter>
    </ThresholdProvider>
  );
}
