import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { collection, query, where, orderBy, onSnapshot, updateDoc, doc, getDocs } from 'firebase/firestore';
import { db } from '../utils/firebase';
import { docRefs, timeHelpers, priceHelpers } from '../utils/firestore';
import type { Order, Restaurant } from '../types/models';

interface OrderWithCustomer extends Order {
  customerEmail?: string;
}

const RestaurantOrders: React.FC = () => {
  const [orders, setOrders] = useState<OrderWithCustomer[]>([]);
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [pendingCount, setPendingCount] = useState<number>(0);
  const [showCancelDialog, setShowCancelDialog] = useState<{ orderId: string; orderNumber: string } | null>(null);
  const [showCompleteDialog, setShowCompleteDialog] = useState<{ orderId: string; orderNumber: string } | null>(null);
  const [updatingOrder, setUpdatingOrder] = useState<string | null>(null);
  const navigate = useNavigate();

  // Load restaurant and set up live orders listener
  useEffect(() => {
    loadRestaurantAndOrders();
  }, []);

  const loadRestaurantAndOrders = async () => {
    try {
      setLoading(true);
      
      // Get current user's restaurant (assuming one per owner)
      const currentUserUid = 'current-user-uid'; // This would come from auth context
      const restaurantsQuery = query(
        collection(db, 'restaurants'),
        where('ownerUid', '==', currentUserUid)
      );
      const restaurantSnapshot = await getDocs(restaurantsQuery);
      
      if (restaurantSnapshot.empty) {
        setLoading(false);
        return;
      }
      
      const restaurantDoc = restaurantSnapshot.docs[0];
      const restaurantData = { id: restaurantDoc.id, ...restaurantDoc.data() } as Restaurant;
      setRestaurant(restaurantData);
      
      // Set up live listener for today's orders
      setupOrdersListener(restaurantData.id);
      
    } catch (error) {
      console.error('Error loading restaurant:', error);
      setLoading(false);
    }
  };

  const setupOrdersListener = (restaurantId: string) => {
    // Get today's start and end timestamps
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    const todayStart = timeHelpers.fromDate(today);
    const todayEnd = timeHelpers.fromDate(tomorrow);
    
    // Query for today's orders
    const ordersQuery = query(
      collection(db, 'orders'),
      where('restaurantId', '==', restaurantId),
      where('createdAt', '>=', todayStart),
      where('createdAt', '<', todayEnd),
      orderBy('createdAt', 'desc')
    );
    
    // Set up real-time listener
    const unsubscribe = onSnapshot(ordersQuery, (snapshot) => {
      const ordersData: OrderWithCustomer[] = [];
      let pendingCount = 0;
      
      snapshot.forEach((doc) => {
        const orderData = { id: doc.id, ...doc.data() } as OrderWithCustomer;
        
        // Count pending orders for badge
        if (orderData.status === 'pending') {
          pendingCount++;
        }
        
        ordersData.push(orderData);
      });
      
      setOrders(ordersData);
      setPendingCount(pendingCount);
      setLoading(false);
    }, (error) => {
      console.error('Error listening to orders:', error);
      setLoading(false);
    });
    
    // Cleanup function
    return () => unsubscribe();
  };

  const updateOrderStatus = async (orderId: string, newStatus: Order['status']) => {
    if (!restaurant) return;
    
    setUpdatingOrder(orderId);
    
    try {
      await updateDoc(docRefs.orderDoc(orderId), {
        status: newStatus,
        updatedAt: timeHelpers.now()
      });
      
      // Show success message (orders will update automatically via onSnapshot)
      console.log(`Order ${orderId} status updated to ${newStatus}`);
      
    } catch (error) {
      console.error('Error updating order status:', error);
      alert('Failed to update order status. Please try again.');
    } finally {
      setUpdatingOrder(null);
    }
  };

  const handleCancelOrder = async () => {
    if (!showCancelDialog) return;
    
    await updateOrderStatus(showCancelDialog.orderId, 'cancelled');
    setShowCancelDialog(null);
  };

  const handleCompleteOrder = async () => {
    if (!showCompleteDialog) return;
    
    await updateOrderStatus(showCompleteDialog.orderId, 'completed');
    setShowCompleteDialog(null);
  };

  const getStatusColor = (status: Order['status']): string => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'accepted':
        return 'bg-blue-100 text-blue-800';
      case 'preparing':
        return 'bg-orange-100 text-orange-800';
      case 'ready':
        return 'bg-green-100 text-green-800';
      case 'completed':
        return 'bg-gray-100 text-gray-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusActions = (order: OrderWithCustomer) => {
    const actions = [];
    
    switch (order.status) {
      case 'pending':
        actions.push(
          <button
            key="accept"
            onClick={() => updateOrderStatus(order.id, 'accepted')}
            disabled={updatingOrder === order.id}
            className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded text-sm disabled:opacity-50"
          >
            Accept
          </button>
        );
        break;
        
      case 'accepted':
        actions.push(
          <button
            key="preparing"
            onClick={() => updateOrderStatus(order.id, 'preparing')}
            disabled={updatingOrder === order.id}
            className="bg-orange-600 hover:bg-orange-700 text-white px-3 py-1 rounded text-sm disabled:opacity-50"
          >
            Start Preparing
          </button>
        );
        break;
        
      case 'preparing':
        actions.push(
          <button
            key="ready"
            onClick={() => updateOrderStatus(order.id, 'ready')}
            disabled={updatingOrder === order.id}
            className="bg-green-600 hover:bg-green-700 text-white px-3 py-1 rounded text-sm disabled:opacity-50"
          >
            Mark Ready
          </button>
        );
        break;
        
      case 'ready':
        actions.push(
          <button
            key="complete"
            onClick={() => setShowCompleteDialog({ orderId: order.id, orderNumber: order.id })}
            disabled={updatingOrder === order.id}
            className="bg-gray-600 hover:bg-gray-700 text-white px-3 py-1 rounded text-sm disabled:opacity-50"
          >
            Complete
          </button>
        );
        break;
    }
    
    // Add cancel button for non-completed orders
    if (order.status !== 'completed' && order.status !== 'cancelled') {
      actions.push(
        <button
          key="cancel"
          onClick={() => setShowCancelDialog({ orderId: order.id, orderNumber: order.id })}
          disabled={updatingOrder === order.id}
          className="bg-red-600 hover:bg-red-700 text-white px-3 py-1 rounded text-sm disabled:opacity-50"
        >
          Cancel
        </button>
      );
    }
    
    return actions;
  };

  const maskEmail = (email: string): string => {
    const [localPart, domain] = email.split('@');
    if (localPart.length <= 3) return email;
    return `${localPart.substring(0, 3)}***@${domain}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-cream-bg text-charcoal flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-green mx-auto mb-4"></div>
          <p className="text-body">Loading orders...</p>
        </div>
      </div>
    );
  }

  if (!restaurant) {
    return (
      <div className="min-h-screen bg-cream-bg text-charcoal flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-heading-lg text-heading mb-4">Restaurant Not Found</h1>
          <p className="text-body mb-6">No restaurant found for the current user.</p>
          <button 
            onClick={() => navigate('/restaurant')}
            className="btn-primary"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cream-bg text-charcoal">
      <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-8">
          <div>
            <h1 className="text-heading-lg text-heading mb-2">
              {restaurant.name} - Today's Orders
            </h1>
            <p className="text-body text-soft-grey">
              Manage and track today's orders in real-time
            </p>
          </div>
          
          {/* New Orders Badge */}
          {pendingCount > 0 && (
            <div className="mt-4 sm:mt-0">
              <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-red-100 text-red-800">
                <span className="w-2 h-2 bg-red-400 rounded-full mr-2 animate-pulse"></span>
                {pendingCount} New Order{pendingCount !== 1 ? 's' : ''}
              </span>
            </div>
          )}
        </div>

        {/* Orders List */}
        <div className="card">
          <div className="p-6">
            {orders.length === 0 ? (
              <div className="text-center py-8 text-soft-grey">
                <p className="text-body">No orders for today yet.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Order
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Customer
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Items
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Total
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Status
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {orders.map((order) => (
                      <tr key={order.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-medium text-gray-900">
                            #{order.id.substring(0, 8)}
                          </div>
                          <div className="text-sm text-gray-500">
                            {timeHelpers.formatForDisplay(order.createdAt)}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">
                            {order.customerEmail ? maskEmail(order.customerEmail) : 'Customer'}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">
                            {order.items.length} item{order.items.length !== 1 ? 's' : ''}
                          </div>
                          <div className="text-sm text-gray-500">
                            {order.items.map(item => item.name).join(', ')}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-medium text-gray-900">
                            {priceHelpers.formatCurrencyGBP(order.total)}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(order.status)}`}>
                            {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <div className="flex flex-wrap gap-2">
                            {getStatusActions(order)}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Cancel Order Confirmation Dialog */}
      {showCancelDialog && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3 text-center">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Cancel Order</h3>
              <p className="text-sm text-gray-500 mb-6">
                Are you sure you want to cancel order #{showCancelDialog.orderNumber}? This action cannot be undone.
              </p>
              <div className="flex space-x-3">
                <button
                  onClick={() => setShowCancelDialog(null)}
                  className="btn-secondary flex-1"
                >
                  No, Keep Order
                </button>
                <button
                  onClick={handleCancelOrder}
                  className="btn-primary flex-1 bg-red-600 hover:bg-red-700"
                >
                  Yes, Cancel Order
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Complete Order Confirmation Dialog */}
      {showCompleteDialog && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3 text-center">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Complete Order</h3>
              <p className="text-sm text-gray-500 mb-6">
                Mark order #{showCompleteDialog.orderNumber} as completed? This will finalize the order.
              </p>
              <div className="flex space-x-3">
                <button
                  onClick={() => setShowCompleteDialog(null)}
                  className="btn-secondary flex-1"
                >
                  Not Yet
                </button>
                <button
                  onClick={handleCompleteOrder}
                  className="btn-primary flex-1"
                >
                  Yes, Complete
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RestaurantOrders;
