import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import PrivateRoute from './shared/PrivateRoute';
import { UserRole } from './shared/PrivateRoute';

// Import components
import LoginScreen from './auth/LoginScreen';
import RegisterScreen from './auth/RegisterScreen';
import ForgotPassword from './auth/ForgotPassword';
import AdminDashboard from './admin/AdminDashboard';
import AdminSeed from './admin/AdminSeed';
import CustomerDashboard from './customer/CustomerDashboard';
import RestaurantDashboard from './restaurant/RestaurantDashboard';
import RestaurantMenu from './restaurant/RestaurantMenu';
import RestaurantOrders from './restaurant/RestaurantOrders';
import PublicRestaurantPage from './restaurant/PublicRestaurantPage';
import CartPage from './cart/CartPage';
import OrderConfirmation from './order/OrderConfirmation';
import TempNavBar from './shared/TempNavBar';
import SharedLayout from './shared/SharedLayout';

// 404 Not Found Component
const NotFound: React.FC = () => (
  <div className="flex items-center justify-center min-h-screen">
    <div className="text-center">
      <h1 className="text-6xl font-bold text-charcoal mb-4">404</h1>
      <h2 className="text-2xl font-semibold text-soft-grey mb-4">Page Not Found</h2>
      <p className="text-body mb-8">The page you're looking for doesn't exist.</p>
      <button 
        onClick={() => window.history.back()}
        className="btn-primary px-6 py-2"
      >
        Go Back
      </button>
    </div>
  </div>
);

// Unauthorized Component
const Unauthorized: React.FC = () => (
  <div className="flex items-center justify-center min-h-screen">
    <div className="text-center">
      <h1 className="text-4xl font-bold text-red-600 mb-4">Access Denied</h1>
      <h2 className="text-xl font-semibold text-soft-grey mb-4">Unauthorized Access</h2>
      <p className="text-body mb-8">You don't have permission to access this page.</p>
      <div className="space-x-4">
        <button 
          onClick={() => window.history.back()}
          className="btn-secondary px-6 py-2"
        >
          Go Back
        </button>
        <button 
          onClick={() => window.location.href = '/login'}
          className="btn-primary px-6 py-2"
        >
          Login
        </button>
      </div>
    </div>
  </div>
);

const App: React.FC = () => {
  return (
    <BrowserRouter>
      {/* Temporary Navigation Bar for Testing */}
      <TempNavBar />
      
      <Routes>
        {/* Canonical Public Routes */}
        <Route path="/login" element={<LoginScreen />} />
        <Route path="/register" element={<RegisterScreen />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />

        {/* Public Restaurant Route */}
        <Route path="/r/:slug" element={<PublicRestaurantPage />} />

        {/* Public Cart and Order Routes */}
        <Route path="/cart" element={<CartPage />} />
        <Route path="/order/:orderId" element={<OrderConfirmation />} />
        
        {/* Redirects for old auth routes */}
        <Route path="/auth/login" element={<Navigate to="/login" replace />} />
        <Route path="/auth/register" element={<Navigate to="/register" replace />} />
        <Route path="/auth/forgot" element={<Navigate to="/forgot-password" replace />} />
        
        {/* Redirect root to login */}
        <Route path="/" element={<Navigate to="/login" replace />} />
        
        {/* Protected Routes with Role-based Access */}
        <Route 
          path="/admin" 
          element={
            <PrivateRoute allowedRoles={['admin']}>
              <SharedLayout title="Admin Dashboard">
                <AdminDashboard />
              </SharedLayout>
            </PrivateRoute>
          } 
        />
        
        <Route 
          path="/admin/seed" 
          element={
            <PrivateRoute allowedRoles={['admin']}>
              <SharedLayout title="Admin Data Seeding">
                <AdminSeed />
              </SharedLayout>
            </PrivateRoute>
          } 
        />
        
        <Route 
          path="/customer" 
          element={
            <PrivateRoute allowedRoles={['customer']}>
              <SharedLayout title="Customer Dashboard">
                <CustomerDashboard />
              </SharedLayout>
            </PrivateRoute>
          } 
        />
        
        <Route 
          path="/restaurant" 
          element={
            <PrivateRoute allowedRoles={['restaurant']}>
              <SharedLayout title="Restaurant Dashboard">
                <RestaurantDashboard />
              </SharedLayout>
            </PrivateRoute>
          } 
        />
        
        <Route 
          path="/restaurant/menu" 
          element={
            <PrivateRoute allowedRoles={['restaurant']}>
              <SharedLayout title="Restaurant Menu Management">
                <RestaurantMenu />
              </SharedLayout>
            </PrivateRoute>
          } 
        />
        
        <Route 
          path="/restaurant/orders" 
          element={
            <PrivateRoute allowedRoles={['restaurant']}>
              <SharedLayout title="Restaurant Orders">
                <RestaurantOrders />
              </SharedLayout>
            </PrivateRoute>
          } 
        />
        
        {/* Unauthorized page */}
        <Route path="/unauthorized" element={<Unauthorized />} />
        
        {/* 404 Fallback - must be last */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
};

export default App;
