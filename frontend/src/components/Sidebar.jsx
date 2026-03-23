import { Flame, LayoutDashboard, Map, BrainCircuit, FlaskConical, Lightbulb, Bell, Settings, LogOut, LogIn, Users, CloudRain, Waves } from 'lucide-react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { getAlerts } from '../services/api';

const navItems = [
  { label: 'Overview', path: '/', icon: LayoutDashboard },
  { label: 'Heat Map', path: '/heatmap', icon: Map },
  { label: 'Predictions', path: '/predictions', icon: BrainCircuit, badge: 'AI', badgeColor: 'purple' },
  { label: 'Simulator', path: '/simulator', icon: FlaskConical, badge: 'NEW', badgeColor: 'teal' },
  { label: 'Recommendations', path: '/recommendations', icon: Lightbulb },
  { label: 'Flood Risk', path: '/flood', icon: CloudRain, badge: 'BETA', badgeColor: 'purple' },
  { label: 'Alerts', path: '/alerts', icon: Bell },

  { label: 'Activities', path: '/activities', icon: Users, badge: 'NEW', badgeColor: 'teal' },
  { label: 'Settings', path: '/settings', icon: Settings },
];

const zoneIndicators = [
  { name: 'Zone A', temp: '21.3°C', color: '#00C9B1' },
  { name: 'Zone C', temp: '38.4°C', color: '#ef4444' },
  { name: 'Zone F', temp: '36.1°C', color: '#ef4444' },
];

const badgeStyles = {
  purple: { background: 'rgba(204,102,255,0.2)', color: '#CC66FF', border: '1px solid rgba(204,102,255,0.35)' },
  teal:   { background: 'rgba(0,201,177,0.2)',   color: '#00C9B1', border: '1px solid rgba(0,201,177,0.35)' },
  red:    { background: 'rgba(239,68,68,0.25)',  color: '#ef4444', border: '1px solid rgba(239,68,68,0.35)' },
  yellow: { background: 'rgba(234,179,8,0.25)',  color: '#eab308', border: '1px solid rgba(234,179,8,0.35)' },
  orange: { background: 'rgba(249,115,22,0.25)', color: '#f97316', border: '1px solid rgba(249,115,22,0.35)' },
};

