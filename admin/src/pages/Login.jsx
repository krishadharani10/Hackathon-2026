import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bus, ArrowRight, Loader2, ShieldAlert } from 'lucide-react';
import axios from 'axios';
import { useAdminAuth } from '../context/AdminAuthContext';

export default function Login() {
  const [mobile, setMobile] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { login } = useAdminAuth();
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    if (mobile.length !== 10) return;
    setLoading(true);
    setError('');

    try {
      const res = await axios.post('/api/auth/login', { mobile });
      login(res.data.token, res.data.user);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Note: Only Admins can access this portal.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', height: '100vh', background: 'var(--bg-main)' }}>
      {/* Visual Splash Side */}
      <div style={{ flex: 1, backgroundColor: 'var(--primary)', color: 'white', display: 'flex', flexDirection: 'column', padding: '64px', justifyContent: 'center' }}>
        <ShieldAlert size={64} style={{ marginBottom: '32px', opacity: 0.8 }} />
        <h1 style={{ fontSize: '3rem', marginBottom: '16px' }}>BRTS Network Operations</h1>
        <p style={{ fontSize: '1.2rem', opacity: 0.8, maxWidth: '500px', lineHeight: 1.5 }}>
          Authorized personnel only. Monitor live bus tracking, broadcast system alerts, and manage user accounts securely.
        </p>
      </div>

      {/* Login Side */}
      <div style={{ width: '500px', background: 'var(--surface)', display: 'flex', flexDirection: 'column', padding: '64px', justifyContent: 'center', boxShadow: '-10px 0 30px rgba(0,0,0,0.05)' }}>
        <div style={{ marginBottom: '40px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
            <div style={{ background: 'var(--primary-light)', padding: '12px', borderRadius: '12px', color: 'var(--primary)' }}><Bus size={24}/></div>
            <h2 style={{ fontSize: '1.75rem', margin: 0 }}>Admin Login</h2>
          </div>
          <p style={{ color: 'var(--text-muted)' }}>Enter your administrator mobile number</p>
        </div>

        {error && <div style={{ color: 'var(--danger)', marginBottom: '24px', padding: '16px', background: 'rgba(239,68,68,0.1)', borderRadius: '8px' }}>{error}</div>}
        
        <form onSubmit={handleLogin}>
          <div style={{ marginBottom: '24px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: 500, color: 'var(--text-muted)' }}>Mobile Number</label>
            <input 
              type="tel" 
              className="input"
              maxLength={10}
              placeholder="e.g. 9999999999" 
              value={mobile}
              onChange={e => setMobile(e.target.value.replace(/\D/g, ''))}
            />
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '16px', fontSize: '1.1rem' }} disabled={mobile.length !== 10 || loading}>
            {loading ? <Loader2 className="animate-spin" /> : <>Authenticate <ArrowRight size={20}/></>}
          </button>
        </form>
      </div>
    </div>
  );
}
