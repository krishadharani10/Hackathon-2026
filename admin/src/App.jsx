import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AdminAuthProvider, useAdminAuth } from './context/AdminAuthContext';

import SidebarLayout from './layouts/SidebarLayout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import ManageUsers from './pages/ManageUsers';
import ManageAlerts from './pages/ManageAlerts';
import Reports from './pages/Reports';

import './index.css';

const ProtectedAdminRoute = ({ children }) => {
  const { admin } = useAdminAuth();
  if (!admin) return <Navigate to="/login" replace />;
  return children;
};

export default function App() {
  return (
    <AdminAuthProvider>
      <Router>
        <Routes>
          <Route path="/login" element={<Login />} />
          
          <Route element={<ProtectedAdminRoute><SidebarLayout /></ProtectedAdminRoute>}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/users" element={<ManageUsers />} />
            <Route path="/alerts" element={<ManageAlerts />} />
            <Route path="/reports" element={<Reports />} />
          </Route>
          
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </AdminAuthProvider>
  );
}
