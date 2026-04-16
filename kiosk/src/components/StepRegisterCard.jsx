import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useKiosk } from '../context/KioskContext';
import { User, Phone, CheckCircle, Loader2 } from 'lucide-react';
import axios from 'axios';

// Configure axios base URL for this component
const API = axios.create({ baseURL: import.meta.env.VITE_API_URL });

export default function StepRegisterCard() {
  const { unregisteredUID, resetKiosk, setUser, goToStep } = useKiosk();
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleRegister = async () => {
    if (!name || mobile.length !== 10) return;
    setLoading(true);
    setError(null);
    
    try {
      // 1. Create the new passenger account
      const regRes = await API.post('/api/auth/register', { name: name.trim(), mobile });
      
      const token = regRes.data.token;
      
      // 2. Link the physical card to this new user (with their token)
      await API.patch('/api/users/link-card', 
        { cardUID: unregisteredUID },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      // 3. Update the Kiosk session with full user (including card)
      const updatedUser = { ...regRes.data.user, cardUID: unregisteredUID, walletBalance: 0 };
      setUser(updatedUser);
      
      // 4. Proceed to User Confirm screen (Step 2)
      goToStep(2);
    } catch (err) {
      if (err.response?.status === 409) {
        setError('This mobile number is already registered. Please use the mobile app to link your card.');
      } else if (err.response?.data?.message) {
        setError(err.response.data.message);
      } else {
        setError('Registration failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="card" style={{ maxWidth: '600px', margin: '0 auto', top: '10%' }}
    >
      <div style={{ textAlign: 'center', marginBottom: '32px' }}>
        <div style={{ width: '80px', height: '80px', background: 'rgba(239, 68, 68, 0.1)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 24px', color: 'var(--danger)' }}>
          <User size={40} />
        </div>
        <h2 style={{ fontSize: '2rem', marginBottom: '8px' }}>Unregistered Card</h2>
        <p style={{ color: 'var(--text-muted)' }}>We don't recognize the card <strong style={{color:'var(--text-main)'}}>{unregisteredUID}</strong>.<br/>Register it to a new account instantly below.</p>
      </div>

      {error && <div style={{ background: 'rgba(239, 68, 68, 0.1)', color: 'var(--danger)', padding: '16px', borderRadius: '12px', marginBottom: '24px', textAlign: 'center' }}>{error}</div>}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', marginBottom: '32px' }}>
        <div className="input-group" style={{ margin: 0 }}>
          <label style={{ display: 'block', marginBottom: '8px', color: 'var(--text-secondary)' }}>Full Name</label>
          <div style={{ display: 'flex', alignItems: 'center', border: '1px solid var(--bg-panel-border)', borderRadius: '12px', background: 'rgba(255,255,255,0.02)', paddingLeft: '20px' }}>
            <User size={24} color="var(--text-muted)" style={{ marginRight: '16px' }} />
            <input 
              type="text" 
              placeholder="e.g. John Doe"
              value={name}
              onChange={e => setName(e.target.value)}
              style={{ border: 'none', background: 'transparent', width: '100%', padding: '20px 0', outline: 'none', color: 'var(--text-primary)', fontSize: '1.25rem', fontFamily: 'var(--font-sans)' }}
            />
          </div>
        </div>

        <div className="input-group" style={{ margin: 0 }}>
          <label style={{ display: 'block', marginBottom: '8px', color: 'var(--text-secondary)' }}>Mobile Number</label>
          <div style={{ display: 'flex', alignItems: 'center', border: '1px solid var(--bg-panel-border)', borderRadius: '12px', background: 'rgba(255,255,255,0.02)', paddingLeft: '20px' }}>
            <Phone size={24} color="var(--text-muted)" style={{ marginRight: '16px' }} />
            <input 
              type="tel" 
              maxLength={10}
              placeholder="10 digit mobile"
              value={mobile}
              onChange={e => setMobile(e.target.value.replace(/\D/g, ''))}
              style={{ border: 'none', background: 'transparent', width: '100%', padding: '20px 0', outline: 'none', color: 'var(--text-primary)', fontSize: '1.25rem', fontFamily: 'var(--font-sans)' }}
            />
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '20px' }}>
        <button className="btn-secondary" style={{ flex: 1, padding: '24px' }} onClick={resetKiosk}>Cancel</button>
        <button 
          className="btn-primary" 
          style={{ flex: 2, padding: '24px', fontSize: '1.4rem' }} 
          disabled={!name || mobile.length !== 10 || loading}
          onClick={handleRegister}
        >
          {loading ? <Loader2 className="animate-spin" /> : <>Register Card <CheckCircle size={24}/></>}
        </button>
      </div>
    </motion.div>
  );
}
