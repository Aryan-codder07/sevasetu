// ============================================================
// Protected Route Guard (components/common/ProtectedRoute.jsx)
// Agar user logged in nahi hai -> /login bhejta hai.
// Agar role match nahi karta -> uske sahi dashboard par redirect karta hai.
// ============================================================

import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';

export default function ProtectedRoute({ children, roles }) {
  const { user, token } = useSelector((state) => state.auth);
  const location = useLocation();

  if (!token || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (roles && !roles.includes(user.role)) {
    const dashboardPath =
      user.role === 'admin'
        ? '/admin/dashboard'
        : user.role === 'vendor'
        ? '/vendor/dashboard'
        : '/customer/dashboard';
    return <Navigate to={dashboardPath} replace />;
  }

  return children;
}
