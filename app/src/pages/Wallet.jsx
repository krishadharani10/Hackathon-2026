import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { ArrowUpRight, ArrowDownRight, Plus, Loader2 } from 'lucide-react';
import axios from 'axios';

export default function Wallet() {
  const { user, updateBalance } = useAuth();
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(false);
  const [transactions, setTransactions] = useState([]);
  const [ledgerLoading, setLedgerLoading] = useState(true);

  const fetchLedger = async () => {
    try {
      const res = await axios.get('/api/wallet/ledger');
      setTransactions(res.data.transactions);
    } catch (err) {
      console.error(err);
    } finally {
      setLedgerLoading(false);
    }
  };

  useEffect(() => {
    fetchLedger();
  }, []);

  const handleTopup = async (topupAmount) => {
    const val = parseInt(topupAmount);
    if (!val || val <= 0) return;
    
    setLoading(true);
    try {
      const res = await axios.post('/api/wallet/topup', { amount: val });
      updateBalance(res.data.newBalance);
      setAmount('');
      fetchLedger(); // Refresh ledger
    } catch (err) {
      alert("Top up failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-container">
      <h1 className="title">Wallet</h1>
      <p className="subtitle">Manage your BRTS balance</p>

      {/* Balance */}
      <div className="card" style={{ textAlign: 'center', padding: '32px' }}>
        <div style={{ color: 'var(--text-muted)', marginBottom: '8px' }}>Current Balance</div>
        <div className="wallet-balance">₹{user.walletBalance}</div>
      </div>

      {/* Top up section */}
      <h3 className="title" style={{ fontSize: '1.25rem', marginBottom: '16px' }}>Quick Top Up</h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px', marginBottom: '16px' }}>
        {[50, 100, 200, 500].map(val => (
          <button key={val} className="btn btn-outline" style={{ padding: '12px 0' }} onClick={() => handleTopup(val)} disabled={loading}>
            ₹{val}
          </button>
        ))}
      </div>
      
      <div style={{ display: 'flex', gap: '12px', marginBottom: '32px' }}>
        <div className="input-group" style={{ margin: 0, flex: 1 }}>
          <input 
            type="number" 
            placeholder="Custom amount" 
            value={amount} 
            onChange={e => setAmount(e.target.value)}
          />
        </div>
        <button className="btn btn-primary" style={{ width: 'auto', padding: '0 24px' }} onClick={() => handleTopup(amount)} disabled={!amount || loading}>
          {loading ? <Loader2 className="animate-spin" /> : <Plus />}
        </button>
      </div>

      {/* Ledger */}
      <h3 className="title" style={{ fontSize: '1.25rem', marginBottom: '16px' }}>Transaction History</h3>
      {ledgerLoading ? (
        <div style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}><Loader2 className="animate-spin" style={{ margin: '0 auto' }}/></div>
      ) : transactions.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>No transactions yet.</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {transactions.map(txn => (
            <div key={txn._id} className="card" style={{ padding: '16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                <div style={{ background: txn.type === 'credit' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)', padding: '12px', borderRadius: '50%', color: txn.type === 'credit' ? 'var(--success)' : 'var(--danger)' }}>
                  {txn.type === 'credit' ? <ArrowDownRight size={20} /> : <ArrowUpRight size={20} />}
                </div>
                <div>
                  <div style={{ fontWeight: 600 }}>{txn.description}</div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                    {new Date(txn.createdAt).toLocaleDateString()} at {new Date(txn.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              </div>
              <div style={{ fontWeight: 700, color: txn.type === 'credit' ? 'var(--success)' : 'var(--text-main)' }}>
                {txn.type === 'credit' ? '+' : '-'}₹{txn.amount}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
