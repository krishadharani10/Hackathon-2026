import React from 'react';
import { motion } from 'framer-motion';
import { useKiosk } from '../context/KioskContext';
import { User, Wallet, CheckCircle2 } from 'lucide-react';

export default function StepUserConfirm() {
  const { user, nextStep, prevStep, setUser } = useKiosk();

  if (!user) return null;

  const handleNotMe = () => {
    setUser(null);
    prevStep(); // back to tap card
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 50 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -50 }}
      className="step-wrapper"
    >
      <CheckCircle2 color="var(--success)" size={64} style={{ marginBottom: '24px' }} />
      <h1 className="step-title">Welcome back, {user.name.split(' ')[0]}!</h1>
      <p className="step-subtitle">Please verify your details</p>

      <div className="glass-panel" style={{ width: '100%', padding: '48px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '64px' }}>
        <div style={{ textAlign: 'left' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', color: 'var(--text-secondary)', marginBottom: '8px' }}>
            <User size={24} /> <span>Passenger</span>
          </div>
          <div style={{ fontSize: '2rem', fontWeight: 600 }}>{user.name}</div>
          <div style={{ fontSize: '1.25rem', color: 'var(--text-secondary)' }}>
            +91 ••••• {user.mobile.slice(-4)}
          </div>
        </div>

        <div style={{ textAlign: 'right', borderLeft: '1px solid var(--bg-panel-border)', paddingLeft: '48px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', color: 'var(--text-secondary)', marginBottom: '8px', justifyContent: 'flex-end' }}>
             <span>Wallet Balance</span> <Wallet size={24} />
          </div>
          <div style={{ fontSize: '3.5rem', fontWeight: 800, color: 'var(--success)' }}>
            ₹{user.walletBalance}
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '24px' }}>
        <button className="btn-secondary" onClick={handleNotMe}>
          Not me
        </button>
        <button className="btn-primary" onClick={nextStep}>
          Continue to Booking
        </button>
      </div>
    </motion.div>
  );
}
