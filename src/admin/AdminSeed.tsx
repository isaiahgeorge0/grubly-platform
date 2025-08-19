import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  doc, 
  getDoc, 
  setDoc, 
  collection, 
  getDocs, 
  query, 
  where 
} from 'firebase/firestore';
import { db } from '../utils/firebase';
import { docRefs, timeHelpers, priceHelpers } from '../utils/firestore';
import type { Restaurant, MenuItem } from '../types/models';

const AdminSeed: React.FC = () => {
  const [loading, setLoading] = useState<boolean>(false);
  const [message, setMessage] = useState<string>('');
  const [messageType, setMessageType] = useState<'success' | 'error' | 'info'>('info');
  const [isSeeded, setIsSeeded] = useState<boolean>(false);
  const navigate = useNavigate();

  // Check if data already exists
  useEffect(() => {
    checkIfSeeded();
  }, []);

  const checkIfSeeded = async () => {
    try {
      const restaurantDoc = await getDoc(docRefs.restaurantDoc('demo-diner'));
      if (restaurantDoc.exists()) {
        const menuQuery = query(
          collection(db, 'restaurants', 'demo-diner', 'menu'),
          where('restaurantId', '==', 'demo-diner')
        );
        const menuSnapshot = await getDocs(menuQuery);
        
        if (menuSnapshot.size >= 6) {
          setIsSeeded(true);
          setMessage('Demo data already exists. No action needed.');
          setMessageType('info');
        }
      }
    } catch (error) {
      console.error('Error checking if seeded:', error);
    }
  };

  const createDemoData = async () => {
    setLoading(true);
    setMessage('');
    
    try {
      // Check if restaurant already exists
      const restaurantDoc = await getDoc(docRefs.restaurantDoc('demo-diner'));
      if (restaurantDoc.exists()) {
        setMessage('Demo restaurant already exists. Checking menu items...');
        setMessageType('info');
      }

      // Create or update restaurant
      const restaurantData: Restaurant = {
        id: 'demo-diner',
        ownerUid: 'admin', // This would be the current admin's UID in a real app
        name: 'Demo Diner',
        slug: 'demo-diner',
        address: '123 Demo Street, London, UK',
        phone: '+44 20 7123 4567',
        deliveryEnabled: false,
        openHours: {
          monday: { open: '09:00', close: '22:00' },
          tuesday: { open: '09:00', close: '22:00' },
          wednesday: { open: '09:00', close: '22:00' },
          thursday: { open: '09:00', close: '22:00' },
          friday: { open: '09:00', close: '23:00' },
          saturday: { open: '10:00', close: '23:00' },
          sunday: { open: '10:00', close: '21:00' }
        },
        createdAt: timeHelpers.now()
      };

      await setDoc(docRefs.restaurantDoc('demo-diner'), restaurantData);
      console.log('✅ Demo restaurant created/updated');

      // Create menu items
      const menuItems: Omit<MenuItem, 'createdAt'>[] = [
        {
          id: 'classic-burger',
          restaurantId: 'demo-diner',
          name: 'Classic Burger',
          description: 'Juicy beef patty with lettuce, tomato, and special sauce',
          price: 12.99,
          currency: 'GBP',
          category: 'Burgers',
          isAvailable: true,
          imageUrl: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400',
          sortOrder: 1
        },
        {
          id: 'cheese-burger',
          restaurantId: 'demo-diner',
          name: 'Cheese Burger',
          description: 'Classic burger topped with melted cheddar cheese',
          price: 14.99,
          currency: 'GBP',
          category: 'Burgers',
          isAvailable: true,
          imageUrl: 'https://images.unsplash.com/photo-1565299624942-b3ea11a6ac25?w=400',
          sortOrder: 2
        },
        {
          id: 'chicken-burger',
          restaurantId: 'demo-diner',
          name: 'Chicken Burger',
          description: 'Grilled chicken breast with fresh vegetables',
          price: 13.99,
          currency: 'GBP',
          category: 'Burgers',
          isAvailable: true,
          imageUrl: 'https://images.unsplash.com/photo-1606755962773-d324e0a13086?w=400',
          sortOrder: 3
        },
        {
          id: 'french-fries',
          restaurantId: 'demo-diner',
          name: 'French Fries',
          description: 'Crispy golden fries with sea salt',
          price: 4.99,
          currency: 'GBP',
          category: 'Sides',
          isAvailable: true,
          imageUrl: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=400',
          sortOrder: 4
        },
        {
          id: 'onion-rings',
          restaurantId: 'demo-diner',
          name: 'Onion Rings',
          description: 'Beer-battered onion rings with ranch dipping sauce',
          price: 5.99,
          currency: 'GBP',
          category: 'Sides',
          isAvailable: true,
          imageUrl: 'https://images.unsplash.com/photo-1624378439575-d8705d7b71dd?w=400',
          sortOrder: 5
        },
        {
          id: 'soft-drink',
          restaurantId: 'demo-diner',
          name: 'Soft Drink',
          description: 'Choice of Coke, Sprite, or Fanta (330ml)',
          price: 2.99,
          currency: 'GBP',
          category: 'Beverages',
          isAvailable: true,
          imageUrl: 'https://images.unsplash.com/photo-1629203851122-3726ecdf080e?w=400',
          sortOrder: 6
        }
      ];

      // Create menu items
      for (const item of menuItems) {
        const menuItemData: MenuItem = {
          ...item,
          createdAt: timeHelpers.now()
        };
        
        await setDoc(docRefs.menuItemDoc('demo-diner', item.id), menuItemData);
        console.log(`✅ Menu item created: ${item.name}`);
      }

      setIsSeeded(true);
      setMessage('Demo data created successfully! Restaurant and 6 menu items added.');
      setMessageType('success');
      
    } catch (error) {
      console.error('Error creating demo data:', error);
      setMessage('Failed to create demo data. Please try again.');
      setMessageType('error');
    } finally {
      setLoading(false);
    }
  };

  const getMessageStyles = () => {
    switch (messageType) {
      case 'success':
        return 'text-green-600 bg-green-50 border border-green-200';
      case 'error':
        return 'text-red-600 bg-red-50 border border-red-200';
      case 'info':
      default:
        return 'text-blue-600 bg-blue-50 border border-blue-200';
    }
  };

  return (
    <div className="min-h-screen bg-cream-bg text-charcoal">
      <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-heading-lg text-heading mb-4">
            Admin Data Seeding
          </h1>
          <p className="text-body text-soft-grey max-w-2xl mx-auto">
            Create demo restaurant and menu data for testing purposes. 
            This will create a "Demo Diner" restaurant with 6 menu items.
          </p>
        </div>

        {/* Status Card */}
        <div className="card mb-8">
          <div className="p-6">
            <h2 className="text-xl font-semibold text-heading mb-4">
              Current Status
            </h2>
            
            {isSeeded ? (
              <div className="flex items-center space-x-3 text-green-600">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <span className="font-medium">Demo data already exists</span>
              </div>
            ) : (
              <div className="flex items-center space-x-3 text-soft-grey">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span className="font-medium">No demo data found</span>
              </div>
            )}
          </div>
        </div>

        {/* Action Card */}
        <div className="card mb-8">
          <div className="p-6">
            <h2 className="text-xl font-semibold text-heading mb-4">
              Actions
            </h2>
            
            <div className="space-y-4">
              <button
                onClick={createDemoData}
                disabled={loading || isSeeded}
                className={`btn-primary w-full ${
                  loading || isSeeded 
                    ? 'opacity-50 cursor-not-allowed' 
                    : 'hover:bg-accent-green'
                }`}
              >
                {loading ? 'Creating Demo Data...' : 'Create Demo Data'}
              </button>
              
              <button
                onClick={() => navigate('/admin')}
                className="btn-secondary w-full"
              >
                Back to Admin Dashboard
              </button>
            </div>
          </div>
        </div>

        {/* Message Display */}
        {message && (
          <div className={`card ${getMessageStyles()}`}>
            <div className="p-4 text-center">
              {message}
            </div>
          </div>
        )}

        {/* Demo Data Preview */}
        {isSeeded && (
          <div className="card">
            <div className="p-6">
              <h2 className="text-xl font-semibold text-heading mb-4">
                Demo Data Created
              </h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Restaurant Info */}
                <div className="space-y-3">
                  <h3 className="font-medium text-heading">Restaurant</h3>
                  <div className="space-y-2 text-sm">
                    <div><span className="font-medium">Name:</span> Demo Diner</div>
                    <div><span className="font-medium">Slug:</span> demo-diner</div>
                    <div><span className="font-medium">Delivery:</span> Disabled</div>
                    <div><span className="font-medium">Address:</span> 123 Demo Street, London, UK</div>
                  </div>
                </div>
                
                {/* Menu Items */}
                <div className="space-y-3">
                  <h3 className="font-medium text-heading">Menu Items (6)</h3>
                  <div className="space-y-2 text-sm">
                    <div>🍔 Classic Burger - {priceHelpers.formatCurrencyGBP(12.99)}</div>
                    <div>🧀 Cheese Burger - {priceHelpers.formatCurrencyGBP(14.99)}</div>
                    <div>🍗 Chicken Burger - {priceHelpers.formatCurrencyGBP(13.99)}</div>
                    <div>🍟 French Fries - {priceHelpers.formatCurrencyGBP(4.99)}</div>
                    <div>🧅 Onion Rings - {priceHelpers.formatCurrencyGBP(5.99)}</div>
                    <div>🥤 Soft Drink - {priceHelpers.formatCurrencyGBP(2.99)}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminSeed;
