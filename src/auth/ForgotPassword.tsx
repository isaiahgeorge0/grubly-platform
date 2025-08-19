import React, { useState, useEffect } from 'react';
import { sendPasswordResetEmail } from 'firebase/auth';
import { auth } from '../utils/firebase';
import { useNavigate } from 'react-router-dom';

const ForgotPassword: React.FC = () => {
  const [email, setEmail] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [success, setSuccess] = useState<string>('');
  const [isEmailValid, setIsEmailValid] = useState<boolean>(false);
  const navigate = useNavigate();

  // Email validation with regex
  const validateEmail = (email: string): boolean => {
    const trimmedEmail = email.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return trimmedEmail.length > 0 && emailRegex.test(trimmedEmail);
  };

  // Update email validation when email changes
  useEffect(() => {
    setIsEmailValid(validateEmail(email));
  }, [email]);

  // Mask email for debug logging (e.g., "user***@domain.com")
  const maskEmail = (email: string): string => {
    const [localPart, domain] = email.split('@');
    if (localPart.length <= 3) return email;
    return `${localPart.substring(0, 3)}***@${domain}`;
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    
    // Debug log: Submit handler runs
    console.log('🔐 ForgotPassword: Submit handler triggered');
    
    const trimmedEmail = email.trim();
    
    // Form validation
    if (!trimmedEmail) {
      setError('Please enter your email address');
      return;
    }
    
    if (!isEmailValid) {
      setError('Please enter a valid email address');
      return;
    }

    // Debug log: Email being sent (masked)
    console.log('🔐 ForgotPassword: Sending reset email to:', maskEmail(trimmedEmail));
    
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      // Debug log: Before calling sendPasswordResetEmail
      console.log('🔐 ForgotPassword: Calling sendPasswordResetEmail...');
      
      // Call Firebase API and wait for it to resolve
      await sendPasswordResetEmail(auth, trimmedEmail);
      
      // Debug log: After successful API call
      console.log('🔐 ForgotPassword: sendPasswordResetEmail resolved successfully');
      
      // Only show success after the promise resolves (API returned 200)
      setSuccess('Password reset link sent! Check your inbox for the reset link.');
      setEmail('');
      
    } catch (error: any) {
      // Debug log: Error details
      console.error('🔐 ForgotPassword: sendPasswordResetEmail failed with error:', {
        code: error.code,
        message: error.message,
        fullError: error
      });
      
      // Surface exact Firebase error codes to UI
      switch (error.code) {
        case 'auth/user-not-found':
          setError('No account found with this email address');
          break;
        case 'auth/invalid-email':
          setError('Please enter a valid email address');
          break;
        case 'auth/too-many-requests':
          setError('Too many attempts. Please try again later.');
          break;
        case 'auth/network-request-failed':
          setError('Network error. Please check your connection and try again.');
          break;
        case 'auth/operation-not-allowed':
          setError('Password reset is not enabled for this project.');
          break;
        case 'auth/quota-exceeded':
          setError('Service temporarily unavailable. Please try again later.');
          break;
        default:
          // Show the actual Firebase error message if available
          setError(error.message || 'Failed to send reset link. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-cream-bg text-charcoal">
      <div className="max-w-md w-full space-y-8">
        <div>
          <h2 className="mt-6 text-center text-heading-lg text-heading">
            Reset Your Password
          </h2>
          <p className="mt-2 text-center text-sm text-body">
            Enter your email address and we'll send you a link to reset your password.
          </p>
        </div>
        
        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          <div>
            <label htmlFor="email" className="sr-only">
              Email address
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              className={`input-field ${!isEmailValid && email.trim() ? 'border-red-300 focus:border-red-500 focus:ring-red-500' : ''}`}
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={loading}
            />
            {!isEmailValid && email.trim() && (
              <p className="mt-1 text-sm text-red-600">
                Please enter a valid email address
              </p>
            )}
          </div>

          {error && (
            <div className="text-red-600 text-sm text-center bg-red-50 p-3 rounded-md border border-red-200">
              {error}
            </div>
          )}

          {success && (
            <div className="text-green-600 text-sm text-center bg-green-50 p-3 rounded-md border border-green-200">
              {success}
            </div>
          )}

          <div>
            <button
              type="submit"
              disabled={loading || !isEmailValid}
              className={`btn-primary w-full ${
                loading || !isEmailValid 
                  ? 'opacity-50 cursor-not-allowed' 
                  : 'hover:bg-accent-green'
              }`}
            >
              {loading ? 'Sending...' : 'Send Reset Link'}
            </button>
          </div>

          <div className="text-center space-y-2">
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="font-medium text-primary-green hover:text-accent-green transition-colors"
              disabled={loading}
            >
              Back to Sign In
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ForgotPassword;
