import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../utils/firebase';
import { priceHelpers, timeHelpers } from '../utils/firestore';
import type { Order } from '../types/models';

const OrderConfirmation: React.FC = () => {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    if (orderId) {
      loadOrder(orderId);
    }
  }, [orderId]);

  const loadOrder = async (id: string) => {
    try {
      setLoading(true);
      setError('');

      const orderDoc = await getDoc(doc(db, 'orders', id));
      
      if (!orderDoc.exists()) {
        setError('Order not found');
        setLoading(false);
        return;
      }

      const orderData = { id: orderDoc.id, ...orderDoc.data() } as Order;
      setOrder(orderData);

    } catch (error) {
      console.error('Error loading order:', error);
      setError('Failed to load order details');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-cream-bg text-charcoal flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-green mx-auto mb-4"></div>
          <p className="text-body">Loading order details...</p>
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-screen bg-cream-bg text-charcoal flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-heading-lg text-heading mb-4">Order Not Found</h1>
          <p className="text-body mb-6">{error || 'The order you\'re looking for doesn\'t exist.'}</p>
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
      <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        {/* Success Header */}
        <div className="text-center mb-8">
          <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-green-100 mb-4">
            <svg className="h-8 w-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h1 className="text-heading-lg text-heading mb-2">Order Confirmed!</h1>
          <p className="text-body text-soft-grey">
            Your order has been successfully placed. We'll notify you when it's ready for pickup.
          </p>
        </div>

        {/* Order Details */}
        <div className="card mb-8">
          <div className="p-6">
            <h2 className="text-xl font-semibold text-heading mb-6">Order Details</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <div>
                <h3 className="font-medium text-heading mb-2">Order Information</h3>
                <div className="space-y-2 text-sm">
                  <div><span className="font-medium">Order ID:</span> {order.id}</div>
                  <div><span className="font-medium">Status:</span> 
                    <span className={`ml-2 px-2 py-1 text-xs font-semibold rounded-full ${
                      order.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                      order.status === 'accepted' ? 'bg-blue-100 text-blue-800' :
                      order.status === 'preparing' ? 'bg-orange-100 text-orange-800' :
                      order.status === 'ready' ? 'bg-green-100 text-green-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                    </span>
                  </div>
                  <div><span className="font-medium">Type:</span> {order.type}</div>
                  <div><span className="font-medium">Placed:</span> {timeHelpers.formatForDisplay(order.createdAt)}</div>
                </div>
              </div>
              
              <div>
                <h3 className="font-medium text-heading mb-2">Order Summary</h3>
                <div className="space-y-2 text-sm">
                  <div><span className="font-medium">Total Items:</span> {order.items.length}</div>
                  <div><span className="font-medium">Currency:</span> {order.currency}</div>
                  <div><span className="font-medium">Total Amount:</span> 
                    <span className="font-semibold text-lg ml-2">{priceHelpers.formatCurrencyGBP(order.total)}</span>
                  </div>
                </div>
              </div>
            </div>

            {order.note && (
              <div className="mb-6">
                <h3 className="font-medium text-heading mb-2">Special Instructions</h3>
                <p className="text-body bg-gray-50 p-3 rounded-md">{order.note}</p>
              </div>
            )}
          </div>
        </div>

        {/* Order Items */}
        <div className="card mb-8">
          <div className="p-6">
            <h2 className="text-xl font-semibold text-heading mb-6">Order Items</h2>
            
            <div className="space-y-4">
              {order.items.map((item, index) => (
                <div key={index} className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex-1">
                    <h3 className="font-medium text-heading">{item.name}</h3>
                    <p className="text-sm text-soft-grey">
                      {priceHelpers.formatCurrencyGBP(item.unitPrice)} each
                    </p>
                  </div>
                  
                  <div className="text-right">
                    <div className="text-sm text-soft-grey">
                      Qty: {item.qty}
                    </div>
                    <div className="font-medium text-heading">
                      {priceHelpers.formatCurrencyGBP(item.unitPrice * item.qty)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Next Steps */}
        <div className="card mb-8">
          <div className="p-6">
            <h2 className="text-xl font-semibold text-heading mb-4">What Happens Next?</h2>
            
            <div className="space-y-4">
              <div className="flex items-start space-x-3">
                <div className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-sm font-medium">
                  1
                </div>
                <div>
                  <h3 className="font-medium text-heading">Order Received</h3>
                  <p className="text-sm text-soft-grey">We've received your order and are preparing it.</p>
                </div>
              </div>
              
              <div className="flex items-start space-x-3">
                <div className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-sm font-medium">
                  2
                </div>
                <div>
                  <h3 className="font-medium text-heading">Preparation</h3>
                  <p className="text-sm text-soft-grey">Our kitchen is preparing your order with care.</p>
                </div>
              </div>
              
              <div className="flex items-start space-x-3">
                <div className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-sm font-medium">
                  3
                </div>
                <div>
                  <h3 className="font-medium text-heading">Ready for Pickup</h3>
                  <p className="text-sm text-soft-grey">We'll notify you when your order is ready for pickup.</p>
                </div>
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
            Browse More Restaurants
          </button>
          
          <button
            onClick={() => navigate('/customer')}
            className="btn-primary flex-1"
          >
            View My Orders
          </button>
        </div>
      </div>
    </div>
  );
};

export default OrderConfirmation;
