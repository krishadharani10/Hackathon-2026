import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useKiosk } from '../context/KioskContext';
import { Wallet, AlertTriangle, Loader2, QrCode } from 'lucide-react';
import axios from 'axios';

export default function StepConfirm() {
  const { user, setUser, selectedDestination, selectedBus, seats, nextStep, prevStep, setBookingData, goToStep } = useKiosk();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const VITE_STATION_ID = import.meta.env.VITE_STATION_ID;

  // Determine if this is a Wallet/Card flow or a QR/Mobile flow
  // If the user tapped a card, they have walletBalance and cardUID logically, but
  // if they came through mobile entry, they might have isGuest flag or just mobile.
  // We'll treat anyone with user.isGuest or missing walletBalance as QR Flow.
  // Actually, anyone going through the "No Card" funnel should do QR.
  const isQRFlow = user.isGuest || user.cardUID === null || user.cardUID === undefined;

  const handlePayment = async () => {
    setLoading(true);
    setError('');
    
    try {
      if (isQRFlow) {
        // QR Generation Flow
        const res = await axios.post(`${import.meta.env.VITE_API_URL}/api/booking/qr`, {
          name: user.name || 'Guest User',
          mobile: user.mobile,
          busId: selectedBus.busId,
          fromStationId: VITE_STATION_ID,
          toStationId: selectedDestination,
          seats
        });
        setBookingData(res.data);
        goToStep(12); // Go to Step 12: QR display
      } else {
        // Card Deduction Flow
        const res = await axios.post(`${import.meta.env.VITE_API_URL}/api/booking/card`, {
          userId: user._id,
          busId: selectedBus.busId,
          fromStationId: VITE_STATION_ID,
          toStationId: selectedDestination,
          seats
        });
        setUser({ ...user, walletBalance: res.data.newBalance });
        setBookingData(res.data.booking);
        goToStep(6); // Go to Step 6: Success
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Payment failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const newBalance = isQRFlow ? 0 : (user.walletBalance - selectedBus.fare);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 1.05 }}
      className="step-wrapper"
    >
      <h1 className="step-title">Confirm & Pay</h1>

      <div className="glass-panel" style={{ width: '100%', maxWidth: '700px', padding: '40px', marginTop: '32px' }}>
        
        {/* Summary Table */}
        <div style={{ textAlign: 'left', marginBottom: '40px' }}>
          <h3 style={{ borderBottom: '1px solid var(--bg-panel-border)', paddingBottom: '16px', marginBottom: '24px', color: 'var(--text-secondary)' }}>Trip Summary</h3>
          
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px', fontSize: '1.25rem' }}>
            <span>Bus</span>
            <span style={{ fontWeight: 600 }}>{selectedBus.busNumber}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px', fontSize: '1.25rem' }}>
            <span>Passengers</span>
            <span style={{ fontWeight: 600 }}>{seats}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.5rem', fontWeight: 700, marginTop: '24px', paddingTop: '24px', borderTop: '1px dashed var(--bg-panel-border)' }}>
            <span>Total Fare</span>
            <span>₹{selectedBus.fare}</span>
          </div>
        </div>

        {/* Payment Calculation */}
        <div style={{ background: 'rgba(0,0,0,0.3)', borderRadius: '16px', padding: '24px' }}>
          {isQRFlow ? (
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600, fontSize: '1.25rem', color: 'var(--success)' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><QrCode size={20} /> Payment Method</span>
              <span>UPI QR Code</span>
            </div>
          ) : (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px', color: 'var(--text-secondary)' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><Wallet size={20} /> Current Balance</span>
                <span>₹{user.walletBalance}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600, fontSize: '1.25rem', color: newBalance >= 0 ? 'var(--success)' : 'var(--danger)' }}>
                <span>Balance After Payment</span>
                <span>₹{newBalance}</span>
              </div>
            </>
          )}
        </div>

      </div>

      {error && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} style={{ background: 'rgba(239, 68, 68, 0.1)', border: '1px solid var(--danger)', color: '#fca5a5', padding: '16px 24px', borderRadius: '12px', marginTop: '24px', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <AlertTriangle /> {error}
        </motion.div>
      )}

      <div style={{ display: 'flex', gap: '24px', marginTop: '48px' }}>
        <button className="btn-secondary" onClick={prevStep} disabled={loading}>Back</button>
        
        {isQRFlow ? (
          <button className="btn-primary" onClick={handlePayment} disabled={loading}>
            {loading ? <Loader2 className="animate-spin" /> : 'Generate QR Code'}
          </button>
        ) : (
          newBalance >= 0 ? (
            <button className="btn-primary" onClick={handlePayment} disabled={loading} style={{ background: 'var(--success)', boxShadow: '0 10px 25px -5px rgba(16, 185, 129, 0.4)' }}>
              {loading ? <Loader2 className="animate-spin" /> : `Pay ₹${selectedBus.fare} & Open Gate`}
            </button>
          ) : (
            <button className="btn-secondary" disabled style={{ opacity: 0.5 }}>
              Insufficient Balance
            </button>
          )
        )}
      </div>

    </motion.div>
  );
}
