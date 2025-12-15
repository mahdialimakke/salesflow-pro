export enum BusinessType {
  MARKET = 'Market',
  RESTAURANT = 'Restaurant',
  RESTOCAFE = 'Restocafe',
  COFFEE_SHOP = 'Coffee Shop',
  SHISHA_SHOP = 'Shisha Shop'
}

export interface Sale {
  id: string;
  customerFullName: string;
  productName: string;
  businessType: BusinessType;
  feedback: string;
  status: 'Completed' | 'Rejected';
  quantity: number;
  amount: number;
  timestamp: number;
  invoiceNumber: string;
}

export interface DailyReportSummary {
  dateStr: string;
  customerCount: number;
  businessBreakdown: string;
  totalAmount: number;
  cashInHand: number;
}

export interface InventoryItem {
  id: string;
  name: string;
  currentStock: number; 
  unit: string;
  price: number;
}