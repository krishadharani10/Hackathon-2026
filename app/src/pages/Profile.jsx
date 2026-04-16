import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { User, LogOut, CreditCard, CheckCircle, Loader2 } from 'lucide-react';
import axios from 'axios';

export default function Profile() {
  const { user, logout, fetchUserProfile } = useAuth();
  const [rfid, setRfid] = useState('');
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState({ text: '', type: '' });

  const handleLinkCard = async () => {
    if (!rfid) return;
    setLoading(true);
    setMsg({ text: '', type: '' });
    
    try {
      await axios.patch('/api/users/link-card', { cardUID: rfid.toUpperCase().trim() });
      await fetchUserProfile(); // Refresh user state
      setMsg({ text: 'Card linked successfully!', type: 'success' });
      setRfid('');
    } catch (err) {
      setMsg({ text: err.response?.data?.message || 'Failed to link card', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-container">
      <h1 className="title">Profile</h1>
      <p className="subtitle">Manage your account settings</p>

      {/* User Info */}
      <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '20px', padding: '32px' }}>
        <div style={{ width: '64px', height: '64px', borderRadius: '50%', background: 'var(--primary)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem', fontWeight: 'bold' }}>
          {user.name.charAt(0)}
        </div>
        <div>
          <div style={{ fontSize: '1.5rem', fontWeight: 600 }}>{user.name}</div>
          <div style={{ color: 'var(--text-muted)' }}>+91 {user.mobile}</div>
        </div>
      </div>

      {/* Physical Card Status */}
      <h3 className="title" style={{ fontSize: '1.25rem', marginTop: '32px', marginBottom: '16px' }}>Physical Tap Card</h3>
      <div className="card">
        {user.cardUID ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{ background: 'rgba(16, 185, 129, 0.1)', padding: '12px', borderRadius: '50%', color: 'var(--success)' }}>
                <CheckCircle size={24} />
              </div>
              <div>
                <div style={{ fontWeight: 600 }}>Card Linked</div>
                <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>UID: •••• {user.cardUID.slice(-4)}</div>
              </div>
            </div>
          </div>
        ) : (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '20px' }}>
              <div style={{ background: 'var(--bg-main)', padding: '12px', borderRadius: '50%', color: 'var(--text-muted)' }}>
                <CreditCard size={24} />
              </div>
              <div>
                <div style={{ fontWeight: 600 }}>No card linked</div>
                <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Link your physical BRTS card</div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '12px' }}>
              <div className="input-group" style={{ margin: 0, flex: 1 }}>
                <input 
                  type="text" 
                  placeholder="Enter Card UID" 
                  value={rfid}
                  onChange={e => setRfid(e.target.value.toUpperCase())}
                  style={{ padding: '12px' }}
                />
              </div>
              <button className="btn btn-primary" style={{ width: 'auto', padding: '0 24px' }} onClick={handleLinkCard} disabled={!rfid || loading}>
                {loading ? <Loader2 className="animate-spin" /> : 'Link'}
              </button>
            </div>
            {msg.text && (
              <div style={{ marginTop: '12px', fontSize: '0.9rem', color: msg.type === 'success' ? 'var(--success)' : 'var(--danger)' }}>
                {msg.text}
              </div>
            )}
          </div>
        )}
      </div>

      <button className="btn btn-outline" style={{ marginTop: '48px', color: 'var(--danger)', borderColor: 'rgba(239, 68, 68, 0.2)' }} onClick={logout}>
        <LogOut size={20} /> Logout
      </button>

    </div>
  );
}
