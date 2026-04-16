import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useKiosk } from '../context/KioskContext';
import { User } from 'lucide-react';

export default function StepNameEntry() {
  const { user, setUser, goToStep, prevStep } = useKiosk();
  const [name, setName] = useState('');

  const letters1 = ['Q','W','E','R','T','Y','U','I','O','P'];
  const letters2 = ['A','S','D','F','G','H','J','K','L'];
  const letters3 = ['Z','X','C','V','B','N','M'];

  const handleKey = (char) => {
    if (name.length < 25) setName(prev => prev + char);
  };
  const handleDel = () => setName(prev => prev.slice(0, -1));
  const handleSpace = () => setName(prev => prev + ' ');

  const handleContinue = () => {
    if (name.trim().length >= 3) {
      setUser({ ...user, name: name.trim() });
      goToStep(3); // Proceed to Destination selection
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 50 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -50 }}
      className="step-wrapper"
    >
      <h1 className="step-title">What's your name?</h1>
      <p className="step-subtitle">Since you are a new user</p>

      {/* Input Display */}
      <div className="glass-panel" style={{ padding: '24px 32px', width: '100%', maxWidth: '600px', display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '40px' }}>
        <User color="var(--primary)" />
        <div style={{ fontSize: '2rem', fontWeight: 600, minHeight: '3rem', display: 'flex', alignItems: 'center' }}>
          {name || <span style={{ color: 'var(--text-secondary)' }}>Type your name...</span>}
        </div>
      </div>

      {/* On-screen Keyboard */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', width: '100%', maxWidth: '800px' }}>
        <div style={{ display: 'flex', justifyContent: 'center', gap: '12px' }}>
          {letters1.map(l => (
            <motion.button key={l} whileTap={{ scale: 0.9 }} onClick={() => handleKey(l)} className="btn-secondary" style={{ padding: '20px', width: '70px', fontSize: '1.5rem', borderRadius: '12px' }}>{l}</motion.button>
          ))}
        </div>
        <div style={{ display: 'flex', justifyContent: 'center', gap: '12px' }}>
          {letters2.map(l => (
            <motion.button key={l} whileTap={{ scale: 0.9 }} onClick={() => handleKey(l)} className="btn-secondary" style={{ padding: '20px', width: '70px', fontSize: '1.5rem', borderRadius: '12px' }}>{l}</motion.button>
          ))}
        </div>
        <div style={{ display: 'flex', justifyContent: 'center', gap: '12px' }}>
          {letters3.map(l => (
            <motion.button key={l} whileTap={{ scale: 0.9 }} onClick={() => handleKey(l)} className="btn-secondary" style={{ padding: '20px', width: '70px', fontSize: '1.5rem', borderRadius: '12px' }}>{l}</motion.button>
          ))}
          <motion.button whileTap={{ scale: 0.9 }} onClick={handleDel} className="btn-secondary" style={{ padding: '20px', width: '120px', fontSize: '1.2rem', borderRadius: '12px' }}>DEL</motion.button>
        </div>
        <div style={{ display: 'flex', justifyContent: 'center', gap: '12px' }}>
          <motion.button whileTap={{ scale: 0.95 }} onClick={handleSpace} className="btn-secondary" style={{ padding: '20px', width: '500px', fontSize: '1.2rem', borderRadius: '12px' }}>SPACE</motion.button>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '24px', marginTop: '48px' }}>
        <button className="btn-secondary" onClick={() => prevStep()}>Back</button>
        <button className="btn-primary" onClick={handleContinue} disabled={name.trim().length < 3} style={{ opacity: name.trim().length >= 3 ? 1 : 0.5 }}>
          Continue
        </button>
      </div>

    </motion.div>
  );
}
