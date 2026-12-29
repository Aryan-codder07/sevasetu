// ============================================================
// Main App Router & Real-Time Setup (client/src/App.jsx)
// Yahan saare frontend routes (/, /services, /plans, /wallet, /ai-estimator,
// /login, /bookings/:id, dashboards) aur login ke baad Socket.io connect hota hai.
// ============================================================

import React, { useEffect, lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import toast, { Toaster } from 'react-hot-toast';
import Navbar from './components/common/Navbar';
import Footer from './components/common/Footer';
import ProtectedRoute from './components/common/ProtectedRoute';
import LoadingSpinner from './components/common/LoadingSpinner';
import ErrorBoundary from './components/common/ErrorBoundary';
import LocationPickerModal from './components/common/LocationPickerModal';
import { LocationProvider } from './context/LocationContext';
import { fetchMe } from './store/slices/authSlice';
import { fetchNotifications, pushNotification } from './store/slices/notificationSlice';
import { upsertBookingStatus } from './store/slices/bookingSlice';
import { connectSocket, disconnectSocket } from './services/socket';

// Lazy load pages for sub-3s load performance (NFR)
const HomePage = lazy(() => import('./pages/HomePage'));
const ServicesPage = lazy(() => import('./pages/ServicesPage'));
const ServiceDetailPage = lazy(() => import('./pages/ServiceDetailPage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const BookingDetailPage = lazy(() => import('./pages/BookingDetailPage'));
const CustomerDashboard = lazy(() => import('./pages/customer/CustomerDashboard'));
const VendorDashboard = lazy(() => import('./pages/vendor/VendorDashboard'));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const ContactPage = lazy(() => import('./pages/ContactPage'));
const PlansPage = lazy(() => import('./pages/PlansPage'));
const WalletPage = lazy(() => import('./pages/WalletPage'));
const AiEstimatorPage = lazy(() => import('./pages/AiEstimatorPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

export default function App() {
  const dispatch = useDispatch();
  const { token, user } = useSelector((state) => state.auth);

  useEffect(() => {
    if (token) {
      dispatch(fetchMe());
      dispatch(fetchNotifications());

      const socket = connectSocket(token);
      if (socket) {
        const onNotification = (notif) => {
          dispatch(pushNotification(notif));
          toast(notif.title, { icon: '🔔' });
        };
        const onBookingStatus = (payload) => {
          dispatch(upsertBookingStatus(payload));
        };

        socket.on('notification', onNotification);
        socket.on('booking_status_updated', onBookingStatus);

        return () => {
          socket.off('notification', onNotification);
          socket.off('booking_status_updated', onBookingStatus);
        };
      }
    } else {
      disconnectSocket();
    }
    return undefined;
  }, [token, user?._id, dispatch]);

  return (
    <LocationProvider>
      <div className="flex min-h-screen flex-col bg-slate-50">
        <Toaster position="top-right" toastOptions={{ duration: 4000 }} />
        <LocationPickerModal />
        <Navbar />

      <main className="flex-1">
        <ErrorBoundary>
          <Suspense fallback={<LoadingSpinner fullScreen label="Loading page..." />}>
            <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/services" element={<ServicesPage />} />
            <Route path="/services/:id" element={<ServiceDetailPage />} />
            <Route path="/ai-estimator" element={<AiEstimatorPage />} />
            <Route path="/plans" element={<PlansPage />} />
            <Route
              path="/wallet"
              element={
                <ProtectedRoute>
                  <WalletPage />
                </ProtectedRoute>
              }
            />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />

            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <ProfilePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/bookings/:id"
              element={
                <ProtectedRoute>
                  <BookingDetailPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/customer/dashboard"
              element={
                <ProtectedRoute roles={['customer']}>
                  <CustomerDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/vendor/dashboard"
              element={
                <ProtectedRoute roles={['vendor']}>
                  <VendorDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/dashboard"
              element={
                <ProtectedRoute roles={['admin']}>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
          </Suspense>
        </ErrorBoundary>
      </main>

        <Footer />
      </div>
    </LocationProvider>
  );
}
