import { Timestamp } from 'firebase/firestore';

// User model
export interface User {
  uid: string;
  email: string;
  name?: string;
  role: 'admin' | 'restaurant' | 'customer';
  isVIP: boolean;
  createdAt: Timestamp;
}

// Restaurant model
export interface Restaurant {
  id: string;
  ownerUid: string;
  name: string;
  slug: string;
  address?: string;
  phone?: string;
  deliveryEnabled: boolean;
  openHours?: Record<string, { open: string; close: string }>;
  createdAt: Timestamp;
}

// Menu item model
export interface MenuItem {
  id: string;
  restaurantId: string;
  name: string;
  description?: string;
  price: number;
  currency: 'GBP';
  category?: string;
  isAvailable: boolean;
  imageUrl?: string;
  sortOrder?: number;
  createdAt: Timestamp;
}

// Order item model
export interface OrderItem {
  itemId: string;
  name: string;
  qty: number;
  unitPrice: number;
}

// Order model
export interface Order {
  id: string;
  restaurantId: string;
  customerUid: string;
  items: OrderItem[];
  total: number;
  currency: 'GBP';
  status: 'pending' | 'accepted' | 'preparing' | 'ready' | 'completed' | 'cancelled';
  type: 'pickup';
  note?: string;
  table?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// Type guards for runtime validation
export const isUser = (obj: any): obj is User => {
  return (
    typeof obj === 'object' &&
    obj !== null &&
    typeof obj.uid === 'string' &&
    typeof obj.email === 'string' &&
    (typeof obj.name === 'string' || obj.name === undefined) &&
    ['admin', 'restaurant', 'customer'].includes(obj.role) &&
    typeof obj.isVIP === 'boolean' &&
    obj.createdAt instanceof Timestamp
  );
};

export const isRestaurant = (obj: any): obj is Restaurant => {
  return (
    typeof obj === 'object' &&
    obj !== null &&
    typeof obj.id === 'string' &&
    typeof obj.ownerUid === 'string' &&
    typeof obj.name === 'string' &&
    typeof obj.slug === 'string' &&
    (typeof obj.address === 'string' || obj.address === undefined) &&
    (typeof obj.phone === 'string' || obj.phone === undefined) &&
    typeof obj.deliveryEnabled === 'boolean' &&
    (obj.openHours === undefined || typeof obj.openHours === 'object') &&
    obj.createdAt instanceof Timestamp
  );
};

export const isMenuItem = (obj: any): obj is MenuItem => {
  return (
    typeof obj === 'object' &&
    obj !== null &&
    typeof obj.id === 'string' &&
    typeof obj.restaurantId === 'string' &&
    typeof obj.name === 'string' &&
    (typeof obj.description === 'string' || obj.description === undefined) &&
    typeof obj.price === 'number' &&
    obj.currency === 'GBP' &&
    (typeof obj.category === 'string' || obj.category === undefined) &&
    typeof obj.isAvailable === 'boolean' &&
    (typeof obj.imageUrl === 'string' || obj.imageUrl === undefined) &&
    (typeof obj.sortOrder === 'number' || obj.sortOrder === undefined) &&
    obj.createdAt instanceof Timestamp
  );
};

export const isOrder = (obj: any): obj is Order => {
  return (
    typeof obj === 'object' &&
    obj !== null &&
    typeof obj.id === 'string' &&
    typeof obj.restaurantId === 'string' &&
    typeof obj.customerUid === 'string' &&
    Array.isArray(obj.items) &&
    obj.items.every((item: any) => 
      typeof item.itemId === 'string' &&
      typeof item.name === 'string' &&
      typeof item.qty === 'number' &&
      typeof item.unitPrice === 'number'
    ) &&
    typeof obj.total === 'number' &&
    obj.currency === 'GBP' &&
    ['pending', 'accepted', 'preparing', 'ready', 'completed', 'cancelled'].includes(obj.status) &&
    obj.type === 'pickup' &&
    (typeof obj.note === 'string' || obj.note === undefined) &&
    (typeof obj.table === 'string' || obj.table === undefined) &&
    obj.createdAt instanceof Timestamp &&
    obj.updatedAt instanceof Timestamp
  );
};
