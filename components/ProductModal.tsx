import React, { useState } from 'react';
import { InventoryItem } from '../types';
import { inventoryService } from '../services/inventoryService';
import { X, Save } from 'lucide-react';

interface ProductModalProps {
  product: InventoryItem | null;
  onClose: () => void;
  onSave: () => void;
}

export const ProductModal: React.FC<ProductModalProps> = ({ product, onClose, onSave }) => {
  const isEditing = !!product;
  const title = isEditing ? `Edit Product: ${product!.name}` : 'Add New Product';
  
  const [formData, setFormData] = useState({
    name: product?.name || '',
    unit: product?.unit || 'pcs',
    initialStock: product?.currentStock.toString() || '0',
    price: product?.price.toString() || '0.00',
  });
  
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const { name, unit, initialStock, price } = formData;
    const stock = parseInt(initialStock, 10);
    const itemPrice = parseFloat(price);
    
    if (!name.trim() || !unit.trim() || stock < 0 || itemPrice < 0) {
        alert("Please fill in all fields with valid data.");
        return;
    }

    if (isEditing) {
      const detailsSuccess = inventoryService.updateProductDetails(product!.id, name, unit, itemPrice);

      const stockSuccess = inventoryService.updateStock(product!.id, stock);
      
      if (detailsSuccess && stockSuccess) {
          alert(`Product "${name}" details and stock updated successfully!`);
      } else {
          alert("Failed to update product details. Check console for errors.");
      }

    } else {
      try {
        inventoryService.createProduct(name, unit, stock, itemPrice);
        alert(`New product "${name}" added with ${stock} ${unit} in stock at $${itemPrice.toFixed(2)}.`);
      } catch (error: any) {
        alert(error.message); 
        return; 
      }
    }

    onSave(); 
    setTimeout(onClose, 50); 
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-lg overflow-hidden">
        <div className="flex justify-between items-center p-4 border-b">
          <h2 className="text-xl font-semibold text-gray-800">{title}</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-red-500 transition-colors">
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Product Name</label>
            <input 
              required
              name="name"
              type="text" 
              value={formData.name}
              onChange={handleInputChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              placeholder="e.g. Premium Widget Set"
            />
            {isEditing && (
              <p className="text-xs text-red-500 mt-1">
                ⚠️ **Warning:** Changing the name of an existing product may break links to past sales records that rely on the old name.
              </p>
            )}
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Unit</label>
              <input 
                required
                name="unit"
                type="text" 
                value={formData.unit}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                placeholder="pcs, units, boxes"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Price ($)</label>
              <input 
                required
                name="price"
                type="number" 
                min="0"
                step="0.01"
                value={formData.price}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                placeholder="0.00"
              />
            </div>
          
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Current/Initial Stock</label>
              <input 
                required
                name="initialStock"
                type="number" 
                min="0"
                value={formData.initialStock}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              />
            </div>
          </div>
          
          <div className="flex justify-end pt-4 space-x-3">
            <button onClick={onClose} type="button" className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-100">
              Cancel
            </button>
            <button type="submit" className="flex items-center space-x-2 px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700">
              <Save size={18} />
              <span>{isEditing ? 'Save Changes' : 'Add Product'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};