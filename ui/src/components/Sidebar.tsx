import {
  BarChart3,
  Boxes,
  ClipboardList,
  CreditCard,
  Flame,
  FolderKanban,
  Home,
  Settings,
  ShoppingBag,
  Sprout,
  UserCheck,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useState } from 'react';
import type { NavTab } from '../types';

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  collapsed: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  businessName: string;
  userRole: string;
  onClearAccountants?: () => void;
}

const ACCOUNTANT_TABS = new Set<NavTab>([
  'customers',
  'customer-orders',
  'customer-payments',
  'order-list',
]);

interface NavItemDef {
  id: NavTab;
  label: string;
  icon: typeof Home;
  dividerAfter?: boolean;
}

const NAV_ITEMS: NavItemDef[] = [
  { id: 'dashboard', label: 'Dashboard', icon: Home },
  { id: 'sellers', label: 'Sellers', icon: Users },
  { id: 'purchases', label: 'Purchases', icon: FolderKanban },
  { id: 'seller-payments', label: 'Seller Payments', icon: Wallet, dividerAfter: true },
  { id: 'inventory', label: 'Inventory', icon: Boxes },
  { id: 'melting', label: 'Melting', icon: Flame, dividerAfter: true },
  { id: 'customers', label: 'Customers', icon: UserCheck },
  { id: 'customer-orders', label: 'Customer Orders', icon: ShoppingBag },
  { id: 'customer-payments', label: 'Customer Payments', icon: CreditCard, dividerAfter: true },
  { id: 'order-list', label: 'Order List', icon: ClipboardList },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function Sidebar({
  activeTab,
  onSelectTab,
  collapsed,
  mobileOpen,
  onCloseMobile,
  businessName,
  userRole,
  onClearAccountants,
}: SidebarProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const visibleItems =
    userRole === 'ACCOUNTANT'
      ? NAV_ITEMS.filter((item) => ACCOUNTANT_TABS.has(item.id))
      : NAV_ITEMS;
  return (
    <>
      <div
        className={`sidebar-overlay ${mobileOpen ? 'open' : ''}`}
        onClick={onCloseMobile}
      />
      <aside className={`sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
        <div className="sidebar-brand">
          <button
            type="button"
            className="brand-logo"
            onClick={() => {
              if (userRole === 'ADMIN' && onClearAccountants) {
                setConfirmReset(true);
              }
            }}
            title={
              userRole === 'ADMIN'
                ? 'Click to remove all registered Accountant accounts'
                : undefined
            }
            style={{
              border: 'none',
              cursor: userRole === 'ADMIN' ? 'pointer' : 'default',
            }}
          >
            <svg width="26" height="26" viewBox="0 0 32 32" fill="none">
              <path
                d="M16 3L20.2 6.8L25.6 6.4L26.6 11.7L30 16L26.6 20.3L25.6 25.6L20.2 25.2L16 29L11.8 25.2L6.4 25.6L5.4 20.3L2 16L5.4 11.7L6.4 6.4L11.8 6.8L16 3Z"
                fill="#EA8C1E"
              />
              <path
                d="M12.5 13.5C13.6 11.5 16.2 10.8 18.2 11.9L19.5 12.6M19.5 18.5C18.4 20.5 15.8 21.2 13.8 20.1L12.5 19.4"
                stroke="#13263B"
                strokeWidth="2.3"
                strokeLinecap="round"
              />
              <circle cx="16" cy="16" r="2.2" fill="#13263B" />
            </svg>
          </button>
          {!collapsed && (
            <div className="brand-text">
              <h1>{businessName.toUpperCase()}</h1>
              <span>Business Management</span>
            </div>
          )}
        </div>

        <nav className="sidebar-nav" aria-label="Main Navigation">
          {visibleItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <div key={item.id}>
                <button
                  type="button"
                  className={`nav-item ${isActive ? 'active' : ''}`}
                  onClick={() => {
                    onSelectTab(item.id);
                    onCloseMobile();
                  }}
                  title={collapsed ? item.label : undefined}
                >
                  <Icon size={18} strokeWidth={2.1} />
                  {!collapsed && <span>{item.label}</span>}
                </button>
                {userRole !== 'ACCOUNTANT' && item.dividerAfter && <div className="nav-divider" />}
              </div>
            );
          })}
        </nav>

        {!collapsed && (
          <div className="sidebar-footer">
            <div>
              <strong>Better Business,</strong>
              <span>Greener Tomorrow.</span>
            </div>
            <Sprout size={18} color="#22c55e" />
          </div>
        )}
      </aside>

      {confirmReset && (
        <div className="modal-backdrop" onClick={() => setConfirmReset(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="card-title">Remove All Accountant Accounts</h3>
              <button
                type="button"
                className="action-icon-btn"
                onClick={() => setConfirmReset(false)}
              >
                <X size={16} />
              </button>
            </div>
            <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              This will delete all registered <strong>Accountant</strong> login accounts from the
              database so no accountant can access the system until re-registered. Your Admin
              account and business data will not be affected.
            </p>
            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setConfirmReset(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary"
                style={{ background: '#dc2626' }}
                onClick={() => {
                  onClearAccountants?.();
                  setConfirmReset(false);
                }}
              >
                Remove All Accountants
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
