import { useState } from 'react';
import { Flame, Lock, User, Loader2, ShieldCheck } from 'lucide-react';

export default function Login({ onLogin }) {
    const [isLoading, setIsLoading] = useState(false);
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');

    const handleLogin = (e) => {
        e.preventDefault();
        setIsLoading(true);
        setTimeout(() => {
            setIsLoading(false);
            onLogin();
        }, 1500);
    };

    return (
        <div style={{
            height: '100vh', width: '100vw', display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: 'var(--bg-base)', position: 'relative', overflow: 'hidden'
        }}>
            {/* Ambient background orbs for Login */}
            <div style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none' }}>
                <div style={{
                    position: 'absolute', width: '800px', height: '800px', borderRadius: '50%',
                    top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
                    background: 'radial-gradient(circle, rgba(0,201,177,0.15) 0%, transparent 60%)',
                    animation: 'pulse-orb 8s ease-in-out infinite',
                }} />
                <div style={{
                    position: 'absolute', width: '600px', height: '600px', borderRadius: '50%',
                    bottom: '-20%', right: '-10%',
                    background: 'radial-gradient(circle, rgba(239,68,68,0.1) 0%, transparent 60%)',
                }} />
            </div>

            <div className="glass-2" style={{
                width: '400px', padding: '40px', borderRadius: '24px', zIndex: 1,
                display: 'flex', flexDirection: 'column', alignItems: 'center',
                boxShadow: '0 30px 60px rgba(0,0,0,0.6), 0 0 0 1px rgba(0,201,177,0.2)'
            }}>
                <div style={{ width: '64px', height: '64px', borderRadius: '20px', background: 'linear-gradient(135deg, rgba(0,201,177,0.2), rgba(204,102,255,0.2))', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '24px', border: '1px solid rgba(255,255,255,0.1)', boxShadow: '0 10px 20px rgba(0,201,177,0.2)' }}>
                    <Flame size={32} style={{ color: '#00C9B1' }} />
                </div>
                
                <h1 style={{ fontSize: '24px', fontWeight: 700, color: '#f8fafc', marginBottom: '8px', textAlign: 'center' }}>Heat-Pulse AI</h1>
                <p style={{ fontSize: '13px', color: '#94a3b8', marginBottom: '32px', textAlign: 'center' }}>Municipal Urban Thermal Analysis System</p>

                <form onSubmit={handleLogin} style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    <div style={{ position: 'relative' }}>
                        <User size={16} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
                        <input 
                            type="text" required placeholder="Authorized Identity" 
                            value={username} onChange={e => setUsername(e.target.value)}
                            className="glass-3"
                            style={{ width: '100%', padding: '14px 16px 14px 44px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.1)', color: '#f8fafc', fontSize: '14px', outline: 'none', transition: 'all 200ms' }}
                        />
                    </div>
                    
                    <div style={{ position: 'relative' }}>
                        <Lock size={16} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
                        <input 
                            type="password" required placeholder="Security Clearance Passcode" 
                            value={password} onChange={e => setPassword(e.target.value)}
                            className="glass-3"
                            style={{ width: '100%', padding: '14px 16px 14px 44px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.1)', color: '#f8fafc', fontSize: '14px', outline: 'none', transition: 'all 200ms' }}
                        />
                    </div>

                    <button 
                        type="submit" 
                        disabled={isLoading || !username || !password}
                        style={{ 
                            width: '100%', padding: '14px', borderRadius: '12px', border: 'none',
                            background: isLoading || !username || !password ? 'rgba(0,201,177,0.3)' : 'linear-gradient(90deg, #00C9B1, #0284c7)',
                            color: '#f8fafc', fontWeight: 700, fontSize: '15px', cursor: isLoading || !username || !password ? 'not-allowed' : 'pointer',
                            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                            transition: 'all 300ms', marginTop: '8px', boxShadow: '0 10px 20px rgba(0,201,177,0.2)'
                        }}
                        className="card-hover"
                    >
                        {isLoading ? <Loader2 size={18} className="animate-spin" /> : <ShieldCheck size={18} />}
                        {isLoading ? 'Authenticating...' : 'ACCESS UPLINK'}
                    </button>
                    
                    <div style={{ textAlign: 'center', fontSize: '11px', color: '#475569', marginTop: '16px' }}>
                        Restricted Access. Level 4 Clearance Required.
                    </div>
                </form>
            </div>
        </div>
    );
}
