import { Bell, LogOut, Menu, Search, X } from 'lucide-react';
import { useState } from 'react';
import { formatINR } from '../data/initialData';
import type {
  ActivityItem,
  CustomerOrder,
  InventoryItem,
  MeltingBatch,
  NavTab,
  Party,
  PaymentRecord,
  Purchase,
} from '../types';

interface HeaderProps {
  activeTab: NavTab;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onToggleSidebar: () => void;
  onNavigate: (tab: NavTab) => void;
  onLogout: () => void;
  ownerName: string;
  ownerInitials: string;
  userRole: string;
  notifications: ActivityItem[];
  customers: Party[];
  sellers: Party[];
  orders: CustomerOrder[];
  purchases: Purchase[];
  inventory: InventoryItem[];
  batches: MeltingBatch[];
  customerPayments: PaymentRecord[];
  sellerPayments: PaymentRecord[];
}

export function Header({
  searchQuery,
  onSearchChange,
  onToggleSidebar,
  onNavigate,
  onLogout,
  ownerName,
  ownerInitials,
  userRole,
  notifications,
  customers,
  sellers,
  orders,
  purchases,
  inventory,
  batches,
  customerPayments,
  sellerPayments,
}: HeaderProps) {
  const [showNotifs, setShowNotifs] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);

  const q = searchQuery.trim().toLowerCase();
  const hasQuery = q.length > 0;

  const matchedCustomers = hasQuery
    ? customers.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.phone.toLowerCase().includes(q) ||
          c.location.toLowerCase().includes(q)
      )
    : [];

  const isAccountant = userRole === 'ACCOUNTANT';

  const matchedSellers =
    hasQuery && !isAccountant
      ? sellers.filter(
          (s) =>
            s.name.toLowerCase().includes(q) ||
            s.phone.toLowerCase().includes(q) ||
            s.location.toLowerCase().includes(q)
        )
      : [];

  const matchedOrders = hasQuery
    ? orders.filter(
        (o) =>
          String(o.id).includes(q) ||
          o.customer.toLowerCase().includes(q) ||
          o.status.toLowerCase().includes(q) ||
          o.items.some((it) => it.materialName.toLowerCase().includes(q))
      )
    : [];

  const matchedPurchases =
    hasQuery && !isAccountant
      ? purchases.filter(
          (p) =>
            String(p.id).includes(q) ||
            p.seller.toLowerCase().includes(q) ||
            p.status.toLowerCase().includes(q) ||
            p.items.some((it) => it.material.toLowerCase().includes(q))
        )
      : [];

  const matchedInventory =
    hasQuery && !isAccountant
      ? inventory.filter(
          (it) =>
            it.item.toLowerCase().includes(q) || it.type.toLowerCase().includes(q)
        )
      : [];

  const matchedBatches =
    hasQuery && !isAccountant
      ? batches.filter(
          (b) =>
            String(b.id).includes(q) ||
            b.description.toLowerCase().includes(q) ||
            b.inputs.some((i) => i.material.toLowerCase().includes(q)) ||
            b.outputs.some((o) => o.material.toLowerCase().includes(q))
        )
      : [];

  const matchedPayments = hasQuery
    ? [...customerPayments, ...(isAccountant ? [] : sellerPayments)].filter(
        (p) =>
          p.id.toLowerCase().includes(q) ||
          p.partyName.toLowerCase().includes(q) ||
          p.mode.toLowerCase().includes(q) ||
          p.referenceId.toLowerCase().includes(q)
      )
    : [];

  const totalMatches =
    matchedCustomers.length +
    matchedSellers.length +
    matchedOrders.length +
    matchedPurchases.length +
    matchedInventory.length +
    matchedBatches.length +
    matchedPayments.length;

  const jumpTo = (tab: NavTab) => {
    onNavigate(tab);
    setSearchFocused(false);
  };

  return (
    <header className="top-header">
      <div className="header-left" style={{ position: 'relative' }}>
        <button
          type="button"
          className="icon-btn"
          onClick={onToggleSidebar}
          aria-label="Toggle sidebar"
        >
          <Menu size={18} />
        </button>

        <div className="search-box">
          <Search size={16} color="#8a97a8" />
          <input
            type="text"
            value={searchQuery}
            onFocus={() => setSearchFocused(true)}
            onChange={(e) => {
              onSearchChange(e.target.value);
              setSearchFocused(true);
            }}
            placeholder="Search customers, sellers, orders, materials, IDs..."
          />
          {hasQuery && (
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                setSearchFocused(false);
              }}
              style={{
                border: 'none',
                background: 'none',
                color: '#8a97a8',
                cursor: 'pointer',
                display: 'inline-flex',
                padding: '2px',
              }}
              aria-label="Clear search"
            >
              <X size={15} />
            </button>
          )}
        </div>

        {/* Global Search Results Dropdown */}
        {hasQuery && searchFocused && (
          <div
            style={{
              position: 'absolute',
              top: '48px',
              left: '50px',
              right: '0',
              minWidth: '340px',
              maxWidth: '560px',
              maxHeight: '440px',
              overflowY: 'auto',
              background: '#ffffff',
              border: '1px solid var(--border-light)',
              borderRadius: '14px',
              boxShadow: '0 16px 40px rgba(15, 32, 51, 0.16)',
              padding: '12px',
              zIndex: 60,
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                paddingBottom: '8px',
                marginBottom: '8px',
                borderBottom: '1px solid var(--border-light)',
                fontSize: '12px',
                color: 'var(--text-secondary)',
              }}
            >
              <span>
                Found <strong>{totalMatches}</strong> matching record{totalMatches === 1 ? '' : 's'}
              </span>
              <button
                type="button"
                onClick={() => setSearchFocused(false)}
                style={{
                  border: 'none',
                  background: 'none',
                  color: 'var(--amber-500)',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Close
              </button>
            </div>

            {totalMatches === 0 && (
              <div style={{ padding: '20px', textAlign: 'center', fontSize: '13px', color: 'var(--text-muted)' }}>
                No matching records for &ldquo;{searchQuery}&rdquo;.
              </div>
            )}

            {matchedCustomers.length > 0 && (
              <div style={{ marginBottom: '10px' }}>
                <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>
                  Customers ({matchedCustomers.length})
                </div>
                {matchedCustomers.map((c) => (
                  <button
                    key={`sc-${c.id}`}
                    type="button"
                    onClick={() => jumpTo('customers')}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      padding: '8px 10px',
                      borderRadius: '8px',
                      border: 'none',
                      background: '#f8fafc',
                      marginBottom: '4px',
                      cursor: 'pointer',
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '13px',
                    }}
                  >
                    <span>
                      <strong>{c.name}</strong> &bull; {c.phone} {c.location ? `(${c.location})` : ''}
                    </span>
                    <span style={{ fontWeight: 700, color: c.due > 0 ? '#b45309' : '#15803d' }}>
                      Due: {formatINR(c.due)}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {matchedSellers.length > 0 && (
              <div style={{ marginBottom: '10px' }}>
                <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>
                  Sellers ({matchedSellers.length})
                </div>
                {matchedSellers.map((s) => (
                  <button
                    key={`ss-${s.id}`}
                    type="button"
                    onClick={() => jumpTo('sellers')}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      padding: '8px 10px',
                      borderRadius: '8px',
                      border: 'none',
                      background: '#f8fafc',
                      marginBottom: '4px',
                      cursor: 'pointer',
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '13px',
                    }}
                  >
                    <span>
                      <strong>{s.name}</strong> &bull; {s.phone}
                    </span>
                    <span style={{ fontWeight: 700, color: s.due > 0 ? '#b45309' : '#15803d' }}>
                      Due: {formatINR(s.due)}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {matchedOrders.length > 0 && (
              <div style={{ marginBottom: '10px' }}>
                <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>
                  Customer Orders ({matchedOrders.length})
                </div>
                {matchedOrders.map((o) => (
                  <button
                    key={`so-${o.id}`}
                    type="button"
                    onClick={() => jumpTo('order-list')}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      padding: '8px 10px',
                      borderRadius: '8px',
                      border: 'none',
                      background: '#f8fafc',
                      marginBottom: '4px',
                      cursor: 'pointer',
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '13px',
                    }}
                  >
                    <span>
                      <strong>Order #{o.id}</strong> — {o.customer} (Due: {o.deadline})
                    </span>
                    <span style={{ fontWeight: 700 }}>
                      {formatINR(o.total)} &bull; {o.status}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {matchedPurchases.length > 0 && (
              <div style={{ marginBottom: '10px' }}>
                <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>
                  Purchases ({matchedPurchases.length})
                </div>
                {matchedPurchases.map((p) => (
                  <button
                    key={`sp-${p.id}`}
                    type="button"
                    onClick={() => jumpTo('purchases')}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      padding: '8px 10px',
                      borderRadius: '8px',
                      border: 'none',
                      background: '#f8fafc',
                      marginBottom: '4px',
                      cursor: 'pointer',
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '13px',
                    }}
                  >
                    <span>
                      <strong>Purchase #{p.id}</strong> — {p.seller} ({p.date})
                    </span>
                    <span style={{ fontWeight: 700 }}>
                      {formatINR(p.totalAmount)} &bull; {p.status}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {matchedInventory.length > 0 && (
              <div style={{ marginBottom: '10px' }}>
                <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>
                  Inventory ({matchedInventory.length})
                </div>
                {matchedInventory.map((it) => (
                  <button
                    key={`si-${it.id}`}
                    type="button"
                    onClick={() => jumpTo('inventory')}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      padding: '8px 10px',
                      borderRadius: '8px',
                      border: 'none',
                      background: '#f8fafc',
                      marginBottom: '4px',
                      cursor: 'pointer',
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '13px',
                    }}
                  >
                    <span>
                      <strong>{it.item}</strong> ({it.type})
                    </span>
                    <span style={{ fontWeight: 700 }}>
                      {it.availableStock} {it.unit}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {matchedBatches.length > 0 && (
              <div style={{ marginBottom: '10px' }}>
                <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>
                  Melting Batches ({matchedBatches.length})
                </div>
                {matchedBatches.map((b) => (
                  <button
                    key={`sb-${b.id}`}
                    type="button"
                    onClick={() => jumpTo('melting')}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      padding: '8px 10px',
                      borderRadius: '8px',
                      border: 'none',
                      background: '#f8fafc',
                      marginBottom: '4px',
                      cursor: 'pointer',
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '13px',
                    }}
                  >
                    <span>
                      <strong>Batch #{b.id}</strong> — {b.description}
                    </span>
                    <span style={{ fontWeight: 700, color: '#b45309' }}>Loss: {b.lossKg} KG</span>
                  </button>
                ))}
              </div>
            )}

            {matchedPayments.length > 0 && (
              <div>
                <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>
                  Payments ({matchedPayments.length})
                </div>
                {matchedPayments.map((pm) => (
                  <button
                    key={`spm-${pm.id}`}
                    type="button"
                    onClick={() =>
                      jumpTo(pm.id.startsWith('SP') ? 'seller-payments' : 'customer-payments')
                    }
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      padding: '8px 10px',
                      borderRadius: '8px',
                      border: 'none',
                      background: '#f8fafc',
                      marginBottom: '4px',
                      cursor: 'pointer',
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '13px',
                    }}
                  >
                    <span>
                      <strong>{pm.id}</strong> — {pm.partyName} ({pm.mode})
                    </span>
                    <span style={{ fontWeight: 700 }}>{formatINR(pm.amount)}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="header-right">
        <button
          type="button"
          className="icon-btn"
          onClick={() => setShowNotifs((prev) => !prev)}
          aria-label="Notifications"
        >
          <Bell size={18} />
          <span className="notif-dot" />
        </button>

        {showNotifs && (
          <div
            style={{
              position: 'absolute',
              top: '48px',
              right: '0',
              width: '300px',
              background: '#ffffff',
              border: '1px solid var(--border-light)',
              borderRadius: '12px',
              boxShadow: '0 12px 30px rgba(15,32,51,0.14)',
              padding: '12px',
              zIndex: 50,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
              <strong style={{ fontSize: '13px' }}>Recent Alerts</strong>
              <button
                type="button"
                onClick={() => setShowNotifs(false)}
                style={{
                  border: 'none',
                  background: 'none',
                  fontSize: '12px',
                  color: 'var(--amber-500)',
                  cursor: 'pointer',
                  fontWeight: 600,
                }}
              >
                Close
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {notifications.length === 0 && (
                <div style={{ fontSize: '12.5px', color: 'var(--text-muted)', padding: '8px' }}>
                  No alerts yet.
                </div>
              )}
              {notifications.slice(0, 4).map((n) => (
                <div
                  key={n.id}
                  style={{
                    fontSize: '12.5px',
                    padding: '8px',
                    borderRadius: '8px',
                    background: '#f8fafc',
                  }}
                >
                  <div style={{ fontWeight: 600 }}>{n.title}</div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{n.time}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="user-pill" onClick={onLogout} title="Log out">
          <div className="avatar-circle">{ownerInitials}</div>
          <span className="user-name">{ownerName}</span>
          <LogOut size={14} color="#64748b" />
        </div>
      </div>
    </header>
  );
}
