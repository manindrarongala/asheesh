import { BarChart3, Home, MoreHorizontal, ShoppingBag } from 'lucide-react';
import type { NavTab } from '../types';

interface MobileNavProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onOpenMenu: () => void;
}

export function MobileNav({ activeTab, onSelectTab, onOpenMenu }: MobileNavProps) {
  return (
    <nav className="mobile-bottom-nav" aria-label="Mobile Navigation">
      <button
        type="button"
        className={`mobile-nav-btn ${activeTab === 'dashboard' ? 'active' : ''}`}
        onClick={() => onSelectTab('dashboard')}
      >
        <Home size={19} />
        <span>Home</span>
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
        className={`mobile-nav-btn ${activeTab === 'reports' ? 'active' : ''}`}
        onClick={() => onSelectTab('reports')}
      >
        <BarChart3 size={19} />
        <span>Reports</span>
      </button>
      <button type="button" className="mobile-nav-btn" onClick={onOpenMenu}>
        <MoreHorizontal size={19} />
        <span>More</span>
      </button>
    </nav>
  );
}
