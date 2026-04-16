import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useWeather } from '../hooks/useWeather';
import { CloudLightning, AlertTriangle, Info, Bell, Loader2 } from 'lucide-react';
import { io } from 'socket.io-client';

export default function AlertFeed() {
  const weather = useWeather();
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Fetch initial basic alerts
    const fetchAlerts = async () => {
      try {
        const res = await axios.get('/api/alerts');
        setAlerts(res.data.alerts || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchAlerts();

    // Listen for real-time new alerts
    const socket = io(import.meta.env.VITE_API_URL, { transports: ['polling', 'websocket'] });
    socket.on('alert:new', (newAlert) => {
      setAlerts(prev => [newAlert, ...prev]);
    });

    return () => socket.disconnect();
  }, []);

  const getAlertIcon = (type) => {
    switch (type) {
      case 'delay': return <AlertTriangle size={20} color="var(--warning)" />;
      case 'cancelled': return <AlertTriangle size={20} color="var(--danger)" />;
      default: return <Info size={20} color="var(--primary)" />;
    }
  };

  return (
    <div className="page-container">
      <h1 className="title">System Alerts</h1>
      <p className="subtitle">Live updates and disruptions</p>

      {/* Weather Alert Banner (Derived from useWeather mock) */}
      {weather && weather.isSevere && (
        <div className="card" style={{ background: 'linear-gradient(135deg, #ef4444, #b91c1c)', color: 'white', border: 'none' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
            <CloudLightning size={28} />
            <span style={{ fontWeight: 600, fontSize: '1.2rem' }}>Weather Advisory</span>
          </div>
          <p style={{ opacity: 0.9 }}>{weather.description}. Expect minor delays across Route A and Route B.</p>
        </div>
      )}

      {loading ? (
        <div style={{ textAlign: 'center', padding: '64px' }}><Loader2 className="animate-spin" size={32} color="var(--text-muted)" style={{ margin: '0 auto' }}/></div>
      ) : alerts.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '64px 20px', color: 'var(--text-muted)' }}>
          <Bell size={48} style={{ margin: '0 auto 16px auto', opacity: 0.2 }} />
          No system alerts at this time.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {alerts.map(alert => (
            <div key={alert._id} className="card" style={{ padding: '20px', marginBottom: 0, opacity: alert.status === 'resolved' ? 0.6 : 1 }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '16px' }}>
                <div style={{ background: 'var(--bg-main)', padding: '12px', borderRadius: '50%' }}>
                  {getAlertIcon(alert.type)}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                    <span style={{ fontWeight: 600, textTransform: 'capitalize' }}>{alert.type} Alert</span>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{new Date(alert.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                  {alert.busId && (
                    <div style={{ fontSize: '0.85rem', color: 'var(--primary)', fontWeight: 600, marginBottom: '8px' }}>
                      Bus {alert.busId.busNumber}
                    </div>
                  )}
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>{alert.message}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
