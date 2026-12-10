import type {
  ActivityItem,
  AppSettings,
  CustomerOrder,
  InventoryItem,
  MeltingBatch,
  Party,
  PaymentRecord,
  Purchase,
} from '../types';

export function formatINR(amount: number): string {
  return '₹' + Math.round(amount).toLocaleString('en-IN');
}

export function getStockStatus(stock: number, minThreshold: number): 'OK' | 'Low' | 'Out of Stock' {
  if (stock <= 0) return 'Out of Stock';
  if (stock <= minThreshold) return 'Low';
  return 'OK';
}

export const INITIAL_SETTINGS: AppSettings = {
  businessName: 'Smart Scrap',
  ownerName: 'Manindra',
  ownerInitials: 'MR',
  currency: 'INR (₹)',
  defaultUnit: 'KG',
  lowStockThreshold: 50,
};

export const INITIAL_PURCHASES: Purchase[] = [];

export const INITIAL_MELTING_BATCHES: MeltingBatch[] = [];

export const INITIAL_INVENTORY: InventoryItem[] = [];

export const INITIAL_ORDERS: CustomerOrder[] = [];

export const INITIAL_SELLERS: Party[] = [];

export const INITIAL_CUSTOMERS: Party[] = [];

export const INITIAL_SELLER_PAYMENTS: PaymentRecord[] = [];

export const INITIAL_CUSTOMER_PAYMENTS: PaymentRecord[] = [];

export const INITIAL_ACTIVITIES: ActivityItem[] = [];
