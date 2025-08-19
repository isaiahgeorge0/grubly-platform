import React from 'react';
import { Link, useLocation } from 'react-router-dom';

const TempNavBar: React.FC = () => {
  const location = useLocation();

  const isActive = (path: string) => {
    return location.pathname === path;
  };

  const getActiveClass = (path: string) => {
    return isActive(path) 
      ? 'bg-primary-green text-white' 
      : 'bg-charcoal hover:bg-soft-grey text-white';
  };

  return (
    <nav className="bg-charcoal shadow-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo/Brand */}
          <div className="flex items-center">
            <span className="text-white font-bold text-lg">Grubly Platform</span>
          </div>

          {/* Navigation Links */}
          <div className="flex space-x-2">
            <Link
              to="/admin"
              className={`px-3 py-2 rounded-md text-sm font-medium transition-colors duration-200 ${getActiveClass('/admin')}`}
            >
              Admin
            </Link>
            
            <Link
              to="/customer"
              className={`px-3 py-2 rounded-md text-sm font-medium transition-colors duration-200 ${getActiveClass('/customer')}`}
            >
              Customer
            </Link>
            
            <Link
              to="/restaurant"
              className={`px-3 py-2 rounded-md text-sm font-medium transition-colors duration-200 ${getActiveClass('/restaurant')}`}
            >
              Restaurant
            </Link>
            
            <Link
              to="/login"
              className={`px-3 py-2 rounded-md text-sm font-medium transition-colors duration-200 ${getActiveClass('/login')}`}
            >
              Login
            </Link>
            
            <Link
              to="/register"
              className={`px-3 py-2 rounded-md text-sm font-medium transition-colors duration-200 ${getActiveClass('/register')}`}
            >
              Register
            </Link>
          </div>

          {/* Current Route Indicator */}
          <div className="text-white text-sm">
            <span className="text-gray-300">Current:</span>{' '}
            <span className="font-medium">{location.pathname}</span>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default TempNavBar;
