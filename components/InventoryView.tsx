import React, { useState, useEffect } from 'react';
import { InventoryItem } from '../types';
import { inventoryService } from '../services/inventoryService';
import { ShoppingBag, RefreshCw, PlusCircle, Pencil, Trash2 } from 'lucide-react';
import { ProductModal } from './ProductModal';

export const InventoryView: React.FC = () => {
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [editStock, setEditStock] = useState<Record<string, number>>({}); 
  const [productToEdit, setProductToEdit] = useState<InventoryItem | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const fetchInventory = () => {
    const data = inventoryService.getAllInventory();
    setInventory(data);
  };

  useEffect(() => {
    fetchInventory();
  }, []);

  const handleStockChange = (id: string, value: string) => {
    const numValue = parseInt(value, 10);
    setEditStock(prev => ({
      ...prev,
      [id]: isNaN(numValue) ? 0 : numValue,
    }));
  };

  const handleUpdateStock = (item: InventoryItem) => {
    const newStock = editStock[item.id];
    
    if (newStock === undefined || newStock < 0) {
        alert("Please enter a valid stock level (0 or higher).");
        return;
    }

    const success = inventoryService.updateStock(item.id, newStock);

    if (success) {
      alert(`Stock for ${item.name} successfully updated to ${newStock}.`);
      fetchInventory(); 
      setEditStock(prev => {
          const newState = { ...prev };
          delete newState[item.id];
          return newState;
      });
    } else {
      alert("Failed to update stock. Product not found.");
    }
  };

  const handleOpenAdd = () => {
      setProductToEdit(null);
      setIsModalOpen(true);
  };
  
  const handleOpenEdit = (product: InventoryItem) => {
      setProductToEdit(product);
      setIsModalOpen(true);
  };

  const handleDeleteProduct = (id: string, name: string) => {
      if (window.confirm(`Are you sure you want to delete the product "${name}"? This cannot be undone.`)) {
          inventoryService.deleteProduct(id);
          fetchInventory();
          alert(`Product "${name}" deleted.`);
      }
  };

  const handleModalSave = () => {
      fetchInventory();
      setIsModalOpen(false);
  }

  const getStockStatus = (stock: number) => {
    if (stock <= 5) return 'text-red-600 bg-red-100 border-red-200';
    if (stock <= 20) return 'text-orange-600 bg-orange-100 border-orange-200';
    return 'text-green-600 bg-green-100 border-green-200';
  };

  return (
    <div className="space-y-6 animate-fade-in pb-10">
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
        <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
              <ShoppingBag className="text-indigo-600" />
              Current Product Inventory
            </h2>
            <button
                onClick={handleOpenAdd}
                className="flex items-center space-x-2 bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors shadow-sm"
            >
                <PlusCircle size={18} />
                <span>Add New Product</span>
            </button>
        </div>
        

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-gray-50 text-gray-700 uppercase">
              <tr>
                <th className="px-4 py-3">Product Name</th>
                <th className="px-4 py-3">Product ID</th>
                <th className="px-4 py-3 text-right">Stock Available</th>
                <th className="px-4 py-3 w-48">Update Stock Level</th>
                <th className="px-4 py-3 text-right">Unit</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {inventory.map((item) => (
                <tr key={item.id} className="border-b hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">{item.name}</td>
                  <td className="px-4 py-3 text-gray-500">{item.id}</td>
                  <td className="px-4 py-3 text-right">
                    <span className={`px-2 py-1 rounded-full text-xs font-semibold border ${getStockStatus(item.currentStock)}`}>
                      {item.currentStock}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <input
                      type="number"
                      min="0"
                      value={editStock[item.id] !== undefined ? editStock[item.id] : item.currentStock}
                      onChange={(e) => handleStockChange(item.id, e.target.value)}
                      className="w-full px-2 py-1 border border-gray-300 rounded-lg text-right text-sm focus:ring-indigo-500"
                    />
                  </td>
                  <td className="px-4 py-3 text-right text-gray-500">{item.unit}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end space-x-2">
                        <button
                            onClick={() => handleUpdateStock(item)}
                            disabled={editStock[item.id] === undefined || editStock[item.id] === item.currentStock}
                            className={`px-3 py-1 text-xs font-medium rounded-lg transition-colors ${
                                editStock[item.id] === undefined || editStock[item.id] === item.currentStock
                                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                : 'bg-green-600 text-white hover:bg-green-700'
                            }`}
                            title="Commit Stock Change"
                        >
                          <RefreshCw size={14} />
                        </button>
                        <button
                            onClick={() => handleOpenEdit(item)}
                            className="p-1.5 text-blue-600 hover:bg-blue-100 rounded-md transition-colors"
                            title="Edit Product Details"
                        >
                            <Pencil size={14} />
                        </button>
                        <button
                            onClick={() => handleDeleteProduct(item.id, item.name)}
                            className="p-1.5 text-red-600 hover:bg-red-100 rounded-md transition-colors"
                            title="Delete Product"
                        >
                            <Trash2 size={14} />
                        </button>
                    </div>
                  </td>
                </tr>
              ))}
              {inventory.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-4 text-center text-gray-500">No inventory items found. Click 'Add New Product' to begin.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && (
          <ProductModal 
              product={productToEdit}
              onClose={() => setIsModalOpen(false)}
              onSave={handleModalSave}
          />
      )}
    </div>
  );
};