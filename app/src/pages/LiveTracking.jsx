import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import axios from 'axios';
import { io } from 'socket.io-client';

// Fix Leaflet's default icon path issue with Vite/Webpack
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Custom Bus Icon
const busIcon = new L.Icon({
  iconUrl: 'https://cdn-icons-png.flaticon.com/512/3448/3448339.png', // Simple bus icon
  iconSize: [32, 32],
  iconAnchor: [16, 16],
  popupAnchor: [0, -16]
});

export default function LiveTracking() {
  const [buses, setBuses] = useState({});
  const [demoBus, setDemoBus] = useState({ lat: 23.0225, lng: 72.5714 });

  useEffect(() => {
    // Real-time animation simulator for Hackathon Demo!
    // Moves the 'dummy' bus continuously along a realistic vector
    let currentLat = 23.0225;
    let currentLng = 72.5714;
    let direction = 1;

    const interval = setInterval(() => {
      // Small directional shifts to mimic driving
      currentLat += direction * 0.00015;
      currentLng += direction * 0.00010;

      // Reverse direction if it drives too far
      if (currentLat > 23.0350 || currentLat < 23.0150) {
        direction *= -1;
      }

      setDemoBus({ lat: currentLat, lng: currentLng });
    }, 1500); // UI updates every 1.5 seconds

    return () => clearInterval(interval);
  }, []);

  // Center on Ahmedabad
  const position = [23.0225, 72.5714];

  return (
    <div style={{ height: 'calc(100vh - 70px)', width: '100%', position: 'relative' }}>
      
      <div style={{ position: 'absolute', top: '16px', left: '16px', right: '16px', zIndex: 1000, background: 'var(--surface)', padding: '16px', borderRadius: '12px', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }}>
        <h2 style={{ fontSize: '1.2rem', marginBottom: '4px', fontFamily: 'var(--font-display)', color: 'var(--primary)' }}>Live Bus Map</h2>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: 0 }}>
          1 bus currently transmitting (Demo Mode)
        </p>
      </div>

      <MapContainer center={position} zoom={14} style={{ height: '100%', width: '100%' }} zoomControl={false}>
        <TileLayer
          attribution='&copy; OpenStreetMap contributors'
          url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png" // Nice clean basemap
        />
        
        {/* The Animated Hackathon Demo Bus */}
        <Marker position={[demoBus.lat, demoBus.lng]} icon={busIcon}>
          <Popup>
            <strong>Bus DEMO-BRT-101</strong><br/>
            Route: Central Corridor<br/>
            Status: <span style={{ color: 'var(--success)', fontWeight: 'bold' }}>In Transit (Live)</span>
          </Popup>
        </Marker>

      </MapContainer>
    </div>
  );
}
