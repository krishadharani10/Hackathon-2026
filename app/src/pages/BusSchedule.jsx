import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Bus, MapPin, Clock, Loader2 } from 'lucide-react';

export default function BusSchedule() {
  const [routes, setRoutes] = useState([]);
  const [selectedRouteId, setSelectedRouteId] = useState('');
  const [routeInfo, setRouteInfo] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRoutes = async () => {
      try {
        const res = await axios.get('/api/routes');
        setRoutes(res.data.routes || []);
        if (res.data.routes?.length > 0) {
          setSelectedRouteId(res.data.routes[0]._id);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchRoutes();
  }, []);

  useEffect(() => {
    const fetchSchedule = async () => {
      if (!selectedRouteId) return;
      setLoading(true);
      try {
        const res = await axios.get(`/api/schedule?routeId=${selectedRouteId}`);
        setRouteInfo(res.data.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchSchedule();
  }, [selectedRouteId]);

  return (
    <div className="page-container">
      <h1 className="title">Schedule</h1>
      <p className="subtitle">View upcoming departures & frequency</p>

      {/* Selector */}
      <div className="card" style={{ padding: '16px' }}>
        <label style={{ display: 'block', fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '8px' }}>Select Route</label>
        <select 
          value={selectedRouteId}
          onChange={e => setSelectedRouteId(e.target.value)}
          style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg-main)', fontSize: '1rem', outline: 'none' }}
        >
          {routes.map(r => (
            <option key={r._id} value={r._id}>{r.name} - {r.totalDistance} km</option>
          ))}
        </select>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '64px' }}><Loader2 className="animate-spin" size={32} color="var(--text-muted)" style={{ margin: '0 auto' }}/></div>
      ) : routeInfo ? (
        <>
          {/* Quick Stats */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '24px' }}>
            <div className="card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: 0 }}>
              <Clock size={20} color="var(--primary)" />
              <div style={{ fontWeight: 600 }}>Frequency</div>
              <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Every 15 mins</div>
            </div>
            <div className="card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: 0 }}>
              <Bus size={20} color="var(--success)" />
              <div style={{ fontWeight: 600 }}>Active Buses</div>
              <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>{routeInfo.activeBuses} running</div>
            </div>
          </div>

          {/* Timeline */}
          <h3 className="title" style={{ fontSize: '1.25rem', marginBottom: '16px' }}>Stops Timeline</h3>
          <div className="card" style={{ padding: '24px 24px 24px 32px' }}>
            {routeInfo.route.stops.map((stop, index) => {
              const isLast = index === routeInfo.route.stops.length - 1;
              return (
                <div key={stop.stationId._id} style={{ display: 'flex', gap: '20px', position: 'relative', paddingBottom: isLast ? '0' : '32px' }}>
                  {/* Timeline vertical line */}
                  {!isLast && <div style={{ position: 'absolute', left: '7px', top: '24px', bottom: 0, width: '2px', background: 'var(--border)' }} />}
                  
                  {/* Timeline Node */}
                  <div style={{ position: 'relative', zIndex: 2 }}>
                    <div style={{ width: '16px', height: '16px', borderRadius: '50%', background: index === 0 || isLast ? 'var(--primary)' : 'var(--surface)', border: `3px solid var(--primary)`, marginTop: '4px' }} />
                  </div>

                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <div style={{ fontWeight: 600, fontSize: '1.05rem' }}>{stop.stationId.name}</div>
                      <div style={{ fontWeight: 600, color: 'var(--text-muted)' }}>
                        +{stop.distanceFromStart} km
                      </div>
                    </div>
                    {/* Simulated ETA or static minute markers */}
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                      {index === 0 ? 'Start Terminal' : isLast ? 'End Terminal' : `~${index * 5} mins from start`}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      ) : (
        <div style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No schedule data</div>
      )}
    </div>
  );
}
