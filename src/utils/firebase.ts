import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import { getAuth, Auth } from 'firebase/auth';
import { getFirestore, Firestore } from 'firebase/firestore';
import { getStorage, FirebaseStorage } from 'firebase/storage';
import { getValidatedEmailConfig, EmailConfig } from './emailConfig';

// Firebase configuration from environment variables
const firebaseConfig = {
  apiKey: process.env.REACT_APP_FIREBASE_API_KEY,
  authDomain: process.env.REACT_APP_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.REACT_APP_FIREBASE_PROJECT_ID,
  storageBucket: process.env.REACT_APP_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.REACT_APP_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.REACT_APP_FIREBASE_APP_ID,
  measurementId: process.env.REACT_APP_FIREBASE_MEASUREMENT_ID
};

// Runtime configuration validation
const validateConfig = (config: typeof firebaseConfig): boolean => {
  const requiredKeys = ['apiKey', 'authDomain', 'projectId', 'appId'] as const;
  const missingKeys: string[] = [];

  for (const key of requiredKeys) {
    if (!config[key] || config[key].trim() === '') {
      missingKeys.push(key);
    }
  }

  if (missingKeys.length > 0) {
    console.error('❌ Firebase configuration error: Missing required keys:', missingKeys);
    console.error('Please check your .env.local file for the following variables:');
    missingKeys.forEach(key => {
      console.error(`  - REACT_APP_FIREBASE_${key.toUpperCase()}`);
    });
    return false;
  }

  return true;
};

// Development logging (safe - only shows prefix)
if (process.env.NODE_ENV === 'development') {
  const apiKeyPrefix = firebaseConfig.apiKey?.substring(0, 8) + '...';
  console.log('🔧 Firebase config loaded - API Key prefix:', apiKeyPrefix);
  console.log('🔧 Project ID:', firebaseConfig.projectId);
}

// Initialize Firebase
const initializeFirebase = (): { 
  app: FirebaseApp; 
  auth: Auth; 
  db: Firestore; 
  storage: FirebaseStorage;
  emailConfig: EmailConfig | null;
} => {
  if (!validateConfig(firebaseConfig)) {
    throw new Error('Firebase configuration validation failed');
  }

  try {
    // Check if Firebase is already initialized
    const existingApps = getApps();
    let app: FirebaseApp;
    
    if (existingApps.length > 0) {
      app = existingApps[0];
      console.log('✅ Using existing Firebase app instance');
    } else {
      app = initializeApp(firebaseConfig);
      console.log('✅ Firebase app initialized successfully');
    }

    // Initialize services
    const auth = getAuth(app);
    const db = getFirestore(app);
    const storage = getStorage(app);

    // Initialize email configuration
    const emailConfig = getValidatedEmailConfig();

    console.log('✅ Firebase services initialized');
    if (emailConfig) {
      console.log('✅ Email configuration loaded');
    } else {
      console.warn('⚠️ Email configuration not available');
    }
    
    return { app, auth, db, storage, emailConfig };
  } catch (error) {
    console.error('❌ Firebase initialization failed:', error);
    throw error;
  }
};

// Initialize Firebase and export services
const { auth, db, storage, emailConfig } = initializeFirebase();

// Export initialized services
export { auth, db, storage, emailConfig };

// Export initialization function for manual control if needed
export { initializeFirebase };

// Export email configuration for use in auth flows
export type { EmailConfig };
