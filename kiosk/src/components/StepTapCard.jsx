import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { useKiosk } from '../context/KioskContext';
import { CreditCard, AlertCircle } from 'lucide-react';
import axios from 'axios';

export default function StepTapCard() {
  const { setUser, goToStep } = useKiosk();
  const [error, setError] = useState('');
  const inputRef = useRef(null);

  // Hidden input captures physical USB RFID keystrokes (focus on mount)
  useEffect(() => {
    inputRef.current?.focus();
    
    // Attempt re-focus if user clicks somewhere else (since it's a kiosk)
    const handleWindowClick = () => inputRef.current?.focus();
    window.addEventListener('click', handleWindowClick);
    return () => window.removeEventListener('click', handleWindowClick);
  }, []);

  const handleCardRead = async (e) => {
    e.preventDefault();
    const uid = inputRef.current?.value;
    if (!uid) return;

    try {
      const res = await axios.post(`${import.meta.env.VITE_API_URL}/api/auth/verify-card`, {
        cardUID: uid
      });
      // In a real system, the server also emits an event, but since we are
      // capturing the HTTP response directly via USB scanner, we can just proceed.
      setUser(res.data.user);
      goToStep(2);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to read card');
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 1.1 }}
      className="step-wrapper"
    >
      <h1 className="step-title">Tap Your Smart Card</h1>
      <p className="step-subtitle">Hold your BRTS card near the reader below</p>

      {/* Pulsing RFID Animation */}
      <motion.div
        animate={{ boxShadow: ['0px 0px 0px rgba(37, 99, 235, 0)', '0px 0px 80px rgba(37, 99, 235, 0.6)', '0px 0px 0px rgba(37, 99, 235, 0)'] }}
        transition={{ duration: 2, repeat: Infinity }}
        className="rfid-ring glass-panel"
      >
        <CreditCard size={80} color="#60a5fa" />
      </motion.div>

      {/* Hidden form for USB keyboard emulation readers */}
      <form onSubmit={handleCardRead} style={{ opacity: 0, position: 'absolute', zIndex: -1 }}>
        <input ref={inputRef} type="text" autoFocus />
      </form>

      {error ? (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass-panel" style={{ padding: '20px', borderColor: 'var(--danger)', color: '#fee2e2', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <AlertCircle color="var(--danger)" /> {error}
        </motion.div>
      ) : (
        <p style={{ color: 'var(--text-secondary)' }}>Waiting for card...</p>
      )}

      <button className="btn-secondary" onClick={() => goToStep(0)} style={{ marginTop: 'auto', alignSelf: 'center', position: 'absolute', bottom: '48px' }}>
        Back
      </button>
    </motion.div>
  );
}
