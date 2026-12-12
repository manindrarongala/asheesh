import { useCallback, useEffect, useMemo, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { customerApi, type ApiUser } from './api/customerApi';
import { CustomerOrdersView } from './components/CustomerOrdersView';
import { DashboardView } from './components/DashboardView';
import { DirectoryView } from './components/DirectoryView';
import { Header } from './components/Header';
import { InventoryView } from './components/InventoryView';
import { LoginPage } from './components/LoginPage';
import { MeltingView } from './components/MeltingView';
import { MobileNav } from './components/MobileNav';
import { OrderListView } from './components/OrderListView';
import { PaymentsView } from './components/PaymentsView';
import { PurchasesView } from './components/PurchasesView';
import { ReportsView } from './components/ReportsView';
import { SettingsView } from './components/SettingsView';
import { Sidebar } from './components/Sidebar';
import {
  formatINR,
  INITIAL_ACTIVITIES,
  INITIAL_CUSTOMER_PAYMENTS,
  INITIAL_CUSTOMERS,
  INITIAL_INVENTORY,
  INITIAL_MELTING_BATCHES,
  INITIAL_ORDERS,
  INITIAL_PURCHASES,
  INITIAL_SELLER_PAYMENTS,
  INITIAL_SELLERS,
  INITIAL_SETTINGS,
} from './data/initialData';
import type {
  ActivityItem,
  AppSettings,
  CustomerOrder,
  InventoryItem,
  MeltingBatch,
  NavTab,
  OrderStatus,
  Party,
  PaymentRecord,
  Purchase,
} from './types';

const ALL_TABS: NavTab[] = [
  'dashboard',
  'sellers',
  'purchases',
  'seller-payments',
  'inventory',
  'melting',
  'customers',
  'customer-orders',
  'customer-payments',
  'order-list',
  'reports',
  'settings',
];

const ACCOUNTANT_ALLOWED_TABS: NavTab[] = [
  'customers',
  'customer-orders',
  'customer-payments',
  'order-list',
];

export function App() {
  const location = useLocation();
  const navigate = useNavigate();

  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [authChecking, setAuthChecking] = useState<boolean>(
    () => Boolean(localStorage.getItem('access_token'))
  );
  const [authToken, setAuthToken] = useState<string | null>(
    () => localStorage.getItem('access_token')
  );
  const [userRole, setUserRole] = useState<'ADMIN' | 'ACCOUNTANT'>('ADMIN');

  const pathSlug = location.pathname.replace(/^\/+|\/+$/g, '') as NavTab;
  const activeTab: NavTab = ALL_TABS.includes(pathSlug)
    ? pathSlug
    : userRole === 'ACCOUNTANT'
      ? 'customers'
      : 'dashboard';
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [settings, setSettings] = useState<AppSettings>(INITIAL_SETTINGS);
  const [purchases, setPurchases] = useState<Purchase[]>(INITIAL_PURCHASES);
  const [batches, setBatches] = useState<MeltingBatch[]>(INITIAL_MELTING_BATCHES);
  const [inventory, setInventory] = useState<InventoryItem[]>(INITIAL_INVENTORY);
  const [orders, setOrders] = useState<CustomerOrder[]>(INITIAL_ORDERS);
  const [sellers, setSellers] = useState<Party[]>(INITIAL_SELLERS);
  const [customers, setCustomers] = useState<Party[]>(INITIAL_CUSTOMERS);
  const [sellerPayments, setSellerPayments] = useState<PaymentRecord[]>(INITIAL_SELLER_PAYMENTS);
  const [customerPayments, setCustomerPayments] = useState<PaymentRecord[]>(INITIAL_CUSTOMER_PAYMENTS);
  const [activities, setActivities] = useState<ActivityItem[]>(INITIAL_ACTIVITIES);

  const [openPurchaseModal, setOpenPurchaseModal] = useState(false);
  const [openOrderModal, setOpenOrderModal] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const loadAllFromDb = useCallback(async () => {
    try {
      const [
        apiCustomers,
        apiOrders,
        apiCustomerPayments,
        apiSellers,
        apiItems,
        apiPurchases,
        apiPurchasePayments,
        apiBatches,
      ] = await Promise.all([
        customerApi.listCustomers(),
        customerApi.listOrders(),
        customerApi.listPayments(),
        customerApi.listSellers(),
        customerApi.listItems(),
        customerApi.listPurchases(),
        customerApi.listPurchasePayments(),
        customerApi.listMeltingBatches(),
      ]);

      setApiError(null);

      // 1. Items (Inventory)
      const itemNameById = new Map<number, string>();
      apiItems.forEach((it) => itemNameById.set(it.item_id, it.item_name));
      setInventory(
        apiItems.map((it) => ({
          id: String(it.item_id),
          item: it.item_name,
          type: it.item_type,
          unit: it.unit,
          availableStock: Number(it.current_stock),
          minThreshold: settings.lowStockThreshold,
          capacityKg: Math.max(200, Number(it.current_stock) * 2),
        }))
      );

      // 2. Customers & Orders & Payments
      const customerNameById = new Map<number, string>();
      apiCustomers.forEach((c) => customerNameById.set(c.customer_id, c.customer_name));

      setCustomers(
        apiCustomers.map((c) => {
          const custOrders = apiOrders.filter((o) => o.customer_id === c.customer_id);
          const totalAmt = custOrders.reduce((s, o) => s + Number(o.total_amount), 0);
          const totalPd = custOrders.reduce((s, o) => s + Number(o.paid_amount), 0);
          const totalDue = custOrders.reduce((s, o) => s + Number(o.due_amount), 0);
          return {
            id: String(c.customer_id),
            name: c.customer_name,
            phone: c.phone,
            location: c.address ?? '',
            totalTransactions: custOrders.length,
            totalAmount: totalAmt,
            totalPaid: totalPd,
            due: totalDue,
          };
        })
      );

      const mappedOrders: CustomerOrder[] = apiOrders.map((o) => ({
        id: o.order_id,
        customerId: String(o.customer_id),
        customer: customerNameById.get(o.customer_id) ?? `Customer #${o.customer_id}`,
        items: o.items.map((it) => ({
          id: it.order_item_id,
          materialName: it.material_name,
          quantity: Number(it.quantity),
          unit: it.unit,
          rate: Number(it.rate),
          amount: Number(it.amount),
        })),
        totalQuantity: Number(o.total_quantity),
        date: o.order_date,
        deadline: o.deadline_date,
        total: Number(o.total_amount),
        paid: Number(o.paid_amount),
        due: Number(o.due_amount),
        status: o.order_status,
      }));
      setOrders(mappedOrders);

      const orderCustById = new Map<number, { id?: string; name: string }>();
      mappedOrders.forEach((o) =>
        orderCustById.set(o.id, { id: o.customerId, name: o.customer })
      );
      setCustomerPayments(
        apiCustomerPayments.map((p) => {
          const info = orderCustById.get(p.order_id);
          return {
            id: `CP-${p.payment_id}`,
            partyId: info?.id,
            partyName: info?.name ?? `Order #${p.order_id}`,
            date: p.payment_date,
            amount: Number(p.amount),
            mode: p.payment_method,
            referenceId: `#${p.order_id}`,
            note: `Order #${p.order_id} payment`,
          };
        })
      );

      // 3. Sellers & Purchases & Purchase Payments
      const sellerNameById = new Map<number, string>();
      apiSellers.forEach((s) => sellerNameById.set(s.seller_id, s.seller_name));

      const mappedPurchases: Purchase[] = apiPurchases.map((p) => {
        const totalAmt = Number(p.total_amount);
        const paidAmt = Math.min(
          totalAmt,
          p.payments.reduce((s, pm) => s + Number(pm.paid_amount), 0)
        );
        const dueAmt = Math.max(0, totalAmt - paidAmt);
        const status = dueAmt === 0 ? 'Paid' : paidAmt === 0 ? 'Pending' : 'Partial';
        return {
          id: p.purchase_id,
          sellerId: String(p.seller_id),
          seller: sellerNameById.get(p.seller_id) ?? `Seller #${p.seller_id}`,
          items: p.items.map((it) => ({
            id: it.purchase_item_id,
            material: itemNameById.get(it.item_id) ?? `Item #${it.item_id}`,
            quantityKg: Number(it.quantity),
            rate: Number(it.rate),
            amount: Number(it.amount),
          })),
          date: p.purchase_date,
          totalAmount: totalAmt,
          paid: paidAmt,
          due: dueAmt,
          status,
        };
      });
      setPurchases(mappedPurchases);

      setSellers(
        apiSellers.map((s) => {
          const sp = mappedPurchases.filter((p) => p.sellerId === String(s.seller_id));
          const totalAmt = sp.reduce((acc, p) => acc + p.totalAmount, 0);
          const totalPd = sp.reduce((acc, p) => acc + p.paid, 0);
          const totalDue = sp.reduce((acc, p) => acc + p.due, 0);
          return {
            id: String(s.seller_id),
            name: s.seller_name,
            phone: s.phone_number,
            location: s.location ?? '',
            totalTransactions: sp.length,
            totalAmount: totalAmt,
            totalPaid: totalPd,
            due: totalDue,
          };
        })
      );

      const purchaseSellerById = new Map<number, { id?: string; name: string }>();
      mappedPurchases.forEach((p) =>
        purchaseSellerById.set(p.id, { id: p.sellerId, name: p.seller })
      );
      setSellerPayments(
        apiPurchasePayments.map((pm) => {
          const info = purchaseSellerById.get(pm.purchase_id);
          return {
            id: `SP-${pm.payment_id}`,
            partyId: info?.id,
            partyName: info?.name ?? `Purchase #${pm.purchase_id}`,
            date: pm.payment_date,
            amount: Number(pm.paid_amount),
            mode: 'Cash',
            referenceId: `#${pm.purchase_id}`,
            note: `Purchase #${pm.purchase_id} payment`,
          };
        })
      );

      // 4. Melting Batches
      setBatches(
        apiBatches.map((b) => {
          const ins = b.inputs.map((i) => ({
            material: itemNameById.get(i.item_id) ?? `Item #${i.item_id}`,
            quantity: Number(i.quantity_used),
          }));
          const outs = b.outputs.map((o) => ({
            material: itemNameById.get(o.item_id) ?? `Item #${o.item_id}`,
            quantity: Number(o.quantity_produced),
          }));
          const totalIn = ins.reduce((s, i) => s + i.quantity, 0);
          const totalOut = outs.reduce((s, o) => s + o.quantity, 0);
          return {
            id: b.batch_id,
            date: b.melting_date,
            description: b.description ?? '',
            inputs: ins,
            outputs: outs,
            lossKg: Math.max(0, totalIn - totalOut),
          };
        })
      );
    } catch (err) {
      setApiError(
        err instanceof Error
          ? `Cannot reach FastAPI backend (http://127.0.0.1:8000): ${err.message}`
          : 'Cannot reach FastAPI backend (http://127.0.0.1:8000)'
      );
    }
  }, [settings.lowStockThreshold]);

  useEffect(() => {
    const token = localStorage.getItem('access_token');
    if (!token) {
      setAuthChecking(false);
      return;
    }

    let active = true;
    customerApi
      .getMe(token)
      .then((user) => {
        if (!active) return;
        const parts = user.name.trim().split(/\s+/);
        const initials = parts
          .slice(0, 2)
          .map((p) => p[0]?.toUpperCase() ?? '')
          .join('');
        const role = user.role === 'ACCOUNTANT' ? 'ACCOUNTANT' : 'ADMIN';
        setUserRole(role);
        setSettings((prev) => ({
          ...prev,
          ownerName: user.name,
          ownerInitials: initials || prev.ownerInitials,
        }));
        setAuthToken(token);
        setIsAuthenticated(true);
      })
      .catch(() => {
        if (!active) return;
        localStorage.removeItem('access_token');
        setAuthToken(null);
        setIsAuthenticated(false);
      })
      .finally(() => {
        if (active) setAuthChecking(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      loadAllFromDb();
    }
  }, [isAuthenticated, loadAllFromDb]);

  const rawMaterials = useMemo(
    () => inventory.filter((i) => i.type === 'RAW').map((i) => i.item),
    [inventory]
  );
  const finishedProducts = useMemo(
    () => inventory.filter((i) => i.type === 'FINISHED').map((i) => i.item),
    [inventory]
  );

  const rawScrapKg = useMemo(
    () => inventory.filter((i) => i.type === 'RAW').reduce((s, i) => s + i.availableStock, 0),
    [inventory]
  );
  const finishedStockKg = useMemo(
    () => inventory.filter((i) => i.type === 'FINISHED').reduce((s, i) => s + i.availableStock, 0),
    [inventory]
  );
  const totalPurchases = useMemo(
    () => sellers.reduce((s, p) => s + p.totalAmount, 0),
    [sellers]
  );
  const totalSales = useMemo(
    () => customers.reduce((s, p) => s + p.totalAmount, 0),
    [customers]
  );
  const sellerDues = useMemo(() => sellers.reduce((s, p) => s + p.due, 0), [sellers]);
  const customerDues = useMemo(() => customers.reduce((s, p) => s + p.due, 0), [customers]);

  const prependActivity = (title: string, category: ActivityItem['category']) => {
    setActivities((prev) => [
      {
        id: `act-${Date.now()}`,
        title,
        time: 'Just now',
        category,
      },
      ...prev,
    ]);
  };

  // ---------- Purchases ----------
  const handleAddPurchase = async (input: Omit<Purchase, 'id' | 'due' | 'status'>) => {
    try {
      const sellerIdNum = Number(input.sellerId);
      if (Number.isNaN(sellerIdNum)) {
        setApiError('Please add and select a valid Seller first.');
        return;
      }

      const itemPayload: Array<{ item_id: number; quantity: number; rate: number }> = [];
      for (const li of input.items) {
        const matName = li.material.trim();
        if (!matName) continue;
        let inv = inventory.find(
          (it) => it.type === 'RAW' && it.item.toLowerCase() === matName.toLowerCase()
        );
        let itemId = Number(inv?.id);
        if (!inv || Number.isNaN(itemId)) {
          const createdItem = await customerApi.createItem({
            item_name: matName,
            item_type: 'RAW',
            unit: 'KG',
            current_stock: 0,
          });
          itemId = createdItem.item_id;
        }
        itemPayload.push({
          item_id: itemId,
          quantity: li.quantityKg,
          rate: li.rate,
        });
      }

      if (itemPayload.length === 0) {
        setApiError('Please enter at least one raw scrap material.');
        return;
      }

      await customerApi.createPurchase({
        seller_id: sellerIdNum,
        purchase_date: input.date,
        paid_amount: Math.min(input.totalAmount, input.paid),
        items: itemPayload,
      });

      prependActivity(`Purchase from ${input.seller} – ${formatINR(input.totalAmount)}`, 'Purchase');
      await loadAllFromDb();
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Failed to save purchase to DB');
    }
  };

  const handleUpdatePurchase = async (
    id: number,
    updated: Omit<Purchase, 'id' | 'due' | 'status'>
  ) => {
    try {
      const sellerIdNum = Number(updated.sellerId);
      const itemPayload = updated.items
        .map((li) => {
          const inv = inventory.find((it) => it.item === li.material);
          const itemId = Number(inv?.id);
          return Number.isNaN(itemId)
            ? null
            : { item_id: itemId, quantity: li.quantityKg, rate: li.rate };
        })
        .filter((x): x is { item_id: number; quantity: number; rate: number } => x !== null);

      if (Number.isNaN(sellerIdNum) || itemPayload.length === 0) {
        setApiError('Invalid seller or inventory item for update.');
        return;
      }

      await customerApi.updatePurchase(id, {
        seller_id: sellerIdNum,
        purchase_date: updated.date,
        paid_amount: Math.min(updated.totalAmount, updated.paid),
        items: itemPayload,
      });
      await loadAllFromDb();
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Failed to update purchase in DB');
    }
  };

  // ---------- Melting ----------
  const handleAddMeltingBatch = async (
    input: Omit<MeltingBatch, 'id' | 'lossKg'>
  ): Promise<string | null> => {
    for (const inp of input.inputs) {
      const invItem = inventory.find(
        (it) => it.type === 'RAW' && it.item.toLowerCase() === inp.material.toLowerCase()
      );
      const avail = invItem?.availableStock ?? 0;
      if (avail < inp.quantity) {
        return `Insufficient stock for ${inp.material}: available ${avail} KG, requested ${inp.quantity} KG`;
      }
    }

    try {
      const apiInputs = input.inputs
        .map((i) => {
          const itemId = Number(
            inventory.find(
              (it) => it.type === 'RAW' && it.item.toLowerCase() === i.material.toLowerCase()
            )?.id
          );
          return Number.isNaN(itemId) ? null : { item_id: itemId, quantity_used: i.quantity };
        })
        .filter((x): x is { item_id: number; quantity_used: number } => x !== null);

      if (apiInputs.length === 0) {
        return 'Please select valid RAW scrap items from Inventory.';
      }

      const apiOutputs: Array<{ item_id: number; quantity_produced: number }> = [];
      for (const o of input.outputs) {
        const matName = o.material.trim();
        if (!matName) continue;
        let inv = inventory.find(
          (it) => it.type === 'FINISHED' && it.item.toLowerCase() === matName.toLowerCase()
        );
        let itemId = Number(inv?.id);
        if (!inv || Number.isNaN(itemId)) {
          const createdOut = await customerApi.createItem({
            item_name: matName,
            item_type: 'FINISHED',
            unit: 'KG',
            current_stock: 0,
          });
          itemId = createdOut.item_id;
        }
        apiOutputs.push({ item_id: itemId, quantity_produced: o.quantity });
      }

      if (apiOutputs.length === 0) {
        return 'Please enter at least one finished product output.';
      }

      const totalIn = input.inputs.reduce((s, i) => s + i.quantity, 0);
      const totalOut = input.outputs.reduce((s, o) => s + o.quantity, 0);

      const saved = await customerApi.createMeltingBatch({
        melting_date: input.date,
        description: input.description,
        inputs: apiInputs,
        outputs: apiOutputs,
      });

      prependActivity(
        `Melting Batch #${saved.batch_id} – ${totalIn} KG → ${totalOut} KG`,
        'Melting'
      );
      await loadAllFromDb();
      return null;
    } catch (err) {
      return err instanceof Error ? err.message : 'Failed to save melting batch to DB';
    }
  };

  // ---------- Customer Orders ----------
  const handleAddOrder = async (input: Omit<CustomerOrder, 'id'>) => {
    try {
      const custId = Number(input.customerId);
      if (Number.isNaN(custId)) {
        setApiError('Please add and select a valid Customer first.');
        return;
      }

      const created = await customerApi.createOrder({
        customer_id: custId,
        order_date: input.date,
        deadline_date: input.deadline,
        order_status: input.status,
        paid_amount: Math.min(input.total, input.paid),
        payment_method: 'Cash',
        items: input.items.map((it) => ({
          material_name: it.materialName,
          quantity: it.quantity,
          unit: it.unit,
          rate: it.rate,
          amount: it.amount,
        })),
      });

      prependActivity(`Customer Order #${created.order_id} – ${input.customer}`, 'Order');
      await loadAllFromDb();
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Failed to save order to DB');
    }
  };

  const handleUpdateOrderStatus = async (id: number, status: OrderStatus) => {
    try {
      await customerApi.updateOrderStatus(id, status);
      await loadAllFromDb();
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Failed to update order status');
    }
  };

  const handleUpdateOrder = async (id: number, updated: Omit<CustomerOrder, 'id'>) => {
    try {
      const custId = Number(updated.customerId);
      if (Number.isNaN(custId)) {
        setApiError('Invalid customer selected.');
        return;
      }
      await customerApi.updateOrder(id, {
        customer_id: custId,
        order_date: updated.date,
        deadline_date: updated.deadline,
        order_status: updated.status,
        paid_amount: Math.min(updated.total, updated.paid),
        payment_method: 'Cash',
        items: updated.items.map((it) => ({
          material_name: it.materialName,
          quantity: it.quantity,
          unit: it.unit,
          rate: it.rate,
          amount: it.amount,
        })),
      });
      await loadAllFromDb();
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Failed to update order in DB');
    }
  };

  // ---------- Sellers ----------
  const handleAddSeller = async (
    input: Omit<Party, 'id' | 'totalTransactions' | 'totalAmount' | 'totalPaid' | 'due'>
  ) => {
    try {
      await customerApi.createSeller({
        seller_name: input.name,
        phone_number: input.phone,
        location: input.location,
      });
      await loadAllFromDb();
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Failed to save seller to DB');
    }
  };

  const handleEditSeller = async (
    id: string,
    updates: { name: string; phone: string; location: string }
  ) => {
    try {
      const numId = Number(id);
      if (Number.isNaN(numId)) return;
      await customerApi.updateSeller(numId, {
        seller_name: updates.name,
        phone_number: updates.phone,
        location: updates.location,
      });
      await loadAllFromDb();
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Failed to update seller in DB');
    }
  };

  const handleDeleteSeller = async (seller: Party) => {
    try {
      const numId = Number(seller.id);
      if (Number.isNaN(numId)) return;
      await customerApi.deleteSeller(numId);
      prependActivity(`Deleted Seller ${seller.name} & related records`, 'Payment');
      await loadAllFromDb();
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Failed to delete seller from DB');
    }
  };

  // ---------- Customers ----------
  const handleAddCustomer = async (
    input: Omit<Party, 'id' | 'totalTransactions' | 'totalAmount' | 'totalPaid' | 'due'>
  ) => {
    try {
      await customerApi.createCustomer({
        customer_name: input.name,
        phone: input.phone,
        address: input.location,
      });
      await loadAllFromDb();
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Failed to save customer to DB');
    }
  };

  const handleEditCustomer = async (
    id: string,
    updates: { name: string; phone: string; location: string }
  ) => {
    try {
      const numId = Number(id);
      if (Number.isNaN(numId)) return;
      await customerApi.updateCustomer(numId, {
        customer_name: updates.name,
        phone: updates.phone,
        address: updates.location,
      });
      await loadAllFromDb();
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Failed to update customer in DB');
    }
  };

  const handleDeleteCustomer = async (customer: Party) => {
    try {
      const numId = Number(customer.id);
      if (Number.isNaN(numId)) return;
      await customerApi.deleteCustomer(numId);
      prependActivity(`Deleted Customer ${customer.name} & related records`, 'Order');
      await loadAllFromDb();
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Failed to delete customer from DB');
    }
  };

  // ---------- Payments ----------
  const handleAddSellerPayment = async (input: Omit<PaymentRecord, 'id'>) => {
    try {
      const refPurchaseId = Number(input.referenceId.replace('#', ''));
      if (Number.isNaN(refPurchaseId)) {
        setApiError('Please select a Purchase ID to record a seller payment.');
        return;
      }
      await customerApi.createPurchasePayment({
        purchase_id: refPurchaseId,
        payment_date: input.date,
        paid_amount: input.amount,
      });
      prependActivity(`Paid ${input.partyName} – ${formatINR(input.amount)}`, 'Payment');
      await loadAllFromDb();
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Failed to save seller payment to DB');
    }
  };

  const handleAddCustomerPayment = async (input: Omit<PaymentRecord, 'id'>) => {
    try {
      const refOrderId = Number(input.referenceId.replace('#', ''));
      if (Number.isNaN(refOrderId)) {
        setApiError('Please select an Order ID to record a customer payment.');
        return;
      }
      await customerApi.createPayment({
        order_id: refOrderId,
        payment_date: input.date,
        payment_method: input.mode,
        amount: input.amount,
      });
      prependActivity(`Payment Received – ${formatINR(input.amount)}`, 'Payment');
      await loadAllFromDb();
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Failed to save customer payment to DB');
    }
  };

  // ---------- Inventory ----------
  const handleAddItem = async (item: Omit<InventoryItem, 'id'>) => {
    try {
      await customerApi.createItem({
        item_name: item.item,
        item_type: item.type,
        unit: item.unit,
        current_stock: item.availableStock,
      });
      await loadAllFromDb();
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Failed to save item to DB');
    }
  };

  const handleSelectTab = (tab: NavTab) => {
    if (userRole === 'ACCOUNTANT' && !ACCOUNTANT_ALLOWED_TABS.includes(tab)) {
      return;
    }
    navigate(`/${tab}`);
    setSearchQuery('');
  };

  const handleToggleSidebar = () => {
    if (window.innerWidth <= 768) {
      setMobileMenuOpen((prev) => !prev);
    } else {
      setSidebarCollapsed((prev) => !prev);
    }
  };

  const handleLogin = (user: ApiUser, token: string, _keepLoggedIn: boolean) => {
    localStorage.setItem('access_token', token);
    setAuthToken(token);
    const parts = user.name.trim().split(/\s+/);
    const initials = parts
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? '')
      .join('');
    const role = user.role === 'ACCOUNTANT' ? 'ACCOUNTANT' : 'ADMIN';
    setUserRole(role);
    setSettings((prev) => ({
      ...prev,
      ownerName: user.name,
      ownerInitials: initials || prev.ownerInitials,
    }));
    setIsAuthenticated(true);
    navigate(role === 'ACCOUNTANT' ? '/customers' : '/dashboard');
  };

  const handleLogout = () => {
    localStorage.removeItem('access_token');
    setAuthToken(null);
    setUserRole('ADMIN');
    setIsAuthenticated(false);
    navigate('/login');
  };

  const handleClearAccountants = async () => {
    if (!authToken) {
      setApiError('Please log in as Admin to remove accountant accounts.');
      return;
    }
    try {
      const res = await customerApi.clearAccountants(authToken);
      prependActivity(`Removed ${res.deleted_count} Accountant account(s)`, 'Payment');
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Failed to remove accountant accounts');
    }
  };

  if (authChecking) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'var(--bg-canvas)',
          color: 'var(--text-secondary)',
          fontSize: '14px',
          fontWeight: 600,
        }}
      >
        Checking session...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LoginPage businessName={settings.businessName} onLogin={handleLogin} />;
  }

  return (
    <div className="app-shell">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        collapsed={sidebarCollapsed}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        businessName={settings.businessName}
        userRole={userRole}
        onClearAccountants={handleClearAccountants}
      />

      <div className={`main-wrapper ${sidebarCollapsed ? 'collapsed' : ''}`}>
        <Header
          activeTab={activeTab}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onToggleSidebar={handleToggleSidebar}
          onNavigate={handleSelectTab}
          onLogout={handleLogout}
          ownerName={settings.ownerName}
          ownerInitials={settings.ownerInitials}
          userRole={userRole}
          notifications={activities}
          customers={customers}
          sellers={sellers}
          orders={orders}
          purchases={purchases}
          inventory={inventory}
          batches={batches}
          customerPayments={customerPayments}
          sellerPayments={sellerPayments}
        />

        <main className="page-content">
          {apiError && (
            <div
              style={{
                marginBottom: '16px',
                padding: '12px 16px',
                borderRadius: '10px',
                background: '#fee2e2',
                color: '#b91c1c',
                fontSize: '13px',
                fontWeight: 600,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '12px',
              }}
            >
              <span>{apiError}</span>
              <button
                type="button"
                onClick={() => setApiError(null)}
                style={{
                  border: 'none',
                  background: 'none',
                  color: '#b91c1c',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Dismiss
              </button>
            </div>
          )}

          <Routes>
            {userRole !== 'ACCOUNTANT' && (
              <>
                <Route
                  path="/dashboard"
                  element={
                    <DashboardView
                      totalPurchases={totalPurchases}
                      totalSales={totalSales}
                      rawScrapKg={rawScrapKg}
                      finishedStockKg={finishedStockKg}
                      sellerDues={sellerDues}
                      customerDues={customerDues}
                      activities={activities}
                      onNavigate={handleSelectTab}
                      onQuickAction={(action) => {
                        if (action === 'purchase') {
                          handleSelectTab('purchases');
                          setOpenPurchaseModal(true);
                        } else if (action === 'melting') {
                          handleSelectTab('melting');
                        } else {
                          handleSelectTab('customer-orders');
                          setOpenOrderModal(true);
                        }
                      }}
                    />
                  }
                />
                <Route
                  path="/purchases"
                  element={
                    <PurchasesView
                      purchases={purchases}
                      sellers={sellers}
                      rawMaterials={rawMaterials}
                      searchQuery={searchQuery}
                      openCreateModal={openPurchaseModal}
                      onOpenCreateModal={() => setOpenPurchaseModal(true)}
                      onCloseCreateModal={() => setOpenPurchaseModal(false)}
                      onAddPurchase={handleAddPurchase}
                      onUpdatePurchase={handleUpdatePurchase}
                    />
                  }
                />
                <Route
                  path="/melting"
                  element={
                    <MeltingView
                      batches={batches}
                      inventory={inventory}
                      rawMaterials={rawMaterials}
                      finishedProducts={finishedProducts}
                      searchQuery={searchQuery}
                      onAddBatch={handleAddMeltingBatch}
                    />
                  }
                />
                <Route
                  path="/inventory"
                  element={
                    <InventoryView
                      inventory={inventory}
                      batches={batches}
                      searchQuery={searchQuery}
                      onAddItem={handleAddItem}
                    />
                  }
                />
                <Route
                  path="/sellers"
                  element={
                    <DirectoryView
                      kind="Sellers"
                      parties={sellers}
                      searchQuery={searchQuery}
                      onAddParty={handleAddSeller}
                      onEditParty={handleEditSeller}
                      onDeleteParty={handleDeleteSeller}
                    />
                  }
                />
                <Route
                  path="/seller-payments"
                  element={
                    <PaymentsView
                      kind="Seller Payments"
                      payments={sellerPayments}
                      parties={sellers}
                      purchases={purchases}
                      totalDues={sellerDues}
                      searchQuery={searchQuery}
                      onAddPayment={handleAddSellerPayment}
                    />
                  }
                />
                <Route
                  path="/reports"
                  element={
                    <ReportsView
                      totalPurchases={totalPurchases}
                      totalSales={totalSales}
                      sellerDues={sellerDues}
                      customerDues={customerDues}
                      batches={batches}
                    />
                  }
                />
                <Route
                  path="/settings"
                  element={<SettingsView settings={settings} onSaveSettings={setSettings} />}
                />
              </>
            )}

            <Route
              path="/customer-orders"
              element={
                <CustomerOrdersView
                  orders={orders}
                  customers={customers}
                  finishedProducts={finishedProducts}
                  searchQuery={searchQuery}
                  openCreateModal={openOrderModal}
                  onOpenCreateModal={() => setOpenOrderModal(true)}
                  onCloseCreateModal={() => setOpenOrderModal(false)}
                  onAddOrder={handleAddOrder}
                  onUpdateOrder={handleUpdateOrder}
                  onUpdateOrderStatus={handleUpdateOrderStatus}
                />
              }
            />
            <Route
              path="/customers"
              element={
                <DirectoryView
                  kind="Customers"
                  parties={customers}
                  searchQuery={searchQuery}
                  onAddParty={handleAddCustomer}
                  onEditParty={handleEditCustomer}
                  onDeleteParty={handleDeleteCustomer}
                />
              }
            />
            <Route
              path="/customer-payments"
              element={
                <PaymentsView
                  kind="Customer Payments"
                  payments={customerPayments}
                  parties={customers}
                  orders={orders}
                  totalDues={customerDues}
                  searchQuery={searchQuery}
                  onAddPayment={handleAddCustomerPayment}
                />
              }
            />
            <Route
              path="/order-list"
              element={
                <OrderListView
                  orders={orders}
                  searchQuery={searchQuery}
                  onUpdateOrderStatus={handleUpdateOrderStatus}
                />
              }
            />
            <Route
              path="*"
              element={
                <Navigate
                  to={userRole === 'ACCOUNTANT' ? '/customers' : '/dashboard'}
                  replace
                />
              }
            />
          </Routes>
        </main>
      </div>

      <MobileNav
        activeTab={activeTab}
        userRole={userRole}
        onSelectTab={handleSelectTab}
        onOpenMenu={() => setMobileMenuOpen(true)}
      />
    </div>
  );
}

export default App;
