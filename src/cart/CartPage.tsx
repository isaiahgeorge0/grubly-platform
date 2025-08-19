import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { addDoc, collection } from 'firebase/firestore';
import { onAuthStateChanged, User } from 'firebase/auth';
import { db, auth } from '../utils/firebase';
import { timeHelpers, priceHelpers } from '../utils/firestore';
import type { Order, OrderItem } from '../types/models';

interface CartItem {
  itemId: string;
  name: string;
  price: number;
  quantity: number;
}

interface CartData {
  restaurantId: string;
  restaurantName: string;
  items: CartItem[];
}

const CartPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [cartData, setCartData] = useState<CartData | null>(null);
  const [note, setNote] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);

  // Check authentication status
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Load cart data from localStorage
  useEffect(() => {
    loadCartData();
  }, []);

  const loadCartData = () => {
    // Find any cart in localStorage
    const cartKeys = Object.keys(localStorage).filter(key => key.startsWith('cart_'));
    
    if (cartKeys.length === 0) {
      navigate('/');
      return;
    }

    // For now, just use the first cart found
    // In a real app, you might want to handle multiple restaurant carts
    const cartKey = cartKeys[0];
    const restaurantId = cartKey.replace('cart_', '');
    
    try {
      const savedCart = localStorage.getItem(cartKey);
      if (savedCart) {
        const items: CartItem[] = JSON.parse(savedCart);
        if (items.length > 0) {
          // Get restaurant name from the first item (you might want to store this in cart data)
          setCartData({
            restaurantId,
            restaurantName: 'Restaurant', // This would come from cart data
            items
          });
        } else {
          navigate('/');
        }
      } else {
        navigate('/');
      }
    } catch (e) {
      console.error('Error parsing cart from localStorage:', e);
      navigate('/');
    }
  };

  const updateItemQuantity = (itemId: string, newQuantity: number) => {
    if (!cartData) return;

    if (newQuantity <= 0) {
      // Remove item
      const updatedItems = cartData.items.filter(item => item.itemId !== itemId);
      if (updatedItems.length === 0) {
        // Cart is empty, clear localStorage and redirect
        localStorage.removeItem(`cart_${cartData.restaurantId}`);
        navigate('/');
        return;
      }
      setCartData({ ...cartData, items: updatedItems });
      localStorage.setItem(`cart_${cartData.restaurantId}`, JSON.stringify(updatedItems));
    } else {
      // Update quantity
      const updatedItems = cartData.items.map(item =>
        item.itemId === itemId ? { ...item, quantity: newQuantity } : item
      );
      setCartData({ ...cartData, items: updatedItems });
      localStorage.setItem(`cart_${cartData.restaurantId}`, JSON.stringify(updatedItems));
    }
  };

  const removeItem = (itemId: string) => {
    updateItemQuantity(itemId, 0);
  };

  const getSubtotal = (): number => {
    if (!cartData) return 0;
    return cartData.items.reduce((total, item) => total + (item.price * item.quantity), 0);
  };

  const getTotalItems = (): number => {
    if (!cartData) return 0;
    return cartData.items.reduce((total, item) => total + item.quantity, 0);
  };

  const handlePlaceOrder = async () => {
    if (!user) {
      // Redirect to login with return path
      navigate('/login', { state: { returnTo: '/cart' } });
      return;
    }

    if (!cartData || cartData.items.length === 0) {
      return;
    }

    setLoading(true);

    try {
      // Convert cart items to order items
      const orderItems: OrderItem[] = cartData.items.map(item => ({
        itemId: item.itemId,
        name: item.name,
        qty: item.quantity,
        unitPrice: item.price
      }));

      // Calculate totals (client-side for now, would be server-side in production)
      const total = getSubtotal();

      // Create order document
      const orderData: Omit<Order, 'id' | 'createdAt' | 'updatedAt'> = {
        restaurantId: cartData.restaurantId,
        customerUid: user.uid,
        items: orderItems,
        total,
        currency: 'GBP',
        status: 'pending',
        type: 'pickup',
        note: note.trim() || undefined
      };

      const orderRef = await addDoc(collection(db, 'orders'), {
        ...orderData,
        createdAt: timeHelpers.now(),
        updatedAt: timeHelpers.now()
      });

      // Clear cart
      localStorage.removeItem(`cart_${cartData.restaurantId}`);
      
      // Redirect to order confirmation
      navigate(`/order/${orderRef.id}`);

    } catch (error) {
      console.error('Error placing order:', error);
      alert('Failed to place order. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-cream-bg text-charcoal flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-green mx-auto mb-4"></div>
          <p className="text-body">Loading...</p>
        </div>
      </div>
    );
  }

  if (!cartData || cartData.items.length === 0) {
    return (
      <div className="min-h-screen bg-cream-bg text-charcoal flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-heading-lg text-heading mb-4">Your Cart is Empty</h1>
          <p className="text-body mb-6">Add some items to your cart to get started.</p>
          <button 
            onClick={() => navigate('/')}
            className="btn-primary"
          >
            Browse Restaurants
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cream-bg text-charcoal">
      <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-heading-lg text-heading mb-2">Your Cart</h1>
          <p className="text-body text-soft-grey">
            {cartData.restaurantName} • {getTotalItems()} items
          </p>
        </div>

        {/* Cart Items */}
        <div className="card mb-8">
          <div className="p-6">
            <h2 className="text-xl font-semibold text-heading mb-6">Order Items</h2>
            
            <div className="space-y-4">
              {cartData.items.map((item) => (
                <div key={item.itemId} className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex-1">
                    <h3 className="font-medium text-heading">{item.name}</h3>
                    <p className="text-sm text-soft-grey">
                      {priceHelpers.formatCurrencyGBP(item.price)} each
                    </p>
                  </div>
                  
                  <div className="flex items-center space-x-4">
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => updateItemQuantity(item.itemId, item.quantity - 1)}
                        className="w-8 h-8 rounded-full bg-red-100 text-red-600 hover:bg-red-200 flex items-center justify-center"
                      >
                        -
                      </button>
                      <span className="text-sm font-medium text-charcoal w-8 text-center">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => updateItemQuantity(item.itemId, item.quantity + 1)}
                        className="w-8 h-8 rounded-full bg-green-100 text-green-600 hover:bg-green-200 flex items-center justify-center"
                      >
                        +
                      </button>
                    </div>
                    
                    <div className="text-right">
                      <p className="font-medium text-heading">
                        {priceHelpers.formatCurrencyGBP(item.price * item.quantity)}
                      </p>
                    </div>
                    
                    <button
                      onClick={() => removeItem(item.itemId)}
                      className="text-red-600 hover:text-red-800 ml-4"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Order Note */}
        <div className="card mb-8">
          <div className="p-6">
            <h2 className="text-xl font-semibold text-heading mb-4">Order Note</h2>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Add any special instructions or notes for your order..."
              className="input-field w-full"
              rows={3}
            />
          </div>
        </div>

        {/* Order Summary */}
        <div className="card mb-8">
          <div className="p-6">
            <h2 className="text-xl font-semibold text-heading mb-4">Order Summary</h2>
            
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-body">Subtotal ({getTotalItems()} items):</span>
                <span className="font-medium text-heading">{priceHelpers.formatCurrencyGBP(getSubtotal())}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-body">Order Type:</span>
                <span className="font-medium text-heading">Pickup</span>
              </div>
              <hr className="my-3" />
              <div className="flex justify-between text-lg font-semibold">
                <span className="text-heading">Total:</span>
                <span className="text-heading">{priceHelpers.formatCurrencyGBP(getSubtotal())}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-4">
          <button
            onClick={() => navigate('/')}
            className="btn-secondary flex-1"
          >
            Continue Shopping
          </button>
          
          <button
            onClick={handlePlaceOrder}
            disabled={loading || cartData.items.length === 0}
            className={`btn-primary flex-1 ${
              loading || cartData.items.length === 0
                ? 'opacity-50 cursor-not-allowed'
                : 'hover:bg-accent-green'
            }`}
          >
            {loading ? 'Placing Order...' : 'Place Pickup Order'}
          </button>
        </div>

        {/* Authentication Notice */}
        {!user && (
          <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-md">
            <p className="text-blue-800 text-sm text-center">
              You'll need to sign in to complete your order.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default CartPage;
