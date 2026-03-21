import { useState } from 'react';
import { History, Bell, MapPin, Calendar, CheckCircle, Upload, Award, Leaf } from 'lucide-react';

const activityOptions = [
  'Tree Plantation',
  'Green Roofing',
  'Cleaning & Filling Water Tanks',
  'Shade Infrastructure',
  'Vertical Gardening',
  'Water Spraying',
  'Sprinkler Irrigation in Gardens'
];

export default function ActivitiesPage() {
  const [showHistory, setShowHistory] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  
  // Fake Database for Registrations
  const [registrations, setRegistrations] = useState([
    { id: 1, activity: 'Tree Plantation', date: '2026-03-22', area: 'Central Park', tokens: 200, status: 'Completed' }
  ]);
  
  // Registration Form State
  const [regForm, setRegForm] = useState({
    fullName: '',
    address: '',
    mobile: '',
    email: '',
    activity: '',
    area: '',
    date: ''
  });
  
  const [regError, setRegError] = useState('');
  const [isRegistered, setIsRegistered] = useState(false);
  const [registeredActivity, setRegisteredActivity] = useState(null);
  
  // Post Verification State
  const [verifyForm, setVerifyForm] = useState({
    tasksCompleted: '',
    experience: '',
    image: null
  });
  const [isVerified, setIsVerified] = useState(false);
  const [rewardDetails, setRewardDetails] = useState(null);

  const handleRegChange = (e) => {
    setRegForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleVerifyChange = (e) => {
    const { name, value, files } = e.target;
    if (name === 'image') {
      setVerifyForm(prev => ({ ...prev, image: files[0] }));
    } else {
      setVerifyForm(prev => ({ ...prev, [name]: value }));
    }
  };

  const validateRegistration = () => {
    if (!regForm.fullName || !regForm.address || !regForm.mobile || !regForm.email || !regForm.activity || !regForm.area || !regForm.date) {
      return "All fields must be filled.";
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(regForm.email)) return "Invalid email address.";
    
    const phoneRegex = /^\d{10,15}$/;
    if (!phoneRegex.test(regForm.mobile)) return "Invalid mobile number (10-15 digits expected).";
    
    return null;
  };

  const submitRegistration = (e) => {
    e.preventDefault();
    const error = validateRegistration();
    if (error) {
      setRegError(error);
      return;
    }
    setRegError('');
    setIsRegistered(true);
    const newId = Date.now();
    setRegisteredActivity({ ...regForm, id: newId });
    // Mock save to db
    setRegistrations(prev => [...prev, {
      id: newId,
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
    
    // Token Logic
    let tokens = 100;
    if (registeredActivity.activity === 'Tree Plantation') {
      tokens = 200;
    }
    
    setRewardDetails({
      tokens,
      date: getFormattedDate(registeredActivity.date),
      taskName: registeredActivity.activity
    });
    
    // Update the existing registration with completed status
    setRegistrations(prev => prev.map(reg => 
      reg.id === registeredActivity.id 
        ? { ...reg, status: 'Completed', tokens: tokens } 
        : reg
    ));

    setIsVerified(true);
  };

  // Helper to get formatted date string
  const getFormattedDate = (dateStr) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  };

  return (
    <div style={{ flex: 1, overflowY: 'auto', padding: '32px', position: 'relative' }}>
      <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
        
        {/* Header section */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '32px' }}>
          <div>
            <h1 style={{ fontSize: '32px', fontWeight: 800, marginBottom: '8px' }} className="gradient-text">
              A Root to Enlarge Community Engagement
            </h1>
            <p style={{ fontSize: '16px', color: '#94a3b8' }}>
              Fill up the following form to gain the maximum token count.
            </p>
          </div>
          
          <div style={{ display: 'flex', gap: '16px' }}>
            {/* History Button */}
            <div style={{ position: 'relative' }}>
              <button 
                onClick={() => { setShowHistory(!showHistory); setShowNotifications(false); }}
                className="glass-3 sidebar-link-hover"
                style={{ 
                  display: 'flex', alignItems: 'center', gap: '8px', 
                  padding: '10px 16px', borderRadius: '12px', color: '#f8fafc',
                  border: '1px solid rgba(255,255,255,0.1)', cursor: 'pointer'
                }}
              >
                <History size={18} color="#CC66FF"/>
                <span>History</span>
              </button>
              
              {/* History Dropdown */}
              {showHistory && (
                <div className="glass-2" style={{
                  position: 'absolute', top: '100%', right: 0, marginTop: '8px',
                  width: '320px', padding: '16px', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.1)',
                  zIndex: 50, boxShadow: '0 10px 25px rgba(0,0,0,0.5)'
                }}>
                  <h3 style={{ fontSize: '15px', color: '#f8fafc', marginBottom: '12px', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '8px' }}>Previous Activities</h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: '300px', overflowY: 'auto' }}>
                    {registrations.map(reg => (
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
                </div>
              )}
            </div>

            {/* Notifications Button */}
            <div style={{ position: 'relative' }}>
              <button 
                onClick={() => { setShowNotifications(!showNotifications); setShowHistory(false); }}
                className="glass-3 sidebar-link-hover"
                style={{ 
                  display: 'flex', alignItems: 'center', gap: '8px', 
                  padding: '10px 16px', borderRadius: '12px', color: '#f8fafc',
                  border: '1px solid rgba(255,255,255,0.1)', cursor: 'pointer'
                }}
              >
                <Bell size={18} color="#eab308"/>
                <span>Notifications</span>
                <span style={{ background: '#ef4444', color: 'white', fontSize: '10px', padding: '2px 6px', borderRadius: '999px', fontWeight: 600 }}>1</span>
              </button>

              {/* Notifications Dropdown */}
              {showNotifications && (
                <div className="glass-2" style={{
                  position: 'absolute', top: '100%', right: 0, marginTop: '8px',
                  width: '320px', padding: '16px', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.1)',
                  zIndex: 50, boxShadow: '0 10px 25px rgba(0,0,0,0.5)'
                }}>
                  <h3 style={{ fontSize: '15px', color: '#f8fafc', marginBottom: '12px', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '8px' }}>Reminders</h3>
                  <div style={{ background: 'rgba(234,179,8,0.1)', borderLeft: '3px solid #eab308', padding: '12px', borderRadius: '4px' }}>
                    <div style={{ fontSize: '13px', color: '#f8fafc', lineHeight: 1.5 }}>
                      Reminder: Your <strong>Tree Plantation</strong> activity is scheduled for tomorrow.
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Form sections container */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
          
          {/* Registration Section */}
          <div className="glass-1" style={{ padding: '32px', borderRadius: '24px', border: '1px solid rgba(0,201,177,0.2)' }}>
            <h2 style={{ fontSize: '20px', fontWeight: 600, color: '#f8fafc', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Leaf color="#00C9B1" size={24}/>
              Enter Your Activity Information
            </h2>

            {!isRegistered ? (
              <form onSubmit={submitRegistration} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                {regError && (
                  <div style={{ background: 'rgba(239,68,68,0.1)', borderLeft: '3px solid #ef4444', color: '#ef4444', padding: '12px', borderRadius: '4px', fontSize: '14px' }}>
                    {regError}
                  </div>
                )}
                
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <label style={{ fontSize: '13px', color: '#94a3b8', fontWeight: 500 }}>Full Name</label>
                    <input type="text" name="fullName" value={regForm.fullName} onChange={handleRegChange} placeholder="John Doe" 
                      style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', padding: '12px', borderRadius: '8px', color: '#fff', outline: 'none' }} />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <label style={{ fontSize: '13px', color: '#94a3b8', fontWeight: 500 }}>Email Address</label>
                    <input type="email" name="email" value={regForm.email} onChange={handleRegChange} placeholder="john@example.com" 
                      style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', padding: '12px', borderRadius: '8px', color: '#fff', outline: 'none' }} />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <label style={{ fontSize: '13px', color: '#94a3b8', fontWeight: 500 }}>Mobile Number</label>
                    <input type="text" name="mobile" value={regForm.mobile} onChange={handleRegChange} placeholder="1234567890" 
                      style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', padding: '12px', borderRadius: '8px', color: '#fff', outline: 'none' }} />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <label style={{ fontSize: '13px', color: '#94a3b8', fontWeight: 500 }}>Residential Address</label>
                    <textarea name="address" value={regForm.address} onChange={handleRegChange} placeholder="123 Green Ave, Eco City" rows={1}
                      style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', padding: '12px', borderRadius: '8px', color: '#fff', outline: 'none', resize: 'vertical' }} />
                  </div>
                </div>

                <div style={{ height: '1px', background: 'rgba(255,255,255,0.1)', margin: '4px 0' }}></div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <label style={{ fontSize: '13px', color: '#94a3b8', fontWeight: 500 }}>Activity Selection</label>
                    <select name="activity" value={regForm.activity} onChange={handleRegChange} 
                      style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', padding: '12px', borderRadius: '8px', color: '#fff', outline: 'none', cursor: 'pointer' }}>
                      <option value="" disabled style={{ color: '#000' }}>Select an activity</option>
                      {activityOptions.map(opt => <option key={opt} value={opt} style={{ color: '#000' }}>{opt}</option>)}
                    </select>
                  </div>
                  
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <label style={{ fontSize: '13px', color: '#94a3b8', fontWeight: 500 }}>Area of Implementation</label>
                    <div style={{ position: 'relative' }}>
                      <MapPin size={18} color="#00C9B1" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }}/>
                      <input type="text" name="area" value={regForm.area} onChange={handleRegChange} placeholder="e.g. Community Center Roof" 
                        style={{ width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', padding: '12px 12px 12px 40px', borderRadius: '8px', color: '#fff', outline: 'none', boxSizing: 'border-box' }} />
                    </div>
                  </div>
                  
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <label style={{ fontSize: '13px', color: '#94a3b8', fontWeight: 500 }}>Date Selection</label>
                    <div style={{ position: 'relative' }}>
                      <Calendar size={18} color="#CC66FF" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}/>
                      <input type="date" name="date" value={regForm.date} onChange={handleRegChange} 
                        style={{ width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', padding: '12px 12px 12px 40px', borderRadius: '8px', color: '#fff', outline: 'none', boxSizing: 'border-box', colorScheme: 'dark' }} />
                    </div>
                    {regForm.date && (
                      <span style={{ fontSize: '12px', color: '#00C9B1', marginTop: '4px', fontWeight: 500 }}>Selected: {getFormattedDate(regForm.date)}</span>
                    )}
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '8px' }}>
                  <button type="submit" style={{ 
                    background: 'linear-gradient(135deg, #00C9B1 0%, #009688 100%)', color: 'white', 
                    border: 'none', padding: '14px 36px', borderRadius: '12px', fontSize: '16px', fontWeight: 600, 
                    cursor: 'pointer', boxShadow: '0 4px 15px rgba(0,201,177,0.3)', transition: 'all 0.2s ease'
                  }}>
                    Register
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
          <div style={{ 
            opacity: isRegistered ? 1 : 0.5, 
            pointerEvents: isRegistered ? 'auto' : 'none',
            transition: 'opacity 0.3s ease'
          }}>
            <div className="glass-1" style={{ padding: '32px', borderRadius: '24px', border: '1px solid rgba(204,102,255,0.2)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <h2 style={{ fontSize: '20px', fontWeight: 600, color: '#f8fafc', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <CheckCircle color="#CC66FF" size={24}/>
                    Post Activity Verification
                  </h2>
                  <p style={{ fontSize: '14px', color: '#94a3b8', marginBottom: '24px' }}>
                    Gain your tokens after filling this section.
                  </p>
                </div>
                {!isRegistered && (
                  <span style={{ fontSize: '12px', background: 'rgba(255,255,255,0.05)', padding: '4px 12px', borderRadius: '999px', color: '#94a3b8' }}>Requires Registration</span>
                )}
              </div>

              {!isVerified ? (
                <form onSubmit={submitVerification} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '20px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <label style={{ fontSize: '13px', color: '#94a3b8', fontWeight: 500 }}>Selected Task</label>
                      <input type="text" name="selectedTask" value={registeredActivity ? registeredActivity.activity : ''} readOnly disabled
                        style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', padding: '12px', borderRadius: '8px', color: '#94a3b8', outline: 'none', cursor: 'not-allowed' }} />
                    </div>
                    
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <label style={{ fontSize: '13px', color: '#94a3b8', fontWeight: 500 }}>Upload Task Image</label>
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
                    <label style={{ fontSize: '13px', color: '#94a3b8', fontWeight: 500 }}>Overall Experience</label>
                    <textarea name="experience" value={verifyForm.experience} onChange={handleVerifyChange} placeholder="Share your experience working on this activity..." rows={3}
                      style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', padding: '12px', borderRadius: '8px', color: '#fff', outline: 'none', resize: 'vertical' }} />
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-start', marginTop: '8px' }}>
                    <button type="submit" disabled={!isRegistered} style={{ 
                      background: 'linear-gradient(135deg, #CC66FF 0%, #9933CC 100%)', color: 'white', 
                      border: 'none', padding: '14px 36px', borderRadius: '12px', fontSize: '16px', fontWeight: 600, 
                      cursor: isRegistered ? 'pointer' : 'not-allowed', boxShadow: '0 4px 15px rgba(204,102,255,0.3)', transition: 'all 0.2s ease',
                      opacity: isRegistered ? 1 : 0.7
                    }}>
                      Submit Verification
                    </button>
                  </div>
                </form>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '24px', padding: '24px 0' }}>
                  {/* Token Reward Card */}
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

        </div>
      </div>
    </div>
  );
}
