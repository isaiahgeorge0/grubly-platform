import { 
  doc, 
  collection, 
  DocumentReference, 
  CollectionReference,
  serverTimestamp,
  Timestamp 
} from 'firebase/firestore';
import { db } from './firebase';
import type { User, Restaurant, MenuItem, Order } from '../types/models';

// Document reference helpers
export const docRefs = {
  // User document references
  usersDoc: (uid: string): DocumentReference<User> => 
    doc(db, 'users', uid) as DocumentReference<User>,
  
  // Restaurant document references
  restaurantDoc: (id: string): DocumentReference<Restaurant> => 
    doc(db, 'restaurants', id) as DocumentReference<Restaurant>,
  
  // Menu item document references
  menuItemDoc: (restaurantId: string, itemId: string): DocumentReference<MenuItem> => 
    doc(db, 'restaurants', restaurantId, 'menu', itemId) as DocumentReference<MenuItem>,
  
  // Order document references
  orderDoc: (id: string): DocumentReference<Order> => 
    doc(db, 'orders', id) as DocumentReference<Order>
};

// Collection reference helpers
export const collectionRefs = {
  users: (): CollectionReference<User> => 
    collection(db, 'users') as CollectionReference<User>,
  
  restaurants: (): CollectionReference<Restaurant> => 
    collection(db, 'restaurants') as CollectionReference<Restaurant>,
  
  menuItems: (restaurantId: string): CollectionReference<MenuItem> => 
    collection(db, 'restaurants', restaurantId, 'menu') as CollectionReference<MenuItem>,
  
  orders: (): CollectionReference<Order> => 
    collection(db, 'orders') as CollectionReference<Order>
};

// Time helpers - passthrough for serverTimestamp
export const timeHelpers = {
  // Server timestamp for Firestore
  serverTimestamp: () => serverTimestamp(),
  
  // Convert Firestore timestamp to Date
  toDate: (timestamp: Timestamp): Date => timestamp.toDate(),
  
  // Convert Date to Firestore timestamp
  fromDate: (date: Date): Timestamp => Timestamp.fromDate(date),
  
  // Get current timestamp
  now: (): Timestamp => Timestamp.now(),
  
  // Format timestamp for display
  formatForDisplay: (timestamp: Timestamp): string => {
    const date = timestamp.toDate();
    return date.toLocaleString('en-GB', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  },
  
  // Format timestamp for relative time (e.g., "2 hours ago")
  formatRelative: (timestamp: Timestamp): string => {
    const now = new Date();
    const date = timestamp.toDate();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} minute${diffMins !== 1 ? 's' : ''} ago`;
    if (diffHours < 24) return `${diffHours} hour${diffHours !== 1 ? 's' : ''} ago`;
    if (diffDays < 7) return `${diffDays} day${diffDays !== 1 ? 's' : ''} ago`;
    
    return date.toLocaleDateString('en-GB');
  }
};

// Price helpers for GBP currency
export const priceHelpers = {
  // Format price as GBP currency
  formatCurrencyGBP: (amount: number): string => {
    return new Intl.NumberFormat('en-GB', {
      style: 'currency',
      currency: 'GBP',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(amount);
  },
  
  // Format price without currency symbol
  formatPrice: (amount: number): string => {
    return new Intl.NumberFormat('en-GB', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(amount);
  },
  
  // Calculate total from items array
  calculateTotal: (items: Array<{ qty: number; unitPrice: number }>): number => {
    return items.reduce((total, item) => total + (item.qty * item.unitPrice), 0);
  },
  
  // Round price to 2 decimal places
  roundPrice: (amount: number): number => {
    return Math.round(amount * 100) / 100;
  },
  
  // Validate price (must be positive and have max 2 decimal places)
  validatePrice: (amount: number): boolean => {
    return amount > 0 && Number.isInteger(amount * 100);
  }
};

// Common Firestore operations
export const firestoreOps = {
  // Create a new document with server timestamp
  createWithTimestamp: <T extends { createdAt: Timestamp }>(
    data: Omit<T, 'createdAt'>
  ): T => ({
    ...data,
    createdAt: serverTimestamp() as Timestamp
  } as T),
  
  // Update document with updatedAt timestamp
  updateWithTimestamp: <T extends { updatedAt: Timestamp }>(
    data: Partial<Omit<T, 'updatedAt'>>
  ): Partial<Omit<T, 'updatedAt'>> & { updatedAt: Timestamp } => ({
    ...data,
    updatedAt: serverTimestamp() as Timestamp
  }),
  
  // Convert Firestore document to typed object
  toTypedDoc: <T>(doc: any): T | null => {
    if (!doc.exists()) return null;
    return { id: doc.id, ...doc.data() } as T;
  }
};

// Export everything for easy importing
export default {
  docRefs,
  collectionRefs,
  timeHelpers,
  priceHelpers,
  firestoreOps
};
