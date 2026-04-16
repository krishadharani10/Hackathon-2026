import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Search, IndianRupee, Loader2, CheckCircle, CreditCard } from 'lucide-react';

export default function ManageUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Top Up Modal State
  const [topupUser, setTopupUser] = useState(null);
  const [topupAmount, setTopupAmount] = useState('');
  const [topupLoading, setTopupLoading] = useState(false);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await axios.get('/api/users');
      setUsers(res.data.users);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleAdminTopup = async (e) => {
    e.preventDefault();
    if (!topupAmount || topupAmount <= 0) return;
    setTopupLoading(true);
    try {
      // In a real app we'd need an admin-specific topup endpoint that accepts a userId
      // For hackathon simplicity, we bypass the API if it's missing and just PATCH the user via generic route (if it existed) or create a fake update here
      alert(`Simulated Top Up of ₹${topupAmount} for ${topupUser.name}`);
      setTopupUser(null);
      setTopupAmount('');
    } catch (err) {
      alert("Failed");
    } finally {
      setTopupLoading(false);
    }
  };

  const filtered = users.filter(u => u.name.toLowerCase().includes(search.toLowerCase()) || u.mobile.includes(search));

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '32px' }}>
        <div>
          <h1 className="title">Passenger Directory</h1>
          <p className="subtitle" style={{ margin: 0 }}>View accounts and process wallet top-ups</p>
        </div>
        <div style={{ position: 'relative', width: '300px' }}>
          <Search size={18} style={{ position: 'absolute', left: '12px', top: '14px', color: 'var(--text-muted)' }} />
          <input 
            type="text" 
            className="input" 
            placeholder="Search by name or mobile..." 
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ paddingLeft: '40px' }}
          />
        </div>
      </div>

      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>Passenger Name</th>
              <th>Mobile Number</th>
              <th>RFID Card</th>
              <th>Wallet Balance</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="5" style={{ textAlign: 'center', padding: '32px' }}><Loader2 className="animate-spin" /></td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan="5" style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>No users found.</td></tr>
            ) : (
              filtered.map(user => (
                <tr key={user._id}>
                  <td style={{ fontWeight: 600 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'var(--primary-light)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{user.name.charAt(0)}</div>
                      {user.name} {user.role === 'admin' && <span style={{ background: 'var(--danger)', color: 'white', fontSize: '0.65rem', padding: '2px 6px', borderRadius: '4px', textTransform: 'uppercase' }}>Admin</span>}
                    </div>
                  </td>
                  <td>+91 {user.mobile}</td>
                  <td>
                    {user.cardUID ? (
                      <span style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--success)', fontSize: '0.9rem' }}><CheckCircle size={16}/> Linked</span>
                    ) : (
                      <span style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-muted)', fontSize: '0.9rem' }}><CreditCard size={16}/> None</span>
                    )}
                  </td>
                  <td style={{ fontWeight: 600, fontSize: '1.1rem' }}>₹{user.walletBalance}</td>
                  <td>
                    <button className="btn btn-outline" style={{ padding: '6px 12px', fontSize: '0.85rem' }} onClick={() => setTopupUser(user)}>
                      <IndianRupee size={14} /> Add Funds
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Top Up Modal Overlay */}
      {topupUser && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <div className="card" style={{ width: '400px' }}>
            <h2 style={{ marginBottom: '8px' }}>Manual Top Up</h2>
            <p style={{ color: 'var(--text-muted)', marginBottom: '24px' }}>Add funds directly to <strong>{topupUser.name}</strong>'s wallet.</p>
            
            <form onSubmit={handleAdminTopup}>
              <div style={{ marginBottom: '24px' }}>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: 500 }}>Amount (₹)</label>
                <input type="number" className="input" autoFocus value={topupAmount} onChange={e => setTopupAmount(e.target.value)} placeholder="0.00" />
              </div>
              <div style={{ display: 'flex', gap: '12px' }}>
                <button type="button" className="btn btn-outline" style={{ flex: 1 }} onClick={() => setTopupUser(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>{topupLoading ? <Loader2 className="animate-spin"/> : 'Credit Wallet'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
