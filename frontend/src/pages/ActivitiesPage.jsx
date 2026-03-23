import { useState, useEffect } from 'react';
import { History, Bell, MapPin, Calendar, CheckCircle, Upload, Award, Leaf, Users, User, ArrowRight, ChevronDown } from 'lucide-react';
import AdminActivitiesView from '../components/AdminActivitiesView';

const activityOptions = [
  'Tree Plantation',
  'Green Roofing',
  'Cleaning & Filling Water Tanks',
  'Shade Infrastructure',
  'Vertical Gardening',
  'Water Spraying',
  'Sprinkler Irrigation in Gardens'
];

export default function ActivitiesPage({ userRole, globalSearchQuery = '' }) {
  const [activeTab, setActiveTab] = useState('participant'); 
  
  // Participant State
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [registrations, setRegistrations] = useState(() => {
      const saved = localStorage.getItem('heat-pulse-registrations');
      if (saved) {
          const parsed = JSON.parse(saved);
          return parsed.map((reg, index) => ({
              ...reg,
              fullName: reg.fullName || `John Doe ${index + 1}`,
              email: reg.email || `user${index + 1}@example.com`,
              mobile: reg.mobile || '+91 9876543210'
          }));
      }
      return [];
  });
  
  const [showExplore, setShowExplore] = useState(false);

  // Available Activities
  const [activities, setActivities] = useState(() => {
      const saved = localStorage.getItem('heat-pulse-activities');
      return saved ? JSON.parse(saved) : [
        { id: 1, type: 'Tree Plantation', name: 'Spring Tree Plantation', area: 'Central Park', date: '2026-04-10', organizerName: 'City Greens', description: 'Join us for mass tree planting.' },
        { id: 2, type: 'Green Roofing', name: 'Community Roof Garden', area: 'Downtown Community Center', date: '2026-04-15', organizerName: 'Eco Builders', description: 'Help install a self-sustaining green roof.' },
      ];
  });

  useEffect(() => {
      localStorage.setItem('heat-pulse-registrations', JSON.stringify(registrations));
  }, [registrations]);

  useEffect(() => {
      localStorage.setItem('heat-pulse-activities', JSON.stringify(activities));
  }, [activities]);

  // Registration Form State
  const [regForm, setRegForm] = useState({ fullName: '', address: '', mobile: '', email: '', activity: '', area: '', date: '', activityId: null });
  const [regError, setRegError] = useState('');
  const [isRegistered, setIsRegistered] = useState(false);
  const [registeredActivity, setRegisteredActivity] = useState(null);
  
  // Post Verification State
  const [verifyForm, setVerifyForm] = useState({ experience: '', image: null });
  const [isVerified, setIsVerified] = useState(false);
  const [rewardDetails, setRewardDetails] = useState(null);

  // Organizer State
  const [orgForm, setOrgForm] = useState({ name: '', address: '', phone: '', email: '', type: '', area: '', date: '', reason: '', image: null });
  const [orgError, setOrgError] = useState('');
  const [isOrgSubmitted, setIsOrgSubmitted] = useState(false);

  const handleRegChange = (e) => setRegForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  
  const handleOrgChange = (e) => {
    const { name, value, files } = e.target;
    if (name === 'image') setOrgForm(prev => ({ ...prev, image: files[0] }));
    else setOrgForm(prev => ({ ...prev, [name]: value }));
  };

  const handleVerifyChange = (e) => {
    const { name, value, files } = e.target;
    if (name === 'image') setVerifyForm(prev => ({ ...prev, image: files[0] }));
    else setVerifyForm(prev => ({ ...prev, [name]: value }));
  };

  const selectActivityToParticipate = (act) => {
    setRegForm({
      ...regForm,
      activity: act.type,
      area: act.area,
      date: act.date,
      activityId: act.id
    });
    setShowExplore(false);
    setIsRegistered(false);
    setIsVerified(false);
  };

  const submitRegistration = (e) => {
    e.preventDefault();
    if (!regForm.fullName || !regForm.address || !regForm.mobile || !regForm.email || !regForm.activity || !regForm.area || !regForm.date) {
      setRegError("All fields must be filled.");
      return;
    }
    setRegError('');
    setIsRegistered(true);
    const newId = Date.now();
    setRegisteredActivity({ ...regForm, id: newId });
    setRegistrations(prev => [...prev, {
      id: newId, 
      fullName: regForm.fullName,
      email: regForm.email,
      mobile: regForm.mobile,
      activity: regForm.activity, 
      date: regForm.date, 
      area: regForm.area, 
      tokens: 0, 
      status: 'Pending Verification'
    }]);
  };

  const submitVerification = (e) => {
    e.preventDefault();
    if (!verifyForm.experience || !verifyForm.image) {
      alert("Please fill all verification fields including image upload.");
      return;
    }
    let tokens = registeredActivity.activity === 'Tree Plantation' ? 200 : 100;
    
    setRewardDetails({ tokens, date: getFormattedDate(registeredActivity.date), taskName: registeredActivity.activity });
    
    setRegistrations(prev => prev.map(reg => reg.id === registeredActivity.id ? { ...reg, status: 'Completed', tokens } : reg));
    setIsVerified(true);
  };

  const submitOrganizer = (e) => {
    e.preventDefault();
    if (!orgForm.name || !orgForm.phone || !orgForm.email || !orgForm.type || !orgForm.area || !orgForm.date) {
      setOrgError("Please fill all required fields.");
      return;
    }
    setOrgError('');
    const newActivity = {
      id: Date.now(),
      type: orgForm.type,
      name: `${orgForm.type} Initiative`,
      area: orgForm.area,
      date: orgForm.date,
      organizerName: orgForm.name,
      email: orgForm.email,
      phone: orgForm.phone,
      description: orgForm.reason || 'Community led climate action event.',
    };
    setActivities(prev => [newActivity, ...prev]);
    setIsOrgSubmitted(true);
    setTimeout(() => {
        setIsOrgSubmitted(false);
        setOrgForm({ name: '', address: '', phone: '', email: '', type: '', area: '', date: '', reason: '', image: null });
        setActiveTab('participant');
        setShowExplore(true);
    }, 2000);
  };

  const getFormattedDate = (dateStr) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' });
  };

  const deleteParticipant = (id) => {
    setRegistrations(prev => prev.filter(reg => reg.id !== id));
  };

  const deleteOrganizer = (id) => {
    setActivities(prev => {
      const orgToDelete = prev.find(act => act.id === id);
      if (orgToDelete) {
        setRegistrations(rPrev => rPrev.filter(reg => reg.activity !== orgToDelete.type));
      }
      return prev.filter(act => act.id !== id);
    });
  };

  if (userRole === 'admin') {
      return <AdminActivitiesView 
        activities={activities} 
        registrations={registrations} 
        onDeleteParticipant={deleteParticipant} 
        onDeleteOrganizer={deleteOrganizer} 
        globalSearchQuery={globalSearchQuery}
      />;
  }

  const filteredActivities = activities.filter(act => 
    act.name.toLowerCase().includes(globalSearchQuery.toLowerCase()) ||
    act.type.toLowerCase().includes(globalSearchQuery.toLowerCase()) ||
    act.area.toLowerCase().includes(globalSearchQuery.toLowerCase()) ||
    act.organizerName.toLowerCase().includes(globalSearchQuery.toLowerCase())
  );

  return (
    <div style={{ flex: 1, overflowY: 'auto', padding: '32px', position: 'relative' }}>
      <div style={{ maxWidth: '1000px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '32px' }}>
        
        {/* Top Navigation Subtabs */}
        <div style={{ display: 'flex', justifyContent: 'center' }}>
            <div className="glass-2" style={{ display: 'flex', padding: '6px', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.1)' }}>
                <button 
                  onClick={() => setActiveTab('participant')}
                  style={{ 
                    padding: '12px 32px', borderRadius: '12px', border: 'none', 
                    background: activeTab === 'participant' ? 'rgba(0, 201, 177, 0.2)' : 'transparent',
                    color: activeTab === 'participant' ? '#00C9B1' : '#94a3b8',
                    fontWeight: 600, fontSize: '15px', display: 'flex', alignItems: 'center', gap: '8px',
                    cursor: 'pointer', transition: 'all 0.2s'
                  }}
                >
                    <User size={18} /> Participant
                </button>
                <button 
                  onClick={() => setActiveTab('organizer')}
                  style={{ 
                    padding: '12px 32px', borderRadius: '12px', border: 'none', 
                    background: activeTab === 'organizer' ? 'rgba(204, 102, 255, 0.2)' : 'transparent',
                    color: activeTab === 'organizer' ? '#CC66FF' : '#94a3b8',
                    fontWeight: 600, fontSize: '15px', display: 'flex', alignItems: 'center', gap: '8px',
                    cursor: 'pointer', transition: 'all 0.2s'
                  }}
                >
                    <Users size={18} /> Organizer
                </button>
            </div>
        </div>

        {activeTab === 'participant' ? (
        <>
            {/* Header section */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <h1 style={{ fontSize: '32px', fontWeight: 800, marginBottom: '8px' }} className="gradient-text">
                  A Root to Enlarge Community Engagement
                </h1>
                <p style={{ fontSize: '16px', color: '#94a3b8' }}>
                  Explore activities to gain maximum tokens and enhance the environment.
                </p>
              </div>
              
              <div style={{ display: 'flex', gap: '16px' }}>
                <div style={{ position: 'relative' }}>
                  <button onClick={() => setIsUserMenuOpen(!isUserMenuOpen)} className="glass-3 sidebar-link-hover" style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 16px', borderRadius: '12px', color: '#f8fafc', border: '1px solid rgba(255,255,255,0.1)', cursor: 'pointer' }}>
                    <User size={18} color="#00C9B1"/><span>My Hub</span> <ChevronDown size={14} style={{ transform: isUserMenuOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s'}}/>
                  </button>
                  {isUserMenuOpen && (
                    <div className="glass-2" style={{ position: 'absolute', top: '100%', right: 0, marginTop: '8px', width: '320px', padding: '16px', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.1)', zIndex: 50, maxHeight: '600px', overflowY: 'auto' }}>
                      <h3 style={{ fontSize: '15px', color: '#f8fafc', marginBottom: '12px', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <History size={14} color="#00C9B1" /> Previous Activities
                      </h3>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: '250px', overflowY: 'auto' }}>
                        {registrations.length === 0 ? <div style={{color: '#94a3b8', fontSize: '13px'}}>No history found.</div> : 
                        registrations.map(reg => (
                          <div key={reg.id} style={{ background: 'rgba(255,255,255,0.03)', padding: '12px', borderRadius: '8px' }}>
                            <div style={{ color: '#00C9B1', fontWeight: 600, fontSize: '14px' }}>{reg.activity}</div>
                            <div style={{ fontSize: '12px', color: '#94a3b8', margin: '4px 0' }}>{getFormattedDate(reg.date)} | {reg.area}</div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
                              <span style={{ color: '#CC66FF', fontWeight: 600 }}>{reg.tokens} Tokens</span>
                              <span style={{ color: reg.status === 'Completed' ? '#22c55e' : '#eab308' }}>{reg.status}</span>
                            </div>
                          </div>
                        ))}
                      </div>

                      <h3 style={{ fontSize: '15px', color: '#f8fafc', margin: '24px 0 12px 0', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <Bell size={14} color="#eab308" /> Alerts & Notifications
                      </h3>
                      <div style={{ color: '#94a3b8', fontSize: '13px' }}>Currently caught up!</div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Explore Ongoing Activities Button */}
            <div style={{ display: 'flex', justifyContent: 'center' }}>
                <button 
                  onClick={() => setShowExplore(!showExplore)}
                  style={{ 
                    background: 'linear-gradient(135deg, rgba(0,201,177,0.1) 0%, rgba(0,201,177,0.3) 100%)',
                    border: '1px solid rgba(0,201,177,0.5)', padding: '16px 32px', borderRadius: '16px',
                    color: '#f8fafc', fontSize: '18px', fontWeight: 700, cursor: 'pointer',
                    display: 'flex', alignItems: 'center', gap: '12px', transition: 'all 0.2s',
                    boxShadow: showExplore ? '0 0 20px rgba(0,201,177,0.2)' : 'none'
                  }}
                  onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
                  onMouseLeave={e => e.currentTarget.style.transform = ''}
                >
                    <Leaf color="#00C9B1" /> Explore Ongoing Activities <ChevronDown size={20} style={{ transform: showExplore ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s'}}/>
                </button>
            </div>

            {/* Explore Cards Section */}
            {showExplore && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px', animation: 'fadeIn 0.3s ease' }}>
                  {filteredActivities.length === 0 ? (
                    <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '40px', color: '#94a3b8' }}>
                      No activities match your search.
                    </div>
                  ) : (
                    filteredActivities.map(act => (
                      <div key={act.id} className="glass-2 shimmer-card" style={{ padding: '24px', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.05)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                          <div>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
                                  <div style={{ padding: '4px 10px', background: 'rgba(0,201,177,0.1)', color: '#00C9B1', borderRadius: '999px', fontSize: '11px', fontWeight: 700 }}>{act.type}</div>
                                  <div style={{ fontSize: '12px', color: '#94a3b8', display: 'flex', alignItems: 'center', gap: '4px' }}><Calendar size={12}/> {getFormattedDate(act.date)}</div>
                              </div>
                              <h3 style={{ fontSize: '18px', fontWeight: 700, color: '#f8fafc', marginBottom: '8px' }}>{act.name}</h3>
                              <p style={{ fontSize: '13px', color: '#cbd5e1', marginBottom: '16px', lineHeight: 1.5 }}>{act.description}</p>
                              <div style={{ fontSize: '13px', color: '#94a3b8', display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '24px' }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><MapPin size={14} color="#CC66FF"/> {act.area}</div>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><User size={14} color="#0ea5e9"/> By {act.organizerName}</div>
                              </div>
                          </div>
                          <button 
                              onClick={() => selectActivityToParticipate(act)}
                              style={{ width: '100%', padding: '12px', borderRadius: '12px', border: 'none', background: '#00C9B1', color: '#0f172a', fontWeight: 700, fontSize: '15px', cursor: 'pointer', transition: 'background 0.2s' }}
                              onMouseEnter={e => e.currentTarget.style.background = '#22d3ee'}
                              onMouseLeave={e => e.currentTarget.style.background = '#00C9B1'}
                          >
                              Participate Now
                          </button>
                      </div>
                    ))
                  )}
              </div>
            )}

            {/* Registration Section */}
            <div className="glass-1" style={{ padding: '32px', borderRadius: '24px', border: '1px solid rgba(0,201,177,0.2)' }}>
              <h2 style={{ fontSize: '20px', fontWeight: 600, color: '#f8fafc', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Leaf color="#00C9B1" size={24}/>
                Activity Registration Form
              </h2>

              {!isRegistered ? (
                <form onSubmit={submitRegistration} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                  {regError && <div style={{ background: 'rgba(239,68,68,0.1)', borderLeft: '3px solid #ef4444', color: '#ef4444', padding: '12px', borderRadius: '4px', fontSize: '14px' }}>{regError}</div>}
                  
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <label style={{ fontSize: '13px', color: '#94a3b8', fontWeight: 500 }}>Full Name *</label>
                      <input type="text" name="fullName" value={regForm.fullName} onChange={handleRegChange} placeholder="John Doe" 
                        style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', padding: '12px', borderRadius: '8px', color: '#fff', outline: 'none' }} />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <label style={{ fontSize: '13px', color: '#94a3b8', fontWeight: 500 }}>Email Address *</label>
                      <input type="email" name="email" value={regForm.email} onChange={handleRegChange} placeholder="john@example.com" 
                        style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', padding: '12px', borderRadius: '8px', color: '#fff', outline: 'none' }} />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <label style={{ fontSize: '13px', color: '#94a3b8', fontWeight: 500 }}>Mobile Number *</label>
                      <input type="text" name="mobile" value={regForm.mobile} onChange={handleRegChange} placeholder="1234567890" 
                        style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', padding: '12px', borderRadius: '8px', color: '#fff', outline: 'none' }} />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <label style={{ fontSize: '13px', color: '#94a3b8', fontWeight: 500 }}>Residential Address *</label>
                      <textarea name="address" value={regForm.address} onChange={handleRegChange} placeholder="123 Green Ave" rows={1}
                        style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', padding: '12px', borderRadius: '8px', color: '#fff', outline: 'none', resize: 'vertical' }} />
                    </div>
                  </div>

                  <div style={{ height: '1px', background: 'rgba(255,255,255,0.1)', margin: '4px 0' }}></div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <label style={{ fontSize: '13px', color: '#94a3b8', fontWeight: 500 }}>Activity Type *</label>
                      <select name="activity" value={regForm.activity} onChange={handleRegChange} 
                        style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', padding: '12px', borderRadius: '8px', color: '#fff', outline: 'none', cursor: 'pointer' }}>
                        <option value="" disabled style={{ color: '#000' }}>Select an activity</option>
                        {activityOptions.map(opt => <option key={opt} value={opt} style={{ color: '#000' }}>{opt}</option>)}
                      </select>
                    </div>
                    
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <label style={{ fontSize: '13px', color: '#94a3b8', fontWeight: 500 }}>Area of Implementation *</label>
                      <div style={{ position: 'relative' }}>
                        <MapPin size={18} color="#00C9B1" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }}/>
                        <input type="text" name="area" value={regForm.area} onChange={handleRegChange} placeholder="e.g. Community Center" 
                          style={{ width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', padding: '12px 12px 12px 40px', borderRadius: '8px', color: '#fff', outline: 'none', boxSizing: 'border-box' }} />
                      </div>
                    </div>
                    
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <label style={{ fontSize: '13px', color: '#94a3b8', fontWeight: 500 }}>Date *</label>
                      <div style={{ position: 'relative' }}>
                        <Calendar size={18} color="#CC66FF" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}/>
                        <input type="date" name="date" value={regForm.date} onChange={handleRegChange} 
                          style={{ width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', padding: '12px 12px 12px 40px', borderRadius: '8px', color: '#fff', outline: 'none', boxSizing: 'border-box', colorScheme: 'dark' }} />
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '8px' }}>
                    <button type="submit" style={{ 
                      background: 'linear-gradient(135deg, #00C9B1 0%, #009688 100%)', color: 'white', 
                      border: 'none', padding: '14px 36px', borderRadius: '12px', fontSize: '16px', fontWeight: 600, 
                      cursor: 'pointer', boxShadow: '0 4px 15px rgba(0,201,177,0.3)', transition: 'all 0.2s ease'
                    }}>
                      Register for Event
                    </button>
                  </div>
                </form>
              ) : (
                <div style={{ background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.3)', padding: '24px', borderRadius: '16px', display: 'flex', alignItems: 'center', gap: '16px' }}>
                  <CheckCircle size={32} color="#22c55e" />
                  <div>
                    <h3 style={{ fontSize: '18px', color: '#22c55e', marginBottom: '4px', fontWeight: 600 }}>Registration Successful!</h3>
                    <p style={{ color: '#f8fafc', fontSize: '14px' }}>You are registered for <span style={{ color: '#00C9B1', fontWeight: 600 }}>{registeredActivity.activity}</span> at {registeredActivity.area} on {getFormattedDate(registeredActivity.date)}.</p>
                  </div>
                </div>
              )}
            </div>

            {/* Post Activity Verification Section */}
            <div style={{ opacity: isRegistered ? 1 : 0.5, pointerEvents: isRegistered ? 'auto' : 'none', transition: 'opacity 0.3s ease' }}>
              <div className="glass-1" style={{ padding: '32px', borderRadius: '24px', border: '1px solid rgba(204,102,255,0.2)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <h2 style={{ fontSize: '20px', fontWeight: 600, color: '#f8fafc', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <CheckCircle color="#CC66FF" size={24}/>
                      Post Activity Verification
                    </h2>
                    <p style={{ fontSize: '14px', color: '#94a3b8', marginBottom: '24px' }}>
                      Gain your tokens after completing the activity and providing proof.
                    </p>
                  </div>
                </div>

                {!isVerified ? (
                  <form onSubmit={submitVerification} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '20px' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        <label style={{ fontSize: '13px', color: '#94a3b8', fontWeight: 500 }}>Registered Task</label>
                        <input type="text" value={registeredActivity ? registeredActivity.activity : ''} readOnly disabled
                          style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', padding: '12px', borderRadius: '8px', color: '#94a3b8', outline: 'none', cursor: 'not-allowed' }} />
                      </div>
                      
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        <label style={{ fontSize: '13px', color: '#94a3b8', fontWeight: 500 }}>Upload Proof (Image) *</label>
                        <label style={{ 
                          background: 'rgba(255,255,255,0.05)', border: '1px dashed rgba(255,255,255,0.2)', padding: '12px', 
                          borderRadius: '8px', color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '12px', transition: 'background 0.2s',
                        }} className="sidebar-link-hover">
                          <Upload size={18} color="#00C9B1"/>
                          <span style={{ fontSize: '14px', color: verifyForm.image ? '#f8fafc' : '#94a3b8' }}>
                            {verifyForm.image ? verifyForm.image.name : 'Click to select JPG or PNG files'}
                          </span>
                          <input type="file" name="image" accept=".jpg,.jpeg,.png" onChange={handleVerifyChange} style={{ display: 'none' }} />
                        </label>
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <label style={{ fontSize: '13px', color: '#94a3b8', fontWeight: 500 }}>Overall Experience *</label>
                      <textarea name="experience" value={verifyForm.experience} onChange={handleVerifyChange} placeholder="Share your experience working on this activity..." rows={3}
                        style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', padding: '12px', borderRadius: '8px', color: '#fff', outline: 'none', resize: 'vertical' }} />
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'flex-start', marginTop: '8px' }}>
                      <button type="submit" disabled={!isRegistered} style={{ 
                        background: 'linear-gradient(135deg, #CC66FF 0%, #9933CC 100%)', color: 'white', 
                        border: 'none', padding: '14px 36px', borderRadius: '12px', fontSize: '16px', fontWeight: 600, 
                        cursor: isRegistered ? 'pointer' : 'not-allowed', boxShadow: '0 4px 15px rgba(204,102,255,0.3)', transition: 'all 0.2s ease',
                      }}>
                        Submit Verification
                      </button>
                    </div>
                  </form>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '24px', padding: '24px 0' }}>
                    <div style={{ 
                      position: 'relative', overflow: 'hidden', padding: '32px', borderRadius: '24px', 
                      background: 'linear-gradient(135deg, rgba(0,201,177,0.1) 0%, rgba(204,102,255,0.1) 100%)', 
                      border: '1px solid rgba(255,255,255,0.15)', minWidth: '350px', textAlign: 'center',
                      boxShadow: '0 20px 40px rgba(0,0,0,0.4)', animation: 'pulse-orb 3s ease-in-out infinite'
                    }}>
                      <div style={{ position: 'absolute', top: '-50%', left: '-50%', width: '200%', height: '200%', background: 'radial-gradient(circle, rgba(255,255,255,0.05) 0%, transparent 60%)', transform: 'rotate(30deg)', pointerEvents: 'none' }}/>
                      <Award size={48} color="#eab308" style={{ margin: '0 auto 16px', filter: 'drop-shadow(0 0 10px rgba(234,179,8,0.5))' }}/>
                      <h3 style={{ fontSize: '14px', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '8px', fontWeight: 600 }}>Reward Earned</h3>
                      
                      <div style={{ fontSize: '48px', fontWeight: 800, color: '#f8fafc', marginBottom: '8px', textShadow: '0 2px 10px rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                        <span style={{ color: '#00C9B1' }}>+</span>{rewardDetails.tokens} <span style={{ fontSize: '20px', color: '#eab308', alignSelf: 'flex-end', paddingBottom: '8px' }}>Tokens</span>
                      </div>

                      <div style={{ height: '1px', background: 'rgba(255,255,255,0.1)', margin: '20px 0' }}></div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', color: '#e2e8f0', fontSize: '14px' }}>
                        <span><span style={{ color: '#94a3b8' }}>Date:</span> {rewardDetails.date}</span>
                        <span><span style={{ color: '#94a3b8' }}>Task:</span> {rewardDetails.taskName}</span>
                      </div>
                    </div>
                    
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(0,201,177,0.1)', padding: '12px 24px', borderRadius: '999px', border: '1px solid rgba(0,201,177,0.2)' }}>
                      <CheckCircle size={18} color="#00C9B1" />
                      <span style={{ color: '#00C9B1', fontSize: '15px', fontWeight: 500 }}>Tokens successfully credited to your wallet!</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
        </>
        ) : (
        <>
            {/* Organizer Tab */}
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', textAlign: 'center' }}>
              <div>
                <h1 style={{ fontSize: '32px', fontWeight: 800, marginBottom: '8px' }} className="gradient-text">
                  A Root to Enhance the Nature
                </h1>
                <p style={{ fontSize: '16px', color: '#94a3b8' }}>
                  Enhance the Greenery by organizing nature activities
                </p>
              </div>
            </div>

            <div className="glass-1" style={{ padding: '32px', borderRadius: '24px', border: '1px solid rgba(204,102,255,0.2)', animation: 'fadeIn 0.3s ease' }}>
                {isOrgSubmitted ? (
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px', padding: '40px 0' }}>
                        <div style={{ width: '64px', height: '64px', borderRadius: '50%', background: 'rgba(34,197,94,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <CheckCircle size={32} color="#22c55e" />
                        </div>
                        <h2 style={{ fontSize: '24px', color: '#f8fafc', fontWeight: 700 }}>Activity Module Created!</h2>
                        <p style={{ color: '#94a3b8' }}>Your activity has been published for participants to join.</p>
                    </div>
                ) : (
                <form onSubmit={submitOrganizer} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                    {orgError && <div style={{ background: 'rgba(239,68,68,0.1)', borderLeft: '3px solid #ef4444', color: '#ef4444', padding: '12px', borderRadius: '4px', fontSize: '14px' }}>{orgError}</div>}
                    
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            <label style={{ fontSize: '13px', color: '#94a3b8', fontWeight: 500 }}>Organizer Name *</label>
                            <input type="text" name="name" value={orgForm.name} onChange={handleOrgChange} placeholder="John Doe / Org Name" 
                                style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', padding: '12px', borderRadius: '8px', color: '#fff', outline: 'none' }} />
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            <label style={{ fontSize: '13px', color: '#94a3b8', fontWeight: 500 }}>Email Address *</label>
                            <input type="email" name="email" value={orgForm.email} onChange={handleOrgChange} placeholder="contact@example.com" 
                                style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', padding: '12px', borderRadius: '8px', color: '#fff', outline: 'none' }} />
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            <label style={{ fontSize: '13px', color: '#94a3b8', fontWeight: 500 }}>Phone Number *</label>
                            <input type="text" name="phone" value={orgForm.phone} onChange={handleOrgChange} placeholder="1234567890" 
                                style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', padding: '12px', borderRadius: '8px', color: '#fff', outline: 'none' }} />
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            <label style={{ fontSize: '13px', color: '#94a3b8', fontWeight: 500 }}>Residential Address</label>
                            <input type="text" name="address" value={orgForm.address} onChange={handleOrgChange} placeholder="Org Address" 
                                style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', padding: '12px', borderRadius: '8px', color: '#fff', outline: 'none' }} />
                        </div>
                    </div>

                    <div style={{ height: '1px', background: 'rgba(255,255,255,0.1)', margin: '4px 0' }}></div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            <label style={{ fontSize: '13px', color: '#94a3b8', fontWeight: 500 }}>Activity Type *</label>
                            <select name="type" value={orgForm.type} onChange={handleOrgChange} 
                                style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', padding: '12px', borderRadius: '8px', color: '#fff', outline: 'none', cursor: 'pointer' }}>
                                <option value="" disabled style={{ color: '#000' }}>Select an activity</option>
                                {activityOptions.map(opt => <option key={opt} value={opt} style={{ color: '#000' }}>{opt}</option>)}
                            </select>
                        </div>
                        
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            <label style={{ fontSize: '13px', color: '#94a3b8', fontWeight: 500 }}>Area of Implementation *</label>
                            <div style={{ position: 'relative' }}>
                                <MapPin size={18} color="#CC66FF" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }}/>
                                <input type="text" name="area" value={orgForm.area} onChange={handleOrgChange} placeholder="Target Location" 
                                style={{ width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', padding: '12px 12px 12px 40px', borderRadius: '8px', color: '#fff', outline: 'none', boxSizing: 'border-box' }} />
                            </div>
                        </div>
                        
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            <label style={{ fontSize: '13px', color: '#94a3b8', fontWeight: 500 }}>Date *</label>
                            <div style={{ position: 'relative' }}>
                                <Calendar size={18} color="#00C9B1" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}/>
                                <input type="date" name="date" value={orgForm.date} onChange={handleOrgChange} 
                                style={{ width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', padding: '12px 12px 12px 40px', borderRadius: '8px', color: '#fff', outline: 'none', boxSizing: 'border-box', colorScheme: 'dark' }} />
                            </div>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            <label style={{ fontSize: '13px', color: '#94a3b8', fontWeight: 500 }}>Upload Organizer / Event Image</label>
                            <label style={{ 
                                background: 'rgba(255,255,255,0.05)', border: '1px dashed rgba(255,255,255,0.2)', padding: '10px 12px', 
                                borderRadius: '8px', color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '12px', transition: 'background 0.2s',
                            }} className="sidebar-link-hover">
                                <Upload size={18} color="#0ea5e9"/>
                                <span style={{ fontSize: '14px', color: orgForm.image ? '#f8fafc' : '#94a3b8', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {orgForm.image ? orgForm.image.name : 'Choose File'}
                                </span>
                                <input type="file" name="image" accept=".jpg,.jpeg,.png" onChange={handleOrgChange} style={{ display: 'none' }} />
                            </label>
                        </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        <label style={{ fontSize: '13px', color: '#94a3b8', fontWeight: 500 }}>Reason for Organizing Event</label>
                        <textarea name="reason" value={orgForm.reason} onChange={handleOrgChange} placeholder="Describe the impact and goals of this event..." rows={3}
                        style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', padding: '12px', borderRadius: '8px', color: '#fff', outline: 'none', resize: 'vertical' }} />
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '16px' }}>
                        <button type="submit" style={{ 
                            background: 'linear-gradient(135deg, #CC66FF 0%, #9933CC 100%)', color: 'white', 
                            border: 'none', padding: '14px 40px', borderRadius: '12px', fontSize: '16px', fontWeight: 600, 
                            cursor: 'pointer', boxShadow: '0 4px 15px rgba(204,102,255,0.3)', transition: 'all 0.2s ease',
                            display: 'flex', alignItems: 'center', gap: '8px'
                        }}>
                            Publish Activity Module <ArrowRight size={18} />
                        </button>
                    </div>
                </form>
                )}
            </div>
        </>
        )}

      </div>
    </div>
  );
}
