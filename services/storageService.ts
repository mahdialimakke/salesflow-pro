import { Sale } from '../types';

const STORAGE_KEY = 'sales_app_db_v1';
const API_KEY_STORAGE_KEY = 'market_analysis_api_key';

export const getSales = (): Sale[] => {
  const data = localStorage.getItem(STORAGE_KEY);
  return data ? JSON.parse(data) : [];
};

export const saveSale = (sale: Sale): void => {
  const currentSales = getSales();
  const updatedSales = [sale, ...currentSales];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedSales));
};

export const updateSale = (updatedSale: Sale): void => {
  const sales = getSales();
  const index = sales.findIndex(s => s.id === updatedSale.id);
  if (index !== -1) {
    sales[index] = updatedSale;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sales));
  }
};

export const deleteSale = (id: string): void => {
  const sales = getSales();
  const filteredSales = sales.filter(s => s.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(filteredSales));
};

export const deleteDatabase = (): void => {
  localStorage.removeItem(STORAGE_KEY);
};

export const getNextInvoiceNumber = (): string => {
  const sales = getSales();
  const count = sales.length + 1;
  return `INV-${new Date().getFullYear()}-${count.toString().padStart(5, '0')}`;
};

// Database Management Features
export const exportDatabase = (): string => {
  return localStorage.getItem(STORAGE_KEY) || '[]';
};

export const importDatabase = (jsonString: string): boolean => {
  try {
    const parsed = JSON.parse(jsonString);
    // Basic validation to ensure it's an array
    if (Array.isArray(parsed)) {
      localStorage.setItem(STORAGE_KEY, jsonString);
      return true;
    }
    return false;
  } catch (e) {
    console.error("Invalid database file", e);
    return false;
  }
};

// API Key Management
export const getApiKey = (): string | null => {
  return localStorage.getItem(API_KEY_STORAGE_KEY);
};

export const saveApiKey = (key: string): void => {
  localStorage.setItem(API_KEY_STORAGE_KEY, key);
};

export const removeApiKey = (): void => {
  localStorage.removeItem(API_KEY_STORAGE_KEY);
};