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
} from 'lucide-react';
import type { NavTab } from '../types';

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  collapsed: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  businessName: string;
}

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
}: SidebarProps) {
  return (
    <>
      <div
        className={`sidebar-overlay ${mobileOpen ? 'open' : ''}`}
        onClick={onCloseMobile}
      />
      <aside className={`sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-logo" aria-hidden="true">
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
          </div>
          {!collapsed && (
            <div className="brand-text">
              <h1>{businessName.toUpperCase()}</h1>
              <span>Business Manager</span>
            </div>
          )}
        </div>

        <nav className="sidebar-nav" aria-label="Main Navigation">
          {NAV_ITEMS.map((item) => {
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
                {item.dividerAfter && <div className="nav-divider" />}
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
    </>
  );
}
