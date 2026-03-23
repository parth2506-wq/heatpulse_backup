import { useState } from 'react';
import { Users, Leaf, Calendar, MapPin, Award, CheckCircle, Search, Trash2 } from 'lucide-react';

export default function AdminActivitiesView({ activities, registrations, onDeleteParticipant, onDeleteOrganizer, globalSearchQuery = '' }) {
    const [activeTab, setActiveTab] = useState('participant');
    const searchQuery = globalSearchQuery;

    const getFormattedDate = (dateStr) => {
        if (!dateStr) return '';
        const date = new Date(dateStr);
        return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
    };

    const filteredRegistrations = registrations.filter(r => 
        (r.fullName || '').toLowerCase().includes(searchQuery.toLowerCase()) || 
        (r.activity || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (r.area || '').toLowerCase().includes(searchQuery.toLowerCase())
    );

    const filteredActivities = activities.filter(a => 
        (a.organizerName || '').toLowerCase().includes(searchQuery.toLowerCase()) || 
        (a.type || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (a.area || '').toLowerCase().includes(searchQuery.toLowerCase())
    );

    const tdStyle = {
        padding: '16px',
        borderBottom: '1px solid rgba(255,255,255,0.05)',
        fontSize: '13px',
        color: '#f8fafc',
        whiteSpace: 'nowrap'
    };

    const thStyle = {
        padding: '16px',
        textAlign: 'left',
        fontSize: '12px',
        fontWeight: 600,
        color: '#94a3b8',
        textTransform: 'uppercase',
        letterSpacing: '0.05em',
        borderBottom: '1px solid rgba(255,255,255,0.1)',
        background: 'rgba(255,255,255,0.02)'
    };

    return (
        <div style={{ flex: 1, overflowY: 'auto', padding: '32px', position: 'relative' }}>
            <div style={{ maxWidth: '1200px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '24px' }}>
                
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                        <h1 style={{ fontSize: '28px', fontWeight: 800, marginBottom: '8px', color: '#f8fafc' }}>
                            Admin Management View
                        </h1>
                        <p style={{ fontSize: '15px', color: '#94a3b8' }}>
                            Monitor and manage environmental activities and community participation.
                        </p>
                    </div>
                    
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                        {/* Search is now handled globally via the TopBar */}
                    </div>
                </div>

                <div className="glass-1" style={{ borderRadius: '24px', border: '1px solid rgba(255,255,255,0.05)', overflow: 'hidden' }}>
                    <div style={{ display: 'flex', borderBottom: '1px solid rgba(255,255,255,0.05)', background: 'rgba(0,0,0,0.2)' }}>
                        <button 
                            onClick={() => setActiveTab('participant')}
                            style={{ 
                                flex: 1, padding: '16px', background: 'transparent', border: 'none',
                                borderBottom: activeTab === 'participant' ? '2px solid #CC66FF' : '2px solid transparent',
                                color: activeTab === 'participant' ? '#CC66FF' : '#94a3b8',
                                fontSize: '14px', fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s',
                                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px'
                            }}
                        >
                            <Users size={16} /> Participant Data
                        </button>
                        <button 
                            onClick={() => setActiveTab('organizer')}
                            style={{ 
                                flex: 1, padding: '16px', background: 'transparent', border: 'none',
                                borderBottom: activeTab === 'organizer' ? '2px solid #00C9B1' : '2px solid transparent',
                                color: activeTab === 'organizer' ? '#00C9B1' : '#94a3b8',
                                fontSize: '14px', fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s',
                                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px'
                            }}
                        >
                            <Leaf size={16} /> Organizer Data
                        </button>
                    </div>

                    <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                            <thead>
                                <tr>
                                    {activeTab === 'participant' ? (
                                        <>
                                            <th style={thStyle}>Participant Name</th>
                                            <th style={thStyle}>Contact Info</th>
                                            <th style={thStyle}>Activity</th>
                                            <th style={thStyle}>Area & Date</th>
                                            <th style={thStyle}>Verification</th>
                                            <th style={thStyle}>Tokens</th>
                                            <th style={{...thStyle, textAlign: 'right', width: '60px'}}>Actions</th>
                                        </>
                                    ) : (
                                        <>
                                            <th style={thStyle}>Organizer & Contact</th>
                                            <th style={thStyle}>Activity Type</th>
                                            <th style={thStyle}>Area & Date</th>
                                            <th style={thStyle}>Reason & Info</th>
                                            <th style={{...thStyle, textAlign: 'right', width: '60px'}}>Actions</th>
                                        </>
                                    )}
                                </tr>
                            </thead>
                            <tbody>
                                {activeTab === 'participant' ? (
                                    filteredRegistrations.length === 0 ? (
                                        <tr><td colSpan="7" style={{ padding: '24px', textAlign: 'center', color: '#94a3b8' }}>No participant data found.</td></tr>
                                    ) : (
                                        filteredRegistrations.map((reg) => (
                                            <tr key={reg.id} className="sidebar-link-hover" style={{ transition: 'background 0.2s' }}>
                                                <td style={tdStyle}>
                                                    <div style={{ fontWeight: 500, color: '#f8fafc' }}>{reg.fullName || 'Unknown'}</div>
                                                </td>
                                                <td style={tdStyle}>
                                                    <div style={{ fontSize: '12px', color: '#cbd5e1', marginBottom: '4px' }}>{reg.email || 'N/A'}</div>
                                                    <div style={{ fontSize: '11px', color: '#94a3b8' }}>{reg.mobile || 'N/A'}</div>
                                                </td>
                                                <td style={tdStyle}>
                                                    <div style={{ display: 'inline-flex', padding: '4px 10px', background: 'rgba(204,102,255,0.1)', color: '#CC66FF', borderRadius: '999px', fontSize: '11px', fontWeight: 600 }}>
                                                        {reg.activity}
                                                    </div>
                                                </td>
                                                <td style={tdStyle}>
                                                    <div style={{ color: '#e2e8f0', marginBottom: '4px' }}>{reg.area}</div>
                                                    <div style={{ fontSize: '12px', color: '#94a3b8', display: 'flex', alignItems: 'center', gap: '4px' }}><Calendar size={12}/> {getFormattedDate(reg.date)}</div>
                                                </td>
                                                <td style={tdStyle}>
                                                    {reg.status === 'Completed' ? (
                                                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#22c55e', fontSize: '12px', fontWeight: 500 }}>
                                                            <CheckCircle size={14} /> Verified
                                                            <div style={{ color: '#94a3b8', fontSize: '11px', marginLeft: '4px', maxWidth: '150px', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                                {reg.experience || ''}
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <span style={{ color: '#eab308', fontSize: '12px' }}>Pending</span>
                                                    )}
                                                </td>
                                                <td style={tdStyle}>
                                                    <span style={{ color: '#00C9B1', fontWeight: 700 }}>{reg.tokens || 0}</span>
                                                </td>
                                                <td style={{...tdStyle, textAlign: 'right'}}>
                                                    <button onClick={() => onDeleteParticipant && onDeleteParticipant(reg.id)} style={{ background: 'rgba(239,68,68,0.1)', border: 'none', color: '#ef4444', padding: '6px', borderRadius: '6px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                                                        <Trash2 size={14}/>
                                                    </button>
                                                </td>
                                            </tr>
                                        ))
                                    )
                                ) : (
                                    filteredActivities.length === 0 ? (
                                        <tr><td colSpan="5" style={{ padding: '24px', textAlign: 'center', color: '#94a3b8' }}>No organizer data found.</td></tr>
                                    ) : (
                                        filteredActivities.map((act) => (
                                            <tr key={act.id} className="sidebar-link-hover" style={{ transition: 'background 0.2s' }}>
                                                <td style={tdStyle}>
                                                    <div style={{ fontWeight: 500, color: '#f8fafc', marginBottom: '4px' }}>{act.organizerName}</div>
                                                    {act.email && <div style={{ fontSize: '11px', color: '#94a3b8' }}>{act.email}</div>}
                                                    {act.phone && <div style={{ fontSize: '11px', color: '#94a3b8' }}>{act.phone}</div>}
                                                </td>
                                                <td style={tdStyle}>
                                                    <div style={{ display: 'inline-flex', padding: '4px 10px', background: 'rgba(0,201,177,0.1)', color: '#00C9B1', borderRadius: '999px', fontSize: '11px', fontWeight: 600 }}>
                                                        {act.type}
                                                    </div>
                                                </td>
                                                <td style={tdStyle}>
                                                    <div style={{ color: '#e2e8f0', marginBottom: '4px' }}>{act.area}</div>
                                                    <div style={{ fontSize: '12px', color: '#94a3b8', display: 'flex', alignItems: 'center', gap: '4px' }}><Calendar size={12}/> {getFormattedDate(act.date)}</div>
                                                </td>
                                                <td style={tdStyle} title={act.description}>
                                                    <div style={{ maxWidth: '250px', overflow: 'hidden', textOverflow: 'ellipsis', color: '#cbd5e1', fontSize: '12px' }}>
                                                        {act.description || 'N/A'}
                                                    </div>
                                                </td>
                                                <td style={{...tdStyle, textAlign: 'right'}}>
                                                    <button onClick={() => onDeleteOrganizer && onDeleteOrganizer(act.id)} style={{ background: 'rgba(239,68,68,0.1)', border: 'none', color: '#ef4444', padding: '6px', borderRadius: '6px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                                                        <Trash2 size={14}/>
                                                    </button>
                                                </td>
                                            </tr>
                                        ))
                                    )
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
}
