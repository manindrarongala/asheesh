export type NavTab =
  | 'dashboard'
  | 'sellers'
  | 'purchases'
  | 'seller-payments'
  | 'inventory'
  | 'melting'
  | 'customers'
  | 'customer-orders'
  | 'customer-payments'
  | 'order-list'
  | 'reports'
  | 'settings';

export type PurchaseStatus = 'Paid' | 'Pending' | 'Partial';
export type OrderStatus = 'Pending' | 'Delivered' | 'Processing';
export type StockStatus = 'OK' | 'Low' | 'Out of Stock';
export type InventoryType = 'RAW' | 'FINISHED';

export interface PurchaseItem {
  id: number;
  material: string;
  quantityKg: number;
  rate: number;
  amount: number;
}

export interface Purchase {
  id: number;
  sellerId?: string;
  seller: string;
  items: PurchaseItem[];
  date: string;
  totalAmount: number;
  paid: number;
  due: number;
  status: PurchaseStatus;
}

export interface MeltingBatchItem {
  material: string;
  quantity: number;
}

export interface MeltingBatch {
  id: number;
  date: string;
  description: string;
  inputs: MeltingBatchItem[];
  outputs: MeltingBatchItem[];
  lossKg: number;
}

export interface InventoryItem {
  id: string;
  item: string;
  type: InventoryType;
  unit: string;
  availableStock: number;
  minThreshold: number;
  capacityKg: number;
}

export interface CustomerOrderItem {
  id: number;
  materialName: string;
  quantity: number;
  unit: 'KG' | 'PCS' | 'MT';
  rate: number;
  amount: number;
}

export interface CustomerOrder {
  id: number;
  customerId?: string;
  customer: string;
  items: CustomerOrderItem[];
  totalQuantity: number;
  date: string;
  deadline: string;
  total: number;
  paid: number;
  due: number;
  status: OrderStatus;
}

export interface Party {
  id: string;
  name: string;
  phone: string;
  location: string;
  totalTransactions: number;
  totalAmount: number;
  totalPaid: number;
  due: number;
}

export interface PaymentRecord {
  id: string;
  partyId?: string;
  partyName: string;
  date: string;
  amount: number;
  mode: 'Cash' | 'UPI' | 'Bank Transfer';
  referenceId: string;
  note: string;
}

export interface ActivityItem {
  id: string;
  title: string;
  time: string;
  category: 'Purchase' | 'Melting' | 'Order' | 'Payment';
}

export interface AppSettings {
  businessName: string;
  ownerName: string;
  ownerInitials: string;
  currency: string;
  defaultUnit: string;
  lowStockThreshold: number;
}