export default function Sidebar({ userRole, isAuthenticated = true, onLogout, refreshKey }) {
  const navigate = useNavigate();
  const [alertsSummary, setAlertsSummary] = useState({ count: 0, highestSeverity: 'blue' });

  useEffect(() => {
    getAlerts().then(data => {
      let color = 'teal'; // default or 0 alerts
      if (data.some(a => a.severity === 'CRITICAL')) color = 'yellow';
      else if (data.some(a => a.severity === 'WARNING')) color = 'orange';

      setAlertsSummary({
        count: data.length,
        highestSeverity: color
      });
    }).catch(err => console.error(err));
  }, [refreshKey]);

  const dynamicNavItems = navItems.map(item => {
    if (item.label === 'Alerts' && alertsSummary.count > 0) {
      return { ...item, badge: alertsSummary.count.toString(), badgeColor: alertsSummary.highestSeverity };
    }
    return item;
  });

  return (
    <aside style={{
      width: '240px',
      height: '100vh',
      display: 'flex',
      flexDirection: 'column',
      position: 'sticky',
      top: 0,
      zIndex: 50,
      borderRight: '1px solid rgba(255,255,255,0.05)',
    }} className="glass-1">

      {/* Logo */}
      <div style={{ padding: '20px 20px 16px', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Flame size={24} style={{ color: '#00C9B1', filter: 'drop-shadow(0 0 8px #00C9B1)' }} />
          <span style={{ fontSize: '17px', fontWeight: 700 }} className="gradient-text">Heat-Pulse AI</span>
        </div>
      </div>

      {/* Navigation */}
      <nav style={{ flex: 1, padding: '12px 12px', display: 'flex', flexDirection: 'column', gap: '2px', overflowY: 'auto' }}>
        {/* eslint-disable-next-line no-unused-vars */}
        {dynamicNavItems.map(({ label, path, icon: Icon, badge, badgeColor }) => {
          const displayLabel = (userRole === 'admin' && label === 'Activities') ? 'Admin Management' : label;
          return (
            <NavLink
              key={label}
              to={path}
              style={({ isActive }) => ({
                textDecoration: 'none',
                display: 'flex', alignItems: 'center', gap: '10px',
                padding: '10px 12px', borderRadius: '10px',
                border: isActive ? (userRole === 'admin' ? '1px solid rgba(204,102,255,0.2)' : '1px solid rgba(0,201,177,0.2)') : '1px solid transparent',
                cursor: 'pointer', width: '100%', textAlign: 'left',
                transition: 'all 200ms ease',
                background: isActive ? (userRole === 'admin' ? 'rgba(204,102,255,0.12)' : 'rgba(0,201,177,0.12)') : 'transparent',
                color: isActive ? (userRole === 'admin' ? '#CC66FF' : '#00C9B1') : '#64748b',
              })}
              className={({ isActive }) => (isActive ? "" : "sidebar-link-hover")}
            >
              {({ isActive }) => (
                <>
                  <Icon
                    size={18}
                    style={{
                      flexShrink: 0,
                      filter: isActive ? (userRole === 'admin' ? 'drop-shadow(0 0 6px #CC66FF)' : 'drop-shadow(0 0 6px #00C9B1)') : 'none',
                      color: isActive ? (userRole === 'admin' ? '#CC66FF' : '#00C9B1') : 'inherit',
                    }}
                  />
                  <span style={{ flex: 1, fontSize: '13px', fontWeight: isActive ? 600 : 400 }}>{displayLabel}</span>
                  {badge && badgeStyles[badgeColor] && (
                    <span style={{
                      fontSize: '10px', fontWeight: 700, padding: '2px 6px',
                      borderRadius: '9999px', letterSpacing: '0.05em',
                      ...badgeStyles[badgeColor],
                    }}>
                      {badge}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          );
        })}

        {/* Zones section */}
        <div style={{ marginTop: '16px' }}>
          <div style={{ fontSize: '10px', fontWeight: 700, color: '#64748b', letterSpacing: '0.12em', padding: '0 12px 8px' }}>ZONES</div>
          {zoneIndicators.map(({ name, temp, color }) => (
            <div key={name} style={{
              display: 'flex', alignItems: 'center', gap: '8px',
              padding: '8px 12px', borderRadius: '8px', marginBottom: '2px',
            }} className="glass-3">
              <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: color, flexShrink: 0, boxShadow: `0 0 6px ${color}` }} />
              <span style={{ flex: 1, fontSize: '12px', color: '#94a3b8' }}>{name}</span>
              <span style={{ fontSize: '12px', fontWeight: 600, color: '#f8fafc' }}>{temp}</span>
            </div>
          ))}
        </div>
      </nav>

      {/* User block */}
      <div style={{ padding: '12px' }}>
        <div style={{ padding: '12px', borderRadius: '12px', display: 'flex', alignItems: 'center', gap: '10px' }} className="glass-3">
          {/* Avatar */}
          <div style={{ position: 'relative', flexShrink: 0 }}>
            <div style={{
              width: '36px', height: '36px', borderRadius: '50%',
              background: 'rgba(0,201,177,0.15)', border: '1px solid rgba(0,201,177,0.3)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '12px', fontWeight: 700, color: '#00C9B1',
            }}>AD</div>
            {/* Online dot */}
            <div style={{ position: 'absolute', bottom: '1px', right: '1px', width: '9px', height: '9px', borderRadius: '50%', background: '#22c55e', border: '2px solid #0a0f1e' }}>
              <div style={{ position: 'absolute', inset: '-2px', borderRadius: '50%', background: 'rgba(34,197,94,0.5)' }} className="animate-ping" />
            </div>
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: '13px', fontWeight: 500, color: '#f8fafc', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {userRole === 'admin' ? 'Administrator' : 'Citizen User'}
            </div>
            <div style={{ fontSize: '11px', color: '#64748b' }}>
              {isAuthenticated ? (userRole === 'admin' ? 'Municipal Authority' : 'Verified Participant') : 'Guest Mode'}
            </div>
          </div>
          <button 
            onClick={() => isAuthenticated && onLogout ? onLogout() : navigate('/login')}
            style={{
            width: '28px', height: '28px', borderRadius: '50%', border: 'none', cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center', color: isAuthenticated ? '#ef4444' : '#00C9B1',
            background: isAuthenticated ? 'rgba(239,68,68,0.1)' : 'rgba(0,201,177,0.1)', flexShrink: 0,
            transition: 'background 200ms ease, color 200ms ease'
          }} title={isAuthenticated ? "Logout" : "Login"}>
            {isAuthenticated ? <LogOut size={14} /> : <LogIn size={14} />}
          </button>
        </div>
      </div>
    </aside>
  );
}
