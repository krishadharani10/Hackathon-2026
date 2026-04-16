import React from 'react';
import { motion } from 'framer-motion';
import { useKiosk } from '../context/KioskContext';
import { CreditCard, Smartphone } from 'lucide-react';

export default function StepWelcome() {
  const { goToStep } = useKiosk();

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="step-wrapper"
    >
      <h1 className="step-title">Welcome to BRTS</h1>
      <p className="step-subtitle">To begin your journey, please select an option</p>

      <div style={{ display: 'flex', gap: '32px', marginTop: '32px' }}>
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="btn-primary"
          style={{ padding: '40px 60px', flexDirection: 'column', gap: '20px' }}
          onClick={() => goToStep(1)}
        >
          <CreditCard size={64} />
          <span>I have a BRTS Card</span>
        </motion.button>

        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="btn-secondary"
          style={{ padding: '40px 60px', flexDirection: 'column', gap: '20px', background: 'rgba(30, 41, 59, 0.7)' }}
          onClick={() => goToStep(10)} // Map to Mobile flow later
        >
          <Smartphone size={64} />
          <span>Book with Mobile No.</span>
        </motion.button>
      </div>
    </motion.div>
  );
}
