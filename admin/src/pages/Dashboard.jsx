import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { io } from 'socket.io-client';
import { Bus, Users, IndianRupee, MapPin } from 'lucide-react';

export default function Dashboard() {
  const [stats, setStats] = useState({ users: 0, revenue: 24500, activeBuses: 3 });
  const [liveBuses, setLiveBuses] = useState({});

  useEffect(() => {
    // Demo fetch
    axios.get('/api/users').then(res => setStats(s => ({ ...s, users: res.data.users?.length || 0 }))).catch(console.error);

    const socket = io(import.meta.env.VITE_API_URL, { transports: ['polling', 'websocket'] });
    socket.on('bus:location', (data) => {
      setLiveBuses(prev => ({ ...prev, [data.busId]: data }));
    });
    return () => socket.disconnect();
  }, []);

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
        <h1 className="title">Operations Overview</h1>
        <div style={{ color: 'var(--success)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ width: '8px', height: '8px', background: 'var(--success)', borderRadius: '50%', display: 'inline-block' }} /> Live System OK
        </div>
      </div>

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '24px', marginBottom: '40px' }}>
        <div className="card" style={{ borderLeft: '4px solid var(--primary)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div style={{ color: 'var(--text-muted)', marginBottom: '8px', fontWeight: 500 }}>Total Passengers</div>
              <div style={{ fontSize: '2rem', fontWeight: 700 }}>{stats.users}</div>
            </div>
            <Users size={24} color="var(--primary)" opacity={0.5} />
          </div>
        </div>
        <div className="card" style={{ borderLeft: '4px solid var(--success)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div style={{ color: 'var(--text-muted)', marginBottom: '8px', fontWeight: 500 }}>Today's Revenue</div>
              <div style={{ fontSize: '2rem', fontWeight: 700 }}>₹{stats.revenue.toLocaleString()}</div>
            </div>
            <IndianRupee size={24} color="var(--success)" opacity={0.5} />
          </div>
        </div>
        <div className="card" style={{ borderLeft: '4px solid #8b5cf6' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div style={{ color: 'var(--text-muted)', marginBottom: '8px', fontWeight: 500 }}>Buses on Network</div>
              <div style={{ fontSize: '2rem', fontWeight: 700 }}>{stats.activeBuses}</div>
            </div>
            <Bus size={24} color="#8b5cf6" opacity={0.5} />
          </div>
        </div>
      </div>

      {/* Live Map Data Table */}
      <h2 style={{ fontSize: '1.25rem', marginBottom: '16px' }}>Network Bus Feed (Live)</h2>
      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>Bus Number</th>
              <th>Route Assignment</th>
              <th>Available Seats</th>
              <th>Location Ping</th>
            </tr>
          </thead>
          <tbody>
            {Object.values(liveBuses).length === 0 ? (
              <tr><td colSpan="4" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>Waiting for telemetry...</td></tr>
            ) : (
              Object.values(liveBuses).map(bus => (
                <tr key={bus.busId}>
                  <td style={{ fontWeight: 600 }}>{bus.busNumber}</td>
                  <td><span style={{ background: 'var(--bg-main)', padding: '4px 8px', borderRadius: '4px', fontSize: '0.85rem' }}>{bus.routeName}</span></td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <div style={{ flex: 1, background: 'var(--bg-main)', height: '6px', borderRadius: '3px' }}>
                        <div style={{ background: 'var(--primary)', height: '100%', borderRadius: '3px', width: `${((40 - bus.availableSeats) / 40) * 100}%` }} />
                      </div>
                      <span style={{ fontSize: '0.85rem' }}>{bus.availableSeats}</span>
                    </div>
                  </td>
                  <td style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--success)', fontSize: '0.85rem' }}>
                    <MapPin size={14} /> LIVE ({bus.lat.toFixed(4)}, {bus.lng.toFixed(4)})
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
