import React, { useState, useEffect } from 'react';
import { io } from 'socket.io-client';
import { Clock } from 'lucide-react';
import axios from 'axios';

export default function ETACard() {
  const [stations, setStations] = useState([]);
  const [selectedStation, setSelectedStation] = useState('');
  const [incomingBuses, setIncomingBuses] = useState({});

  useEffect(() => {
    // Fetch stations to populate dropdown
    axios.get('/api/stations').then(res => {
      setStations(res.data.stations || []);
      if (res.data.stations?.length > 0) setSelectedStation(res.data.stations[0]._id);
    }).catch(console.error);

    // Listen to live bus ticks
    const socket = io(import.meta.env.VITE_API_URL, { transports: ['polling', 'websocket'] });
    socket.on('bus:location', (data) => {
      // In a real app we'd calculate distance from bus to selectedStation.
      // Here we just use the backend's dummy nextStationETA for demonstration.
      setIncomingBuses(prev => ({
        ...prev,
        [data.busId]: data
      }));
    });

    return () => socket.disconnect();
  }, []);

  // Filter and sort buses by ETA
  const approaching = Object.values(incomingBuses)
    .filter(b => b.nextStationETA)
    .sort((a, b) => new Date(a.nextStationETA) - new Date(b.nextStationETA))
    .slice(0, 3); // Top 3 closest buses

  if (!selectedStation) return null;

  return (
    <div className="card" style={{ padding: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <h3 className="title" style={{ fontSize: '1.2rem', margin: 0 }}>Live Arrivals</h3>
        <select 
          value={selectedStation} 
          onChange={e => setSelectedStation(e.target.value)}
          style={{ padding: '4px 8px', borderRadius: '6px', border: '1px solid var(--border)' }}
        >
          {stations.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}
        </select>
      </div>

      {approaching.length === 0 ? (
        <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Waiting for bus data...</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {approaching.map(bus => {
            const mins = Math.max(1, Math.floor((new Date(bus.nextStationETA) - new Date()) / 60000));
            return (
              <div key={bus.busId} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-main)', padding: '12px', borderRadius: '8px' }}>
                <div>
                  <div style={{ fontWeight: 600 }}>Bus {bus.busNumber}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{bus.routeName}</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--primary)', fontWeight: 600 }}>
                  <Clock size={16} /> {mins} min
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
