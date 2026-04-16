import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useKiosk } from '../context/KioskContext';
import { Phone, Delete, Loader2, AlertCircle } from 'lucide-react';
import axios from 'axios';

export default function StepMobileEntry() {
  const { setUser, goToStep, prevStep } = useKiosk();
  const [mobile, setMobile] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleKeypad = (num) => {
    if (mobile.length < 10) setMobile(prev => prev + num);
  };

  const handleDelete = () => setMobile(prev => prev.slice(0, -1));

  const handleContinue = async () => {
    if (mobile.length !== 10) return;
    setLoading(true);
    setError('');
    
    try {
      // 1. Try to login or find user by mobile (Stub OTP logic from Phase 3)
      const res = await axios.post(`${import.meta.env.VITE_API_URL}/api/auth/login`, { mobile });
      // User exists!
      setUser(res.data.user);
      goToStep(3); // Skip to destination selection
    } catch (err) {
      if (err.response?.status === 404) {
        // New user! Needs name entry.
        setUser({ mobile, isGuest: true }); // temporary context
        goToStep(11);
      } else {
        setError('Network Error. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  // Dialpad layout
  const pad = [[1, 2, 3], [4, 5, 6], [7, 8, 9], ['blank', 0, 'del']];

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 1.05 }}
      className="step-wrapper"
    >
      <h1 className="step-title">Enter Mobile Number</h1>
      <p className="step-subtitle">To book a ticket via UPI / QR</p>

      {/* Input Display */}
      <div className="glass-panel" style={{ padding: '24px 48px', width: '100%', maxWidth: '400px', display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '40px' }}>
        <Phone color="var(--primary)" />
        <div style={{ fontSize: '2rem', letterSpacing: '8px', fontWeight: 700 }}>
          {mobile.padEnd(10, '•')}
        </div>
      </div>

      {/* Error Bubble */}
      {error && <div style={{ color: 'var(--danger)', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}><AlertCircle size={20}/> {error}</div>}

      {/* Numeric Keypad */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', width: '100%', maxWidth: '350px' }}>
        {pad.flat().map((key, i) => (
          key === 'blank' ? <div key={i} /> :
          key === 'del' ? (
            <motion.button key={i} whileTap={{ scale: 0.9 }} onClick={handleDelete} className="btn-secondary" style={{ padding: '24px', borderRadius: '50%' }}>
              <Delete size={28} />
            </motion.button>
          ) : (
            <motion.button key={i} whileTap={{ scale: 0.9 }} onClick={() => handleKeypad(key)} className="btn-secondary" style={{ padding: '24px', fontSize: '2rem', borderRadius: '50%' }}>
              {key}
            </motion.button>
          )
        ))}
      </div>

      <div style={{ display: 'flex', gap: '24px', marginTop: '48px' }}>
        <button className="btn-secondary" onClick={() => goToStep(0)}>Back</button>
        <button className="btn-primary" onClick={handleContinue} disabled={mobile.length !== 10 || loading} style={{ opacity: mobile.length === 10 ? 1 : 0.5 }}>
          {loading ? <Loader2 className="animate-spin" /> : 'Continue'}
        </button>
      </div>

    </motion.div>
  );
}
