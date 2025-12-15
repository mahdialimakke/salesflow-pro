// services/inventoryService.ts (FINALIZED, Build Fix Applied)

import { InventoryItem } from '../types'; 

// --- Persistence Setup ---
const INVENTORY_STORAGE_KEY = 'sales_app_inventory_v1';

/**
 * Loads inventory data from localStorage or initializes it with mock data if not found.
 */
const getInventoryFromStorage = (): InventoryItem[] => {
    const data = localStorage.getItem(INVENTORY_STORAGE_KEY);
    if (data) {
        return JSON.parse(data);
    }
    
    // Initialize with mock data on first run
    const initialInventory: InventoryItem[] = [
        { id: 'PROD_WIDGET', name: 'Premium Widget Set', currentStock: 25, unit: 'sets', price: 49.99 }, // <-- ADD PRICE
        { id: 'PROD_GAUGE', name: 'Digital Gauge', currentStock: 8, unit: 'units', price: 129.00 }, // <-- ADD PRICE
        { id: 'PROD_CABLE', name: 'Bulk Cable Reel', currentStock: 150, unit: 'reels', price: 0.75 }, // <-- ADD PRICE
        { id: 'PROD_TOOL', name: 'Pro Tool Kit', currentStock: 2, unit: 'kits', price: 250.50 }, // <-- ADD PRICE
    ];
    saveInventoryToStorage(initialInventory);
    return initialInventory;
};

/**
 * Saves the entire inventory array back to localStorage.
 */
const saveInventoryToStorage = (inventory: InventoryItem[]): void => {
    localStorage.setItem(INVENTORY_STORAGE_KEY, JSON.stringify(inventory));
};

// --- Helper Functions ---

const getItemByName = (name: string, inventory: InventoryItem[]): InventoryItem | undefined => {
  return inventory.find(item => item.name.toLowerCase().trim() === name.toLowerCase().trim());
};

// NOTE: getItemById function removed to fix the build error, as it was unused.

export const inventoryService = {
  
  getAllInventory: (): InventoryItem[] => {
    return getInventoryFromStorage(); 
  },
  
  // --- CORE SALES LOGIC (checks and deduction) ---

  checkStock: (productName: string, requestedQuantity: number): { item: InventoryItem | null, isAvailable: boolean } => {
    const inventory = getInventoryFromStorage();
    const item = getItemByName(productName, inventory);

    if (!item) { return { item: null, isAvailable: false }; }
    const isAvailable = item.currentStock >= requestedQuantity;
    return { item, isAvailable };
  },

  deductStock: (productName: string, quantity: number): boolean => {
    const inventory = getInventoryFromStorage();
    const itemIndex = inventory.findIndex(item => item.name.toLowerCase().trim() === productName.toLowerCase().trim());

    if (itemIndex !== -1 && inventory[itemIndex].currentStock >= quantity) {
      inventory[itemIndex].currentStock -= quantity;
      saveInventoryToStorage(inventory); // PERSIST CHANGE
      return true;
    }
    return false;
  },

  // --- CRUD MANAGEMENT LOGIC ---

  createProduct: (name: string, unit: string, initialStock: number, price: number): InventoryItem => {
      const inventory = getInventoryFromStorage();
      const newProduct: InventoryItem = {
          id: `PROD_${Math.random().toString(36).substring(2, 9).toUpperCase()}`,
          name: name,
          unit: unit,
          currentStock: initialStock,
          price: price
      };
      // Check for name collision before creating
      if (getItemByName(name, inventory)) {
          throw new Error(`Product name "${name}" already exists.`);
      }
      inventory.push(newProduct);
      saveInventoryToStorage(inventory); // PERSIST NEW ITEM
      return newProduct;
  },
  
  updateProductDetails: (id: string, name: string, unit: string, price: number): boolean => {
      const inventory = getInventoryFromStorage();
      const itemIndex = inventory.findIndex(item => item.id === id);

      if (itemIndex !== -1) {
          // Note: We intentionally avoid checking for name collision here, as ProductModal prevents editing the name.
          // If the form allowed name edits, we would need to check if the new name is unique among other IDs.
          inventory[itemIndex].name = name;
          inventory[itemIndex].unit = unit;
          inventory[itemIndex].price = price;
          saveInventoryToStorage(inventory); // PERSIST DETAIL CHANGE
          return true;
      }
      return false;
  },

  updateStock: (productId: string, newStockLevel: number): boolean => {
      const inventory = getInventoryFromStorage();
      const itemIndex = inventory.findIndex(item => item.id === productId);
      
      if (itemIndex !== -1) {
          inventory[itemIndex].currentStock = newStockLevel;
          saveInventoryToStorage(inventory); // PERSIST STOCK CHANGE
          return true;
      }
      return false;
  },

  deleteProduct: (id: string): boolean => {
      let inventory = getInventoryFromStorage();
      const initialLength = inventory.length;
      inventory = inventory.filter(item => item.id !== id);
      
      if (inventory.length < initialLength) {
          saveInventoryToStorage(inventory); // PERSIST DELETION
          return true;
      }
      return false;
  }
};