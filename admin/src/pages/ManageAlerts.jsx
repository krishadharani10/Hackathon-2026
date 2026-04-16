import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { io } from 'socket.io-client';
import { Send, AlertTriangle, AlertCircle, Info, Loader2 } from 'lucide-react';

export default function ManageAlerts() {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [socket, setSocket] = useState(null);

  // Form state
  const [type, setType] = useState('info');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    axios.get('/api/alerts').then(res => setAlerts(res.data.alerts)).finally(() => setLoading(false));

    // Connect to allow broadcasting
    const newSocket = io(import.meta.env.VITE_API_URL, { transports: ['polling', 'websocket'] });
    setSocket(newSocket);
    
    newSocket.on('alert:new', (newAlert) => {
      setAlerts(prev => [newAlert, ...prev]);
    });

    return () => newSocket.disconnect();
  }, []);

  const handleBroadcast = async (e) => {
    e.preventDefault();
    if (!message) return;
    setSubmitting(true);

    try {
      // Create alert in DB
      const res = await axios.post('/api/alerts', { type, message });
      // The backend should automatically emit the socket event, but if we need a direct pass we can
      setMessage('');
      setType('info');
    } catch (err) {
      alert('Failed to broadcast alert');
    } finally {
      setSubmitting(false);
    }
  };

  const getIcon = (t) => {
    if (t === 'cancelled') return <AlertCircle color="var(--danger)" />;
    if (t === 'delay') return <AlertTriangle color="var(--warning)" />;
    return <Info color="var(--primary)" />;
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '32px' }}>
        <div>
          <h1 className="title">System Alerts</h1>
          <p className="subtitle">Broadcast live notifications to entire network</p>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '32px', alignItems: 'flex-start' }}>
        
        {/* Broadcaster Tool */}
        <div className="card" style={{ flex: 1, position: 'sticky', top: '32px', borderTop: '4px solid var(--danger)' }}>
          <h3 style={{ marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '8px' }}><Send size={20} /> Create Global Broadcast</h3>
          <form onSubmit={handleBroadcast}>
            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: 500 }}>Alert Severity/Type</label>
              <select className="input" value={type} onChange={e => setType(e.target.value)}>
                <option value="info">Informational (Blue)</option>
                <option value="delay">Minor Delay (Yellow)</option>
                <option value="cancelled">Severe/Cancelled (Red)</option>
              </select>
            </div>
            <div style={{ marginBottom: '24px' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: 500 }}>Broadcast Message</label>
              <textarea 
                className="input" 
                rows={4} 
                placeholder="e.g. Due to heavy traffic, expect 10 min delays on Route A..."
                value={message}
                onChange={e => setMessage(e.target.value)}
                style={{ resize: 'vertical' }}
              />
            </div>
            <button className="btn btn-danger" style={{ width: '100%', justifyContent: 'center' }} disabled={!message || submitting}>
              {submitting ? <Loader2 className="animate-spin" /> : 'Emit Live Alert'}
            </button>
          </form>
        </div>

        {/* Audit Log */}
        <div style={{ flex: 1.5 }}>
          <h3 style={{ marginBottom: '16px', fontSize: '1.25rem' }}>Active Broadcasts</h3>
          {loading ? <Loader2 className="animate-spin" /> : alerts.length === 0 ? <p style={{ color: 'var(--text-muted)' }}>No recent alerts.</p> : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {alerts.map(a => (
                <div key={a._id} className="card" style={{ display: 'flex', alignItems: 'flex-start', gap: '16px', padding: '20px' }}>
                  <div style={{ background: 'var(--bg-main)', padding: '12px', borderRadius: '50%' }}>
                    {getIcon(a.type)}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                      <span style={{ fontWeight: 600, textTransform: 'uppercase', fontSize: '0.85rem', color: 'var(--text-muted)' }}>{a.type} Priority</span>
                      <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{new Date(a.createdAt).toLocaleString()}</span>
                    </div>
                    <div style={{ fontSize: '1.05rem', lineHeight: 1.5 }}>{a.message}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
