import { Flame, LayoutDashboard, Map, BrainCircuit, FlaskConical, Lightbulb, Bell, Settings, MoreHorizontal } from 'lucide-react';
import { useState } from 'react';

const navItems = [
  { label: 'Overview', icon: LayoutDashboard, active: true },
  { label: 'Heat Map', icon: Map },
  { label: 'Predictions', icon: BrainCircuit, badge: 'AI', badgeColor: 'purple' },
  { label: 'Simulator', icon: FlaskConical, badge: 'NEW', badgeColor: 'teal' },
  { label: 'Recommendations', icon: Lightbulb },
  { label: 'Alerts', icon: Bell, badge: '4', badgeColor: 'red' },
  { label: 'Settings', icon: Settings },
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
};

export default function Sidebar() {
  const [active, setActive] = useState('Overview');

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
        {navItems.map(({ label, icon: Icon, badge, badgeColor }) => {
          const isActive = active === label;
          return (
            <button
              key={label}
              onClick={() => setActive(label)}
              style={{
                display: 'flex', alignItems: 'center', gap: '10px',
                padding: '10px 12px', borderRadius: '10px',
                border: 'none', cursor: 'pointer', width: '100%', textAlign: 'left',
                transition: 'all 200ms ease',
                ...(isActive
                  ? { background: 'rgba(0,201,177,0.12)', border: '1px solid rgba(0,201,177,0.2)', color: '#00C9B1' }
                  : { background: 'transparent', color: '#64748b' }
                ),
              }}
              onMouseEnter={e => { if (!isActive) { e.currentTarget.style.background='rgba(255,255,255,0.04)'; e.currentTarget.style.color='#f8fafc'; }}}
              onMouseLeave={e => { if (!isActive) { e.currentTarget.style.background='transparent'; e.currentTarget.style.color='#64748b'; }}}
            >
              <Icon
                size={18}
                style={{
                  flexShrink: 0,
                  filter: isActive ? 'drop-shadow(0 0 6px #00C9B1)' : 'none',
                  color: isActive ? '#00C9B1' : 'inherit',
                }}
              />
              <span style={{ flex: 1, fontSize: '13px', fontWeight: isActive ? 600 : 400 }}>{label}</span>
              {badge && (
                <span style={{
                  fontSize: '10px', fontWeight: 700, padding: '2px 6px',
                  borderRadius: '9999px', letterSpacing: '0.05em',
                  ...badgeStyles[badgeColor],
                }}>
                  {badge}
                </span>
              )}
            </button>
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
            <div style={{ fontSize: '13px', fontWeight: 500, color: '#f8fafc', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>Admin User</div>
            <div style={{ fontSize: '11px', color: '#64748b' }}>Municipal Authority</div>
          </div>
          <button style={{
            width: '28px', height: '28px', borderRadius: '50%', border: 'none', cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748b',
            background: 'rgba(255,255,255,0.06)', flexShrink: 0,
          }}>
            <MoreHorizontal size={14} />
          </button>
        </div>
      </div>
    </aside>
  );
}
