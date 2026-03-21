import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import './index.css';
import Sidebar from './components/Sidebar';
import TopBar from './components/TopBar';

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
  ActivitiesPage
} from './pages';

export default function App() {
  const [refreshKey, setRefreshKey] = useState(0);
  
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return localStorage.getItem('heat-pulse-auth') === 'true';
  });
  
  const [userRole, setUserRole] = useState(() => {
    return localStorage.getItem('heat-pulse-role') || null;
  });

  const handleRefresh = () => {
    setRefreshKey(prev => prev + 1);
  };

  const handleLogin = (role) => {
    localStorage.setItem('heat-pulse-auth', 'true');
    localStorage.setItem('heat-pulse-role', role);
    setIsAuthenticated(true);
    setUserRole(role);
  };

  if (!isAuthenticated) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <BrowserRouter>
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
        <Sidebar userRole={userRole} />

        {/* Right column: TopBar + Page Content */}
        <div style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', position: 'relative', zIndex: 1 }}>
          <TopBar onRefresh={handleRefresh} userRole={userRole} />
          
          {/* Router Content Layout */}
          <div key={refreshKey} style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
            <Routes>
              <Route path="/" element={<Overview />} />
              <Route path="/overview" element={<Navigate to="/" replace />} />
              <Route path="/heatmap" element={<HeatMapPage />} />
              <Route path="/predictions" element={<PredictionsPage />} />
              <Route path="/simulator" element={<SimulatorPage />} />
              <Route path="/recommendations" element={<RecommendationsPage />} />
              <Route path="/alerts" element={<AlertsPage />} />
              <Route path="/activities" element={<ActivitiesPage userRole={userRole} />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </div>
        </div>
      </div>
    </BrowserRouter>
  );
}
