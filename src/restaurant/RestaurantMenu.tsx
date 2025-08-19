import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  collection, 
  query, 
  where, 
  getDocs, 
  addDoc, 
  updateDoc, 
  deleteDoc,
  orderBy 
} from 'firebase/firestore';
import { db } from '../utils/firebase';
import { docRefs, timeHelpers, priceHelpers } from '../utils/firestore';
import type { MenuItem, Restaurant } from '../types/models';

interface MenuItemFormData {
  name: string;
  description: string;
  price: number;
  category: string;
  isAvailable: boolean;
  sortOrder: number;
}

const RestaurantMenu: React.FC = () => {
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [showAddForm, setShowAddForm] = useState<boolean>(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [formData, setFormData] = useState<MenuItemFormData>({
    name: '',
    description: '',
    price: 0,
    category: '',
    isAvailable: true,
    sortOrder: 0
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const navigate = useNavigate();

  // Load restaurant and menu items
  useEffect(() => {
    loadRestaurantAndMenu();
  }, []);

  const loadRestaurantAndMenu = async () => {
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
        setMessage('No restaurant found for current user');
        return;
      }
      
      const restaurantDoc = restaurantSnapshot.docs[0];
      const restaurantData = { id: restaurantDoc.id, ...restaurantDoc.data() } as Restaurant;
      setRestaurant(restaurantData);
      
      // Load menu items
      const menuQuery = query(
        collection(db, 'restaurants', restaurantData.id, 'menu'),
        orderBy('sortOrder', 'asc')
      );
      const menuSnapshot = await getDocs(menuQuery);
      
      const items = menuSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as MenuItem[];
      
      setMenuItems(items);
      
    } catch (error) {
      console.error('Error loading restaurant and menu:', error);
      setMessage('Failed to load menu data');
    } finally {
      setLoading(false);
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};
    
    if (!formData.name.trim()) {
      newErrors.name = 'Name is required';
    }
    
    if (formData.price < 0) {
      newErrors.price = 'Price must be 0 or greater';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm() || !restaurant) return;
    
    try {
      if (editingItem) {
        // Update existing item
        const updateData = {
          ...formData,
          updatedAt: timeHelpers.now()
        };
        
        await updateDoc(docRefs.menuItemDoc(restaurant.id, editingItem.id), updateData);
        
        setMenuItems(prev => prev.map(item => 
          item.id === editingItem.id 
            ? { ...item, ...updateData }
            : item
        ));
        
        setMessage('Menu item updated successfully');
      } else {
        // Add new item
        const newItem: Omit<MenuItem, 'id' | 'createdAt'> = {
          restaurantId: restaurant.id,
          ...formData,
          currency: 'GBP',
          imageUrl: undefined
        };
        
        const docRef = await addDoc(
          collection(db, 'restaurants', restaurant.id, 'menu'),
          {
            ...newItem,
            createdAt: timeHelpers.now()
          }
        );
        
        const newMenuItem: MenuItem = {
          id: docRef.id,
          ...newItem,
          createdAt: timeHelpers.now()
        };
        
        setMenuItems(prev => [...prev, newMenuItem]);
        setMessage('Menu item added successfully');
      }
      
      resetForm();
      
    } catch (error) {
      console.error('Error saving menu item:', error);
      setMessage('Failed to save menu item');
    }
  };

  const handleEdit = (item: MenuItem) => {
    setEditingItem(item);
    setFormData({
      name: item.name,
      description: item.description || '',
      price: item.price,
      category: item.category || '',
      isAvailable: item.isAvailable,
      sortOrder: item.sortOrder || 0
    });
    setShowAddForm(true);
  };

  const handleDelete = async (itemId: string) => {
    if (!restaurant || !confirm('Are you sure you want to delete this menu item?')) return;
    
    try {
      await deleteDoc(docRefs.menuItemDoc(restaurant.id, itemId));
      setMenuItems(prev => prev.filter(item => item.id !== itemId));
      setMessage('Menu item deleted successfully');
    } catch (error) {
      console.error('Error deleting menu item:', error);
      setMessage('Failed to delete menu item');
    }
  };

  const toggleAvailability = async (item: MenuItem) => {
    if (!restaurant) return;
    
    try {
      const newAvailability = !item.isAvailable;
      await updateDoc(docRefs.menuItemDoc(restaurant.id, item.id), {
        isAvailable: newAvailability
      });
      
      setMenuItems(prev => prev.map(menuItem => 
        menuItem.id === item.id 
          ? { ...menuItem, isAvailable: newAvailability }
          : menuItem
      ));
      
      setMessage(`Item ${newAvailability ? 'enabled' : 'disabled'}`);
    } catch (error) {
      console.error('Error toggling availability:', error);
      setMessage('Failed to update availability');
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      price: 0,
      category: '',
      isAvailable: true,
      sortOrder: 0
    });
    setEditingItem(null);
    setShowAddForm(false);
    setErrors({});
  };

  const [message, setMessage] = useState<string>('');

  if (loading) {
    return (
      <div className="min-h-screen bg-cream-bg text-charcoal flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-green mx-auto mb-4"></div>
          <p className="text-body">Loading menu...</p>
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
              {restaurant.name} - Menu Management
            </h1>
            <p className="text-body text-soft-grey">
              Manage your restaurant's menu items
            </p>
          </div>
          
          <div className="mt-4 sm:mt-0">
            <button
              onClick={() => setShowAddForm(true)}
              className="btn-primary"
            >
              Add Menu Item
            </button>
          </div>
        </div>

        {/* Message Display */}
        {message && (
          <div className="card bg-blue-50 border border-blue-200 text-blue-600 mb-6">
            <div className="p-4 text-center">
              {message}
            </div>
          </div>
        )}

        {/* Add/Edit Form */}
        {showAddForm && (
          <div className="card mb-8">
            <div className="p-6">
              <h2 className="text-xl font-semibold text-heading mb-4">
                {editingItem ? 'Edit Menu Item' : 'Add New Menu Item'}
              </h2>
              
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-charcoal mb-2">
                      Name *
                    </label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className={`input-field ${errors.name ? 'border-red-300' : ''}`}
                      placeholder="Item name"
                    />
                    {errors.name && (
                      <p className="text-red-600 text-sm mt-1">{errors.name}</p>
                    )}
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-charcoal mb-2">
                      Price (GBP) *
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.price}
                      onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) || 0 })}
                      className={`input-field ${errors.price ? 'border-red-300' : ''}`}
                      placeholder="0.00"
                    />
                    {errors.price && (
                      <p className="text-red-600 text-sm mt-1">{errors.price}</p>
                    )}
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-charcoal mb-2">
                    Description
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="input-field"
                    rows={3}
                    placeholder="Item description"
                  />
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-charcoal mb-2">
                      Category
                    </label>
                    <input
                      type="text"
                      value={formData.category}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                      className="input-field"
                      placeholder="e.g., Burgers, Sides"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-charcoal mb-2">
                      Sort Order
                    </label>
                    <input
                      type="number"
                      value={formData.sortOrder}
                      onChange={(e) => setFormData({ ...formData, sortOrder: parseInt(e.target.value) || 0 })}
                      className="input-field"
                      placeholder="0"
                    />
                  </div>
                  
                  <div className="flex items-center">
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={formData.isAvailable}
                        onChange={(e) => setFormData({ ...formData, isAvailable: e.target.checked })}
                        className="rounded border-gray-300 text-primary-green focus:ring-primary-green"
                      />
                      <span className="ml-2 text-sm text-charcoal">Available</span>
                    </label>
                  </div>
                </div>
                
                <div className="flex space-x-3">
                  <button type="submit" className="btn-primary">
                    {editingItem ? 'Update Item' : 'Add Item'}
                  </button>
                  <button
                    type="button"
                    onClick={resetForm}
                    className="btn-secondary"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Menu Items List */}
        <div className="card">
          <div className="p-6">
            <h2 className="text-xl font-semibold text-heading mb-6">
              Menu Items ({menuItems.length})
            </h2>
            
            {menuItems.length === 0 ? (
              <div className="text-center py-8 text-soft-grey">
                <p className="text-body">No menu items yet. Add your first item to get started!</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Item
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Category
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Price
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
                    {menuItems.map((item) => (
                      <tr key={item.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div>
                            <div className="text-sm font-medium text-gray-900">{item.name}</div>
                            {item.description && (
                              <div className="text-sm text-gray-500">{item.description}</div>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="text-sm text-gray-900">{item.category || '-'}</span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="text-sm font-medium text-gray-900">
                            {priceHelpers.formatCurrencyGBP(item.price)}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <button
                            onClick={() => toggleAvailability(item)}
                            className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                              item.isAvailable
                                ? 'bg-green-100 text-green-800'
                                : 'bg-red-100 text-red-800'
                            }`}
                          >
                            {item.isAvailable ? 'Available' : 'Unavailable'}
                          </button>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <div className="flex space-x-2">
                            <button
                              onClick={() => handleEdit(item)}
                              className="text-primary-green hover:text-accent-green"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => handleDelete(item.id)}
                              className="text-red-600 hover:text-red-900"
                            >
                              Delete
                            </button>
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
    </div>
  );
};

export default RestaurantMenu;
