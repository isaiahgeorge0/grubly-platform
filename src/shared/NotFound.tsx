import React from 'react';
import { useNavigate } from 'react-router-dom';

const NotFound: React.FC = () => {
  const navigate = useNavigate();

  const handleGoHome = () => {
    navigate('/login');
  };

  const handleGoBack = () => {
    navigate(-1);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          {/* 404 Icon */}
          <div className="mx-auto flex items-center justify-center h-24 w-24 rounded-full bg-gray-100 mb-6">
            <span className="text-4xl font-bold text-gray-600">404</span>
          </div>

          {/* Error Message */}
          <h1 className="text-5xl font-bold text-gray-800 mb-4">
            Page Not Found
          </h1>
          
          <h2 className="text-xl font-semibold text-gray-600 mb-4">
            Oops! Something went wrong
          </h2>
          
          <p className="text-gray-500 mb-8">
            The page you're looking for doesn't exist or has been moved. 
            Please check the URL and try again.
          </p>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button
              onClick={handleGoHome}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-md text-sm font-medium transition-colors duration-200"
            >
              Go Back Home
            </button>
            
            <button
              onClick={handleGoBack}
              className="bg-gray-600 hover:bg-gray-700 text-white px-6 py-3 rounded-md text-sm font-medium transition-colors duration-200"
            >
              Go Back
            </button>
          </div>

          {/* Additional Help */}
          <div className="mt-8 pt-6 border-t border-gray-200">
            <p className="text-sm text-gray-400 mb-2">
              Can't find what you're looking for?
            </p>
            <div className="flex flex-col sm:flex-row gap-2 justify-center text-sm">
              <a 
                href="mailto:support@grubly.com" 
                className="text-blue-600 hover:text-blue-500 underline"
              >
                Contact Support
              </a>
              <span className="hidden sm:inline text-gray-400">•</span>
              <a 
                href="/login" 
                className="text-blue-600 hover:text-blue-500 underline"
              >
                Browse Homepage
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
