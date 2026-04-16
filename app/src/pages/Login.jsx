import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bus, ArrowRight, Loader2, AlertCircle } from 'lucide-react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const [mobile, setMobile] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    if (mobile.length !== 10) return;
    
    setLoading(true);
    setError('');

    try {
      // Step 1: Attempt Login
      const res = await axios.post('/api/auth/login', { mobile });
      login(res.data.token, res.data.user);
      navigate('/');
    } catch (err) {
      if (err.response?.status === 404) {
        // Step 2: Auto Registration Stub (for Demo ease)
        try {
          const regRes = await axios.post('/api/auth/register', { mobile, name: 'New Passenger' });
          login(regRes.data.token, regRes.data.user);
          navigate('/profile'); // Send them to fix their name later
        } catch (regErr) {
          setError(regErr.response?.data?.message || 'Registration failed');
        }
      } else {
        setError(err.response?.data?.message || 'Login failed. Try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', padding: '24px', justifyContent: 'center' }}>
      
      <div style={{ textAlign: 'center', marginBottom: '48px' }}>
        <div style={{ width: '80px', height: '80px', background: 'var(--primary)', borderRadius: '24px', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 24px auto', boxShadow: '0 10px 25px -5px rgba(37,99,235,0.4)' }}>
          <Bus size={40} color="white" />
        </div>
        <h1 style={{ fontSize: '2rem', marginBottom: '8px' }}>BRTS SmartTravel</h1>
        <p style={{ color: 'var(--text-muted)' }}>Login to book tickets, check wallet balance, and track buses.</p>
      </div>

      <div className="card">
        {error && <div style={{ color: 'var(--danger)', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.9rem' }}><AlertCircle size={16}/>{error}</div>}
        
        <form onSubmit={handleLogin}>
          <div className="input-group">
            <label>Mobile Number</label>
            <div style={{ display: 'flex', alignItems: 'center', border: '1px solid var(--border)', borderRadius: '12px', background: 'var(--bg-main)', paddingLeft: '16px' }}>
              <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>+91</span>
              <input 
                type="tel" 
                maxLength={10}
                placeholder="Enter 10 digits" 
                value={mobile}
                onChange={e => setMobile(e.target.value.replace(/\D/g, ''))}
                style={{ border: 'none', background: 'transparent' }}
              />
            </div>
          </div>

          <button 
            type="submit" 
            className="btn btn-primary" 
            disabled={mobile.length !== 10 || loading}
            style={{ opacity: mobile.length === 10 ? 1 : 0.5, marginTop: '12px' }}
          >
            {loading ? <Loader2 className="animate-spin" /> : <>Login <ArrowRight size={20}/></>}
          </button>
        </form>
      </div>
      
      <div style={{ textAlign: 'center', marginTop: 'auto', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
        By logging in, you agree to our Terms of Service
      </div>
    </div>
  );
}
