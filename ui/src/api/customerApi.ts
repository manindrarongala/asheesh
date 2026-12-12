const API_URL = "https://asheesh-3.onrender.com";
const API_BASE = `${API_URL}/api`;

export interface ApiCustomer {
  customer_id: number;
  customer_name: string;
  phone: string;
  address: string | null;
}

export interface ApiCustomerOrderItem {
  order_item_id: number;
  order_id: number;
  material_name: string;
  quantity: string | number;
  unit: 'KG' | 'PCS' | 'MT';
  rate: string | number;
  amount: string | number;
}

export interface ApiCustomerPayment {
  payment_id: number;
  order_id: number;
  payment_date: string;
  payment_method: 'Cash' | 'UPI' | 'Bank Transfer';
  amount: string | number;
}

export interface ApiCustomerOrder {
  order_id: number;
  customer_id: number;
  order_date: string;
  deadline_date: string;
  order_status: 'Pending' | 'Processing' | 'Delivered';
  total_quantity: string | number;
  total_amount: string | number;
  paid_amount: string | number;
  due_amount: string | number;
  items: ApiCustomerOrderItem[];
  payments: ApiCustomerPayment[];
}

export interface ApiSeller {
  seller_id: number;
  seller_name: string;
  phone_number: string;
  location: string | null;
}

export interface ApiItem {
  item_id: number;
  item_name: string;
  item_type: 'RAW' | 'FINISHED';
  unit: string;
  current_stock: string | number;
}

export interface ApiPurchaseItem {
  purchase_item_id: number;
  purchase_id: number;
  item_id: number;
  quantity: string | number;
  rate: string | number;
  amount: string | number;
}

export interface ApiPurchasePayment {
  payment_id: number;
  purchase_id: number;
  payment_date: string;
  paid_amount: string | number;
}

export interface ApiPurchase {
  purchase_id: number;
  seller_id: number;
  purchase_date: string;
  total_amount: string | number;
  items: ApiPurchaseItem[];
  payments: ApiPurchasePayment[];
}

export interface ApiMeltingInput {
  input_id: number;
  batch_id: number;
  item_id: number;
  quantity_used: string | number;
}

export interface ApiMeltingOutput {
  output_id: number;
  batch_id: number;
  item_id: number;
  quantity_produced: string | number;
}

export interface ApiMeltingBatch {
  batch_id: number;
  melting_date: string;
  description: string | null;
  inputs: ApiMeltingInput[];
  outputs: ApiMeltingOutput[];
}

export interface ApiUser {
  user_id: number;
  name: string;
  email: string;
  phone: string | null;
  role: string;
  is_active: boolean;
  created_at: string;
}

export interface ApiAuthResponse {
  access_token: string;
  token_type: string;
  user: ApiUser;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token = localStorage.getItem('access_token');
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers ?? {}),
    },
    ...init,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.detail || `Request failed (${res.status})`);
  }
  return res.json() as Promise<T>;
}

