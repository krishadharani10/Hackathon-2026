import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Loader2, Ticket, MapPin } from 'lucide-react';

export default function TripHistory() {
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTrips = async () => {
      try {
        const res = await axios.get('/api/booking/history');
        setTrips(res.data.bookings || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchTrips();
  }, []);

  return (
    <div className="page-container">
      <h1 className="title">Trip History</h1>
      <p className="subtitle">Your recent bus bookings</p>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '64px', color: 'var(--text-muted)' }}><Loader2 className="animate-spin" size={32} style={{ margin: '0 auto' }}/></div>
      ) : trips.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '64px 20px', color: 'var(--text-muted)' }}>
          <Ticket size={48} style={{ margin: '0 auto 16px auto', opacity: 0.2 }} />
          No trips found. Book your first ride at a BRTS Kiosk!
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {trips.map(trip => (
            <div key={trip._id} className="card" style={{ padding: '24px', marginBottom: 0 }}>
              
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)', paddingBottom: '16px', marginBottom: '16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{ background: 'var(--primary)', color: 'white', padding: '8px 12px', borderRadius: '8px', fontWeight: 'bold' }}>
                    {trip.busId?.busNumber || 'BUS'}
                  </div>
                  <div>
                    <div style={{ fontWeight: 600 }}>{trip.seats} {trip.seats > 1 ? 'Seats' : 'Seat'}</div>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>₹{trip.fare} Paid</div>
                  </div>
                </div>
                <div>
                  {trip.status === 'used' && <span className="trip-badge badge-used">Used</span>}
                  {trip.status === 'confirmed' && <span className="trip-badge badge-confirmed">Confirmed</span>}
                  {trip.status === 'expired' && <span className="trip-badge badge-expired">Expired</span>}
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                  <MapPin size={16} color="var(--primary)" />
                  <div style={{ width: '2px', height: '24px', background: 'var(--border)' }} />
                  <MapPin size={16} color="var(--success)" />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', flex: 1 }}>
                  <div>
                    <div style={{ fontWeight: 500, fontSize: '0.95rem' }}>{trip.fromStationId?.name || 'Unknown Station'}</div>
                  </div>
                  <div>
                    <div style={{ fontWeight: 500, fontSize: '0.95rem' }}>{trip.toStationId?.name || 'Unknown Station'}</div>
                  </div>
                </div>
                <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', textAlign: 'right' }}>
                  <div>{new Date(trip.bookedAt).toLocaleDateString()}</div>
                  <div>{new Date(trip.bookedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                </div>
              </div>

            </div>
          ))}
        </div>
      )}
    </div>
  );
}
