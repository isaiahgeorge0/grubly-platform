import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '../utils/firebase';

// Define the allowed roles type
export type UserRole = 'admin' | 'customer' | 'restaurant' | 'delivery';

// Props interface for the PrivateRoute component
interface PrivateRouteProps {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
}

// User data interface
interface UserData {
  uid: string;
  role: UserRole;
  email: string;
}

const PrivateRoute: React.FC<PrivateRouteProps> = ({ children, allowedRoles }) => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [userRole, setUserRole] = useState<UserRole | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser: User | null) => {
      if (currentUser) {
        setUser(currentUser);
        
        try {
          // Fetch user role from Firestore
          const userDocRef = doc(db, 'users', currentUser.uid);
          const userDoc = await getDoc(userDocRef);
          
          if (userDoc.exists()) {
            const userData = userDoc.data() as UserData;
            setUserRole(userData.role);
          } else {
            // If user document doesn't exist, redirect to login
            setUserRole(null);
          }
        } catch (error) {
          console.error('Error fetching user role:', error);
          setUserRole(null);
        }
      } else {
        setUser(null);
        setUserRole(null);
      }
      
      setLoading(false);
    });

    // Cleanup subscription on unmount
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!loading) {
      // If user is not authenticated, redirect to login
      if (!user) {
        navigate('/auth/login');
        return;
      }

      // If user is authenticated but no role is found, redirect to login
      if (!userRole) {
        navigate('/auth/login');
        return;
      }

      // If allowedRoles is specified, check if user has required role
      if (allowedRoles && allowedRoles.length > 0) {
        if (!allowedRoles.includes(userRole)) {
          navigate('/unauthorized');
          return;
        }
      }
    }
  }, [user, userRole, loading, allowedRoles, navigate]);

  // Show loading spinner while checking authentication and role
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="flex flex-col items-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-green"></div>
          <p className="text-body text-charcoal">Checking authentication...</p>
        </div>
      </div>
    );
  }

  // If user is not authenticated or doesn't have required role, don't render children
  if (!user || !userRole) {
    return null;
  }

  // If allowedRoles is specified and user doesn't have required role, don't render children
  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(userRole)) {
    return null;
  }

  // Render the protected content
  return <>{children}</>;
};

export default PrivateRoute;