export const customerApi = {
  // Authentication (Argon2id + Admin/Accountant check)
  register: (payload: {
    name: string;
    email: string;
    phone: string;
    password: string;
    role?: 'ADMIN' | 'ACCOUNTANT';
  }) =>
    request<ApiAuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  login: (payload: { identifier: string; password: string }) =>
    request<ApiAuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getMe: (token: string) =>
    request<ApiUser>('/auth/me', {
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    }),
  clearAccountants: (token: string) =>
    request<{ deleted_count: number }>('/auth/accountants', {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    }),

  // Customers
  listCustomers: (search?: string) =>
    request<ApiCustomer[]>(
      search ? `/customers?search=${encodeURIComponent(search)}` : '/customers'
    ),
  createCustomer: (payload: { customer_name: string; phone: string; address?: string }) =>
    request<ApiCustomer>('/customers', { method: 'POST', body: JSON.stringify(payload) }),
  updateCustomer: (
    customerId: number,
    payload: { customer_name?: string; phone?: string; address?: string }
  ) =>
    request<ApiCustomer>(`/customers/${customerId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteCustomer: (customerId: number) =>
    request<{ deleted: boolean; customer_id: number }>(`/customers/${customerId}`, {
      method: 'DELETE',
    }),

  // Customer Orders & Payments
  listOrders: () => request<ApiCustomerOrder[]>('/customer-orders'),
  createOrder: (payload: {
    customer_id: number;
    order_date: string;
    deadline_date: string;
    order_status?: 'Pending' | 'Processing' | 'Delivered';
    paid_amount: number;
    payment_method: 'Cash' | 'UPI' | 'Bank Transfer';
    items: Array<{
      material_name: string;
      quantity: number;
      unit: 'KG' | 'PCS' | 'MT';
      rate: number;
      amount?: number;
    }>;
  }) =>
    request<ApiCustomerOrder>('/customer-orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateOrderStatus: (orderId: number, order_status: 'Pending' | 'Processing' | 'Delivered') =>
    request<ApiCustomerOrder>(`/customer-orders/${orderId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ order_status }),
    }),
  updateOrder: (
    orderId: number,
    payload: {
      customer_id: number;
      order_date: string;
      deadline_date: string;
      order_status: 'Pending' | 'Processing' | 'Delivered';
      paid_amount: number;
      payment_method: 'Cash' | 'UPI' | 'Bank Transfer';
      items: Array<{
        material_name: string;
        quantity: number;
        unit: 'KG' | 'PCS' | 'MT';
        rate: number;
        amount?: number;
      }>;
    }
  ) =>
    request<ApiCustomerOrder>(`/customer-orders/${orderId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  listPayments: () => request<ApiCustomerPayment[]>('/customer-payments'),
  createPayment: (payload: {
    order_id: number;
    payment_date: string;
    payment_method: 'Cash' | 'UPI' | 'Bank Transfer';
    amount: number;
  }) =>
    request<ApiCustomerPayment>('/customer-payments', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Sellers
  listSellers: () => request<ApiSeller[]>('/sellers'),
  createSeller: (payload: { seller_name: string; phone_number: string; location?: string }) =>
    request<ApiSeller>('/sellers', { method: 'POST', body: JSON.stringify(payload) }),
  updateSeller: (
    sellerId: number,
    payload: { seller_name?: string; phone_number?: string; location?: string }
  ) =>
    request<ApiSeller>(`/sellers/${sellerId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteSeller: (sellerId: number) =>
    request<{ deleted: boolean; seller_id: number }>(`/sellers/${sellerId}`, {
      method: 'DELETE',
    }),

  // Items
  listItems: () => request<ApiItem[]>('/items'),
  createItem: (payload: {
    item_name: string;
    item_type: 'RAW' | 'FINISHED';
    unit: string;
    current_stock: number;
  }) => request<ApiItem>('/items', { method: 'POST', body: JSON.stringify(payload) }),
  updateItem: (itemId: number, payload: { current_stock?: number }) =>
    request<ApiItem>(`/items/${itemId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  // Purchases & Purchase Payments
  listPurchases: () => request<ApiPurchase[]>('/purchases'),
  createPurchase: (payload: {
    seller_id: number;
    purchase_date: string;
    paid_amount: number;
    items: Array<{ item_id: number; quantity: number; rate: number }>;
  }) => request<ApiPurchase>('/purchases', { method: 'POST', body: JSON.stringify(payload) }),
  updatePurchase: (
    purchaseId: number,
    payload: {
      seller_id: number;
      purchase_date: string;
      paid_amount: number;
      items: Array<{ item_id: number; quantity: number; rate: number }>;
    }
  ) =>
    request<ApiPurchase>(`/purchases/${purchaseId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  listPurchasePayments: () => request<ApiPurchasePayment[]>('/purchase-payments'),
  createPurchasePayment: (payload: {
    purchase_id: number;
    payment_date: string;
    paid_amount: number;
  }) =>
    request<ApiPurchasePayment>('/purchase-payments', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Melting Batches
  listMeltingBatches: () => request<ApiMeltingBatch[]>('/melting-batches'),
  createMeltingBatch: (payload: {
    melting_date: string;
    description?: string;
    inputs: Array<{ item_id: number; quantity_used: number }>;
    outputs: Array<{ item_id: number; quantity_produced: number }>;
  }) =>
    request<ApiMeltingBatch>('/melting-batches', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
