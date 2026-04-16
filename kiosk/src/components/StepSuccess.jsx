import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useKiosk } from '../context/KioskContext';
import { CheckCircle2, Ticket } from 'lucide-react';

export default function StepSuccess() {
  const { resetKiosk, selectedBus, bookingData, user } = useKiosk();
  const [gateOpen, setGateOpen] = useState(true);
  const [timeLeft, setTimeLeft] = useState(5);

  useEffect(() => {
    // 5 seconds gate open
    const interval = setInterval(() => {
      setTimeLeft(t => t - 1);
    }, 1000);

    const closeTimer = setTimeout(() => {
      setGateOpen(false);
      clearInterval(interval);
      // Removed automatic reset to allow user to click the button
    }, 5000);

    return () => {
      clearTimeout(closeTimer);
      clearInterval(interval);
    };
  }, [resetKiosk]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="step-wrapper"
    >
      <motion.div 
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: "spring", stiffness: 200, damping: 20 }}
        style={{ marginBottom: '32px' }}
      >
        <CheckCircle2 size={120} color="var(--success)" />
      </motion.div>

      <h1 className="step-title" style={{ color: 'var(--success)' }}>Payment Successful!</h1>
      <p className="step-subtitle" style={{ marginBottom: '32px' }}>₹{bookingData?.fare} deducted • Current Balance: ₹{user?.walletBalance}</p>

      {/* Ticket Stub Graphic */}
      <div className="glass-panel" style={{ display: 'flex', alignItems: 'center', gap: '24px', padding: '24px 48px', marginBottom: '64px' }}>
        <Ticket size={48} color="var(--primary)" />
        <div style={{ textAlign: 'left' }}>
          <div style={{ fontSize: '1.2rem', color: 'var(--text-secondary)' }}>Bus Boarding</div>
          <div style={{ fontSize: '2rem', fontWeight: 700, fontFamily: 'var(--font-display)' }}>{selectedBus?.busNumber}</div>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {gateOpen ? (
          <motion.div 
            key="open"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9 }}
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}
          >
            <h2 style={{ fontSize: '3rem', marginBottom: '16px' }}>Gate is Open</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '1.5rem', marginBottom: '24px' }}>Please proceed through the turnstile</p>
            
            {/* Countdown Progress Bar */}
            <div style={{ width: '300px', height: '8px', background: 'rgba(255,255,255,0.1)', borderRadius: '4px', overflow: 'hidden' }}>
              <motion.div 
                initial={{ width: '100%' }}
                animate={{ width: '0%' }}
                transition={{ duration: 5, ease: "linear" }}
                style={{ height: '100%', background: 'var(--success)' }}
              />
            </div>
            <div style={{ marginTop: '12px', color: 'var(--text-secondary)' }}>Closing in {timeLeft}s</div>
          </motion.div>
        ) : (
          <motion.div
            key="closed"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}
          >
            <h2 style={{ fontSize: '3rem', marginBottom: '16px', color: 'var(--success)' }}>Have a safe journey!</h2>
            <p style={{ fontSize: '1.5rem', color: 'var(--text-secondary)', marginBottom: '32px' }}>Don't forget your belongings</p>
            
            <button className="btn-primary" onClick={resetKiosk}>
              Back to Home Page
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
