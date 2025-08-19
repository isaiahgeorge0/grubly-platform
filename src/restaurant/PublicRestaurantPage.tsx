import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { collection, query, where, getDocs, orderBy, limit } from 'firebase/firestore';
import { db } from '../utils/firebase';
import { docRefs, priceHelpers } from '../utils/firestore';
import type { Restaurant, MenuItem } from '../types/models';

interface CartItem {
  itemId: string;
  name: string;
  price: number;
  quantity: number;
}

const PublicRestaurantPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [error, setError] = useState<string>('');

  // Load restaurant and menu items
  useEffect(() => {
    if (slug) {
      loadRestaurantAndMenu(slug);
    }
  }, [slug]);

  // Load cart from localStorage
  useEffect(() => {
    if (restaurant) {
      const savedCart = localStorage.getItem(`cart_${restaurant.id}`);
      if (savedCart) {
        try {
          setCart(JSON.parse(savedCart));
        } catch (e) {
          console.error('Error parsing cart from localStorage:', e);
        }
      }
    }
  }, [restaurant]);

  // Save cart to localStorage
  useEffect(() => {
    if (restaurant && cart.length > 0) {
      localStorage.setItem(`cart_${restaurant.id}`, JSON.stringify(cart));
    } else if (restaurant && cart.length === 0) {
      localStorage.removeItem(`cart_${restaurant.id}`);
    }
  }, [cart, restaurant]);

  const loadRestaurantAndMenu = async (restaurantSlug: string) => {
    try {
      setLoading(true);
      setError('');

      // Find restaurant by slug
      const restaurantsQuery = query(
        collection(db, 'restaurants'),
        where('slug', '==', restaurantSlug),
        limit(1)
      );
      const restaurantSnapshot = await getDocs(restaurantsQuery);

      if (restaurantSnapshot.empty) {
        setError('Restaurant not found');
        setLoading(false);
        return;
      }

      const restaurantDoc = restaurantSnapshot.docs[0];
      const restaurantData = { id: restaurantDoc.id, ...restaurantDoc.data() } as Restaurant;
      setRestaurant(restaurantData);

      // Load available menu items
      const menuQuery = query(
        collection(db, 'restaurants', restaurantData.id, 'menu'),
        where('isAvailable', '==', true),
        orderBy('sortOrder', 'asc'),
        orderBy('name', 'asc')
      );
      const menuSnapshot = await getDocs(menuQuery);

      const items = menuSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as MenuItem[];

      setMenuItems(items);

    } catch (error) {
      console.error('Error loading restaurant and menu:', error);
      setError('Failed to load restaurant data');
    } finally {
      setLoading(false);
    }
  };

  const addToCart = (item: MenuItem) => {
    setCart(prevCart => {
      const existingItem = prevCart.find(cartItem => cartItem.itemId === item.id);
      
      if (existingItem) {
        // Update quantity
        return prevCart.map(cartItem =>
          cartItem.itemId === item.id
            ? { ...cartItem, quantity: cartItem.quantity + 1 }
            : cartItem
        );
      } else {
        // Add new item
        return [...prevCart, {
          itemId: item.id,
          name: item.name,
          price: item.price,
          quantity: 1
        }];
      }
    });
  };

  const removeFromCart = (itemId: string) => {
    setCart(prevCart => {
      const existingItem = prevCart.find(cartItem => cartItem.itemId === itemId);
      
      if (existingItem && existingItem.quantity > 1) {
        // Decrease quantity
        return prevCart.map(cartItem =>
          cartItem.itemId === itemId
            ? { ...cartItem, quantity: cartItem.quantity - 1 }
            : cartItem
        );
      } else {
        // Remove item completely
        return prevCart.filter(cartItem => cartItem.itemId !== itemId);
      }
    });
  };

  const getCartItemQuantity = (itemId: string): number => {
    const cartItem = cart.find(item => item.itemId === itemId);
    return cartItem ? cartItem.quantity : 0;
  };

  const getCartTotal = (): number => {
    return cart.reduce((total, item) => total + (item.price * item.quantity), 0);
  };

  const goToCart = () => {
    if (cart.length > 0) {
      navigate('/cart');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-cream-bg text-charcoal flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-green mx-auto mb-4"></div>
          <p className="text-body">Loading restaurant...</p>
        </div>
      </div>
    );
  }

  if (error || !restaurant) {
    return (
      <div className="min-h-screen bg-cream-bg text-charcoal flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-heading-lg text-heading mb-4">Restaurant Not Found</h1>
          <p className="text-body mb-6">{error || 'The restaurant you\'re looking for doesn\'t exist.'}</p>
          <button 
            onClick={() => navigate('/')}
            className="btn-primary"
          >
            Go Home
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cream-bg text-charcoal">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-heading-lg text-heading mb-2">{restaurant.name}</h1>
              {restaurant.address && (
                <p className="text-body text-soft-grey">{restaurant.address}</p>
              )}
              {restaurant.phone && (
                <p className="text-body text-soft-grey">{restaurant.phone}</p>
              )}
            </div>
            
            {/* Cart Summary */}
            <div className="mt-4 sm:mt-0">
              <button
                onClick={goToCart}
                disabled={cart.length === 0}
                className={`btn-primary ${
                  cart.length === 0 ? 'opacity-50 cursor-not-allowed' : 'hover:bg-accent-green'
                }`}
              >
                Cart ({cart.length} items)
                {cart.length > 0 && (
                  <span className="ml-2 text-sm">
                    {priceHelpers.formatCurrencyGBP(getCartTotal())}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        {/* Restaurant Info */}
        <div className="card mb-8">
          <div className="p-6">
            <h2 className="text-xl font-semibold text-heading mb-4">About {restaurant.name}</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="font-medium text-heading mb-2">Location</h3>
                <p className="text-body text-soft-grey">{restaurant.address || 'Address not available'}</p>
              </div>
              <div>
                <h3 className="font-medium text-heading mb-2">Contact</h3>
                <p className="text-body text-soft-grey">{restaurant.phone || 'Phone not available'}</p>
              </div>
            </div>
            {restaurant.deliveryEnabled && (
              <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-md">
                <p className="text-green-800 text-sm">🚚 Delivery available</p>
              </div>
            )}
          </div>
        </div>

        {/* Menu Items */}
        <div className="card">
          <div className="p-6">
            <h2 className="text-xl font-semibold text-heading mb-6">Menu</h2>
            
            {menuItems.length === 0 ? (
              <div className="text-center py-8 text-soft-grey">
                <p className="text-body">No menu items available at the moment.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {menuItems.map((item) => {
                  const cartQuantity = getCartItemQuantity(item.id);
                  
                  return (
                    <div key={item.id} className="border rounded-lg p-4 bg-white hover:shadow-md transition-shadow">
                      {item.imageUrl && (
                        <div className="mb-4">
                          <img 
                            src={item.imageUrl} 
                            alt={item.name}
                            className="w-full h-32 object-cover rounded-md"
                          />
                        </div>
                      )}
                      
                      <div className="mb-4">
                        <h3 className="font-medium text-heading mb-2">{item.name}</h3>
                        {item.description && (
                          <p className="text-sm text-soft-grey mb-2">{item.description}</p>
                        )}
                        <p className="text-lg font-semibold text-heading">
                          {priceHelpers.formatCurrencyGBP(item.price)}
                        </p>
                        {item.category && (
                          <span className="inline-block bg-gray-100 text-gray-600 text-xs px-2 py-1 rounded-full mt-2">
                            {item.category}
                          </span>
                        )}
                      </div>

                      {/* Add to Cart Controls */}
                      <div className="flex items-center justify-between">
                        {cartQuantity > 0 ? (
                          <div className="flex items-center space-x-2">
                            <button
                              onClick={() => removeFromCart(item.id)}
                              className="w-8 h-8 rounded-full bg-red-100 text-red-600 hover:bg-red-200 flex items-center justify-center"
                            >
                              -
                            </button>
                            <span className="text-sm font-medium text-charcoal w-8 text-center">
                              {cartQuantity}
                            </span>
                            <button
                              onClick={() => addToCart(item)}
                              className="w-8 h-8 rounded-full bg-green-100 text-green-600 hover:bg-green-200 flex items-center justify-center"
                            >
                              +
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => addToCart(item)}
                            className="btn-primary w-full"
                          >
                            Add to Cart
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default PublicRestaurantPage;
