import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';

import BottomNav from './components/BottomNav';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Wallet from './pages/Wallet';
import TripHistory from './pages/TripHistory';
import Profile from './pages/Profile';

// Phase 9
import LiveTracking from './pages/LiveTracking';
import BusSchedule from './pages/BusSchedule';
import AlertFeed from './pages/AlertFeed';

import './index.css';

// Protected Route Wrapper
const ProtectedRoute = ({ children }) => {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return (
    <>
      {children}
      <BottomNav />
    </>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/wallet" element={<ProtectedRoute><Wallet /></ProtectedRoute>} />
          <Route path="/trips" element={<ProtectedRoute><TripHistory /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
          
          <Route path="/tracking" element={<ProtectedRoute><LiveTracking /></ProtectedRoute>} />
          <Route path="/schedule" element={<ProtectedRoute><BusSchedule /></ProtectedRoute>} />
          <Route path="/alerts" element={<ProtectedRoute><AlertFeed /></ProtectedRoute>} />
          
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}
