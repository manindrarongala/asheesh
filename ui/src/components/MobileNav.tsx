import { BarChart3, ClipboardList, Home, MoreHorizontal, ShoppingBag, UserCheck } from 'lucide-react';
import type { NavTab } from '../types';

interface MobileNavProps {
  activeTab: NavTab;
  userRole: string;
  onSelectTab: (tab: NavTab) => void;
  onOpenMenu: () => void;
}

export function MobileNav({ activeTab, userRole, onSelectTab, onOpenMenu }: MobileNavProps) {
  const isAccountant = userRole === 'ACCOUNTANT';
  return (
    <nav className="mobile-bottom-nav" aria-label="Mobile Navigation">
      <button
        type="button"
        className={`mobile-nav-btn ${activeTab === (isAccountant ? 'customers' : 'dashboard') ? 'active' : ''}`}
        onClick={() => onSelectTab(isAccountant ? 'customers' : 'dashboard')}
      >
        {isAccountant ? <UserCheck size={19} /> : <Home size={19} />}
        <span>{isAccountant ? 'Customers' : 'Home'}</span>
      </button>
      <button
        type="button"
        className={`mobile-nav-btn ${activeTab === 'customer-orders' ? 'active' : ''}`}
        onClick={() => onSelectTab('customer-orders')}
      >
        <ShoppingBag size={19} />
        <span>Orders</span>
      </button>
      <button
        type="button"
        className={`mobile-nav-btn ${activeTab === (isAccountant ? 'order-list' : 'reports') ? 'active' : ''}`}
        onClick={() => onSelectTab(isAccountant ? 'order-list' : 'reports')}
      >
        {isAccountant ? <ClipboardList size={19} /> : <BarChart3 size={19} />}
        <span>{isAccountant ? 'Order List' : 'Reports'}</span>
      </button>
      <button type="button" className="mobile-nav-btn" onClick={onOpenMenu}>
        <MoreHorizontal size={19} />
        <span>More</span>
      </button>
    </nav>
  );
}
