import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Wallet, Plus, Map, Bell, ChevronRight, MapPin, CalendarClock } from 'lucide-react';
import axios from 'axios';
import ETACard from '../components/ETACard';

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [recentTrips, setRecentTrips] = useState([]);

  useEffect(() => {
    const fetchRecentTrips = async () => {
      try {
        const res = await axios.get('/api/booking/history?limit=2');
        setRecentTrips(res.data.bookings || []);
      } catch (err) {
        console.error("Failed to fetch recent trips", err);
      }
    };
    fetchRecentTrips();
  }, []);

  return (
    <div className="page-container">
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div>
          <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Welcome back,</div>
          <h1 className="title" style={{ fontSize: '1.5rem' }}>{user.name}</h1>
        </div>
        <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'var(--primary)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }}>
          {user.name.charAt(0)}
        </div>
      </div>

      {/* Wallet Card */}
      <div className="card" style={{ background: 'linear-gradient(135deg, #1e3a8a, #3b82f6)', color: 'white', border: 'none', position: 'relative', overflow: 'hidden' }}>
        <div style={{ zIndex: 1, position: 'relative' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', opacity: 0.9, marginBottom: '8px' }}>
            <Wallet size={18} /> BRTS Wallet Balance
          </div>
          <div style={{ fontSize: '2.5rem', fontWeight: 800, fontFamily: 'var(--font-display)', marginBottom: '20px' }}>
            ₹{user.walletBalance}
          </div>
          <button 
            className="btn btn-outline" 
            onClick={() => navigate('/wallet')} 
            style={{ color: 'white', borderColor: 'rgba(255,255,255,0.3)', width: 'auto', padding: '10px 24px' }}
          >
            <Plus size={18} /> Top Up
          </button>
        </div>
        <Wallet size={120} color="rgba(255,255,255,0.05)" style={{ position: 'absolute', right: '-20px', bottom: '-20px' }} />
      </div>

      {/* Quick Links */}
      <h3 className="title" style={{ fontSize: '1.25rem', marginTop: '32px' }}>Quick Actions</h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', marginBottom: '24px' }}>
        <button className="card" onClick={() => navigate('/tracking')} style={{ padding: '16px 12px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', border: '1px solid var(--border)', textAlign: 'center', marginBottom: 0 }}>
          <Map color="var(--primary)" size={28} />
          <span style={{ fontWeight: 600, fontSize: '0.85rem' }}>Live Map</span>
        </button>
        <button className="card" onClick={() => navigate('/schedule')} style={{ padding: '16px 12px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', border: '1px solid var(--border)', textAlign: 'center', marginBottom: 0 }}>
          <CalendarClock color="var(--success)" size={28} />
          <span style={{ fontWeight: 600, fontSize: '0.85rem' }}>Schedule</span>
        </button>
        <button className="card" onClick={() => navigate('/alerts')} style={{ padding: '16px 12px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', border: '1px solid var(--border)', textAlign: 'center', marginBottom: 0 }}>
          <Bell color="var(--warning)" size={28} />
          <span style={{ fontWeight: 600, fontSize: '0.85rem' }}>Alerts</span>
        </button>
      </div>

      <ETACard />

      {/* Recent Trips */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', marginTop: '32px' }}>
        <h3 className="title" style={{ fontSize: '1.25rem' }}>Recent Trips</h3>
        <Link to="/trips" style={{ color: 'var(--primary)', textDecoration: 'none', display: 'flex', alignItems: 'center', fontSize: '0.9rem', fontWeight: 500 }}>View all <ChevronRight size={16}/></Link>
      </div>

      {recentTrips.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '32px 20px', color: 'var(--text-muted)' }}>
          No trips yet. Book a ticket at any Kiosk!
        </div>
      ) : (
        recentTrips.map(trip => (
          <div key={trip._id} className="card" style={{ padding: '16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{ background: 'var(--bg-main)', padding: '10px', borderRadius: '12px' }}>
                <MapPin size={20} color="var(--primary)" />
              </div>
              <div>
                <div style={{ fontWeight: 600 }}>Bus {trip.busId?.busNumber || 'Unknown'}</div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                  {new Date(trip.bookedAt).toLocaleDateString()} • ₹{trip.fare}
                </div>
              </div>
            </div>
            {trip.status === 'used' && <span className="trip-badge badge-used">Used</span>}
            {trip.status === 'confirmed' && <span className="trip-badge badge-confirmed">Active</span>}
          </div>
        ))
      )}

    </div>
  );
}
