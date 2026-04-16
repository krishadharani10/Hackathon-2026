import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useKiosk } from '../context/KioskContext';
import { MapPin, Users, Minus, Plus } from 'lucide-react';
import axios from 'axios';

export default function StepDestination() {
  const { nextStep, prevStep, selectedDestination, setSelectedDestination, seats, setSeats } = useKiosk();
  const [stations, setStations] = useState([]);
  
  // Hardcode kiosk to Station A (Kalupur) for this hackathon
  const KIOSK_STATION_ID = import.meta.env.VITE_STATION_ID || '';
  const currentStationName = stations.find(s => s._id === KIOSK_STATION_ID)?.name || 'Kalupur Station (Current)';

  useEffect(() => {
    const fetchStations = async () => {
      try {
        const res = await axios.get(`${import.meta.env.VITE_API_URL}/api/stations`);
        setStations(res.data.stations);
      } catch (err) {
        console.error("Failed to fetch stations", err);
      }
    };
    fetchStations();
  }, []);

  const handleNext = () => {
    if (selectedDestination) nextStep();
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 50 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -50 }}
      className="step-wrapper"
    >
      <h1 className="step-title">Where are you going?</h1>
      <p className="step-subtitle">Select your destination and number of passengers</p>

      <div style={{ width: '100%', maxWidth: '600px', display: 'flex', flexDirection: 'column', gap: '32px', marginBottom: '64px' }}>
        
        {/* From / To Selectors */}
        <div className="glass-panel" style={{ padding: '32px', textAlign: 'left' }}>
          
          <div style={{ marginBottom: '24px' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-secondary)', marginBottom: '12px' }}>
              <MapPin size={20} color="var(--primary)" /> From
            </label>
            <div style={{ fontSize: '1.5rem', fontWeight: 600, padding: '16px 24px', background: 'rgba(0,0,0,0.3)', borderRadius: '12px', color: 'var(--text-secondary)' }}>
              {currentStationName}
            </div>
          </div>

          <div>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-secondary)', marginBottom: '12px' }}>
              <MapPin size={20} color="var(--success)" /> To
            </label>
            <select 
              className="kiosk-select" 
              value={selectedDestination || ''} 
              onChange={e => setSelectedDestination(e.target.value)}
              style={{ marginBottom: 0 }}
            >
              <option value="" disabled>Select Destination...</option>
              {stations.filter(s => s._id !== KIOSK_STATION_ID).map(s => (
                <option key={s._id} value={s._id}>{s.name} ({s.code})</option>
              ))}
            </select>
          </div>

        </div>

        {/* Seat Counter */}
        <div className="glass-panel" style={{ padding: '32px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ textAlign: 'left' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-secondary)', fontSize: '1.25rem' }}>
              <Users size={24} /> Passengers
            </label>
          </div>
          <div className="counter-box">
            <button className="counter-btn" disabled={seats <= 1} onClick={() => setSeats(s => s - 1)}>
              <Minus size={32} />
            </button>
            <span className="counter-val" style={{ textAlign: 'center' }}>{seats}</span>
            <button className="counter-btn" disabled={seats >= 6} onClick={() => setSeats(s => s + 1)}>
              <Plus size={32} />
            </button>
          </div>
        </div>

      </div>

      <div style={{ display: 'flex', gap: '24px' }}>
        <button className="btn-secondary" onClick={prevStep}>Back</button>
        <button 
          className="btn-primary" 
          onClick={handleNext}
          disabled={!selectedDestination}
          style={{ opacity: selectedDestination ? 1 : 0.5 }}
        >
          Search Buses
        </button>
      </div>
    </motion.div>
  );
}
