import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useKiosk } from '../context/KioskContext';
import { QrCode, Loader2, AlertCircle } from 'lucide-react';
import axios from 'axios';

export default function StepQRPayment() {
  const { bookingData, goToStep } = useKiosk();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [timeLeft, setTimeLeft] = useState(300); // 5 minutes

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(t => {
        if (t <= 1) {
          clearInterval(timer);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleVerify = async () => {
    if (timeLeft === 0) return;
    setLoading(true);
    setError('');
    try {
      const res = await axios.post(`${import.meta.env.VITE_API_URL}/api/booking/validate-qr`, {
        qrToken: bookingData.qrToken,
        stationId: import.meta.env.VITE_STATION_ID
      });
      if (res.data.valid) {
        goToStep(6); // Success Gate open
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Verification failed. Have you paid yet?');
    } finally {
      setLoading(false);
    }
  };

  const mins = Math.floor(timeLeft / 60);
  const secs = timeLeft % 60;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="step-wrapper"
    >
      <h1 className="step-title">Scan to Pay</h1>
      <p className="step-subtitle">Pay ₹{bookingData?.booking?.fare || bookingData?.fare} via any UPI App</p>

      {/* QR Code Graphic */}
      <div className="glass-panel" style={{ padding: '32px', background: 'white', borderRadius: '24px', marginBottom: '24px' }}>
        {bookingData?.qrImage ? (
          <img src={bookingData.qrImage} alt="UPI QR Code" style={{ width: '250px', height: '250px' }} />
        ) : (
          <div style={{ width: '250px', height: '250px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f1f5f9', borderRadius: '16px' }}>
            <QrCode size={64} color="#94a3b8" />
          </div>
        )}
      </div>

      <div style={{ fontSize: '1.5rem', fontWeight: 600, marginBottom: '24px', color: timeLeft > 60 ? 'var(--text-primary)' : 'var(--danger)' }}>
        Expires in {mins}:{secs.toString().padStart(2, '0')}
      </div>

      {error && (
        <div style={{ background: 'rgba(239, 68, 68, 0.1)', border: '1px solid var(--danger)', color: '#fca5a5', padding: '16px 24px', borderRadius: '12px', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <AlertCircle /> {error}
        </div>
      )}

      <button className="btn-primary" onClick={handleVerify} disabled={timeLeft === 0 || loading} style={{ opacity: timeLeft === 0 ? 0.5 : 1 }}>
        {loading ? <Loader2 className="animate-spin" /> : 'Payment Done? Verify Now'}
      </button>

      <button className="btn-secondary" onClick={() => goToStep(0)} style={{ marginTop: '24px', border: 'none' }}>
        Cancel Booking
      </button>

    </motion.div>
  );
}
