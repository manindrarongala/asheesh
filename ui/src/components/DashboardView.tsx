import {
  ArrowRight,
  Box,
  Calendar,
  ChevronDown,
  Flame,
  Package,
  ShoppingCart,
  TrendingUp,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import { useState } from 'react';
import { formatINR } from '../data/initialData';
import type { ActivityItem, NavTab } from '../types';

interface DashboardViewProps {
  totalPurchases: number;
  totalSales: number;
  rawScrapKg: number;
  finishedStockKg: number;
  sellerDues: number;
  customerDues: number;
  activities: ActivityItem[];
  onNavigate: (tab: NavTab) => void;
  onQuickAction: (action: 'purchase' | 'melting' | 'order') => void;
}

const DATE_RANGES = ['Dec 1 – Dec 31, 2026', 'Nov 1 – Nov 30, 2026', 'Q4 2026 (Oct – Dec)'];

export function DashboardView({
  totalPurchases,
  totalSales,
  rawScrapKg,
  finishedStockKg,
  sellerDues,
  customerDues,
  activities,
  onNavigate,
  onQuickAction,
}: DashboardViewProps) {
  const [dateRange, setDateRange] = useState(DATE_RANGES[0]);
  const [showAllActivity, setShowAllActivity] = useState(false);

  const totalStock = rawScrapKg + finishedStockKg;
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const rawRatio = totalStock > 0 ? rawScrapKg / totalStock : 0;
  const rawArc = totalStock > 0 ? circumference * rawRatio : 0;
  const finishedArc = totalStock > 0 ? circumference - rawArc : 0;

  const visibleActivities = showAllActivity ? activities : activities.slice(0, 4);

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">Dashboard</h2>
          <p className="page-subtitle">Welcome back! Here&apos;s your business overview.</p>
        </div>

        <div style={{ position: 'relative' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              background: '#ffffff',
              border: '1px solid var(--border-light)',
              borderRadius: '10px',
              padding: '8px 14px',
              fontSize: '13px',
              fontWeight: 600,
              color: 'var(--text-primary)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <Calendar size={15} color="#64748b" />
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              style={{
                border: 'none',
                background: 'transparent',
                fontWeight: 600,
                fontSize: '13px',
                color: 'var(--text-primary)',
                outline: 'none',
                cursor: 'pointer',
              }}
            >
              {DATE_RANGES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
            <ChevronDown size={14} color="#64748b" />
          </div>
        </div>
      </div>

      {/* 6 KPI Summary Cards */}
      <div className="kpi-grid">
        <div className="kpi-card amber" onClick={() => onNavigate('purchases')}>
          <div className="kpi-icon-badge">
            <ShoppingCart size={18} color="#ea8c1e" />
          </div>
          <div className="kpi-label">Total Purchases</div>
          <div className="kpi-value-row">
            <span className="kpi-value">{formatINR(totalPurchases)}</span>
            {totalPurchases > 0 && <span className="kpi-trend">↑ 12%</span>}
          </div>
        </div>

        <div className="kpi-card green" onClick={() => onNavigate('customer-orders')}>
          <div className="kpi-icon-badge">
            <TrendingUp size={18} color="#16a34a" />
          </div>
          <div className="kpi-label">Total Sales</div>
          <div className="kpi-value-row">
            <span className="kpi-value">{formatINR(totalSales)}</span>
            {totalSales > 0 && <span className="kpi-trend">↑ 18%</span>}
          </div>
        </div>

        <div className="kpi-card blue" onClick={() => onNavigate('inventory')}>
          <div className="kpi-icon-badge">
            <Box size={18} color="#0284c7" />
          </div>
          <div className="kpi-label">Raw Scrap Stock</div>
          <div className="kpi-value-row">
            <span className="kpi-value">{rawScrapKg.toLocaleString('en-IN')} KG</span>
          </div>
        </div>

        <div className="kpi-card purple" onClick={() => onNavigate('inventory')}>
          <div className="kpi-icon-badge">
            <Package size={18} color="#7c3aed" />
          </div>
          <div className="kpi-label">Finished Stock</div>
          <div className="kpi-value-row">
            <span className="kpi-value">{finishedStockKg.toLocaleString('en-IN')} KG</span>
          </div>
        </div>

        <div className="kpi-card peach" onClick={() => onNavigate('seller-payments')}>
          <div className="kpi-icon-badge">
            <Users size={18} color="#ea580c" />
          </div>
          <div className="kpi-label">Seller Dues</div>
          <div className="kpi-value-row">
            <span className="kpi-value">{formatINR(sellerDues)}</span>
          </div>
        </div>

        <div className="kpi-card teal" onClick={() => onNavigate('customer-payments')}>
          <div className="kpi-icon-badge">
            <UserCheck size={18} color="#0d9488" />
          </div>
          <div className="kpi-label">Customer Dues</div>
          <div className="kpi-value-row">
            <span className="kpi-value">{formatINR(customerDues)}</span>
          </div>
        </div>
      </div>

      {/* Main 2-column content */}
      <div className="dashboard-grid">
        {/* Left Column */}
        <div className="dashboard-col">
          {/* Quick Actions */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Quick Actions</h3>
            </div>
            <div className="quick-actions-grid">
              <button
                type="button"
                className="quick-action-btn"
                onClick={() => onQuickAction('purchase')}
              >
                <div
                  style={{
                    width: '44px',
                    height: '44px',
                    borderRadius: '12px',
                    background: '#fff7ed',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <ShoppingCart size={22} color="#ea8c1e" />
                </div>
                <span>New Purchase</span>
              </button>

              <button
                type="button"
                className="quick-action-btn"
                onClick={() => onQuickAction('melting')}
              >
                <div
                  style={{
                    width: '44px',
                    height: '44px',
                    borderRadius: '12px',
                    background: '#fef3c7',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Flame size={22} color="#d97706" />
                </div>
                <span>New Melting</span>
              </button>

              <button
                type="button"
                className="quick-action-btn"
                onClick={() => onQuickAction('order')}
              >
                <div
                  style={{
                    width: '44px',
                    height: '44px',
                    borderRadius: '12px',
                    background: '#eff6ff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Users size={22} color="#2563eb" />
                </div>
                <span>New Customer Order</span>
              </button>
            </div>
          </div>

          {/* Recent Activity */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Recent Activity</h3>
              <button
                type="button"
                onClick={() => setShowAllActivity((prev) => !prev)}
                style={{
                  border: 'none',
                  background: 'none',
                  color: 'var(--text-secondary)',
                  fontSize: '12.5px',
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  cursor: 'pointer',
                }}
              >
                {showAllActivity ? 'Show Less' : 'View All'} <ArrowRight size={14} />
              </button>
            </div>

            <div className="activity-list">
              {visibleActivities.length === 0 && (
                <div style={{ padding: '24px', textAlign: 'center', fontSize: '13.5px', color: 'var(--text-muted)' }}>
                  No activity yet. Add sellers, purchases, melting batches, or orders to get started.
                </div>
              )}
              {visibleActivities.map((act) => {
                const iconMap = {
                  Purchase: { bg: '#dbeafe', color: '#1d4ed8', Icon: ShoppingCart, pill: 'pill-purchase' },
                  Melting: { bg: '#ede9fe', color: '#6d28d9', Icon: Flame, pill: 'pill-melting' },
                  Order: { bg: '#dcfce7', color: '#15803d', Icon: ShoppingCart, pill: 'pill-order' },
                  Payment: { bg: '#fef3c7', color: '#b45309', Icon: Wallet, pill: 'pill-payment' },
                }[act.category];
                const IconComp = iconMap.Icon;

                return (
                  <div className="activity-item" key={act.id}>
                    <div className="activity-left">
                      <div
                        className="activity-icon"
                        style={{ background: iconMap.bg, color: iconMap.color }}
                      >
                        <IconComp size={16} />
                      </div>
                      <span className="activity-title">{act.title}</span>
                    </div>
                    <div className="activity-right">
                      <span className="activity-time">{act.time}</span>
                      <span className={`pill ${iconMap.pill}`}>{act.category}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column */}
        <div className="dashboard-col">
          {/* Stock Summary */}
          <div className="card">
            <div className="card-header" style={{ marginBottom: '10px' }}>
              <h3 className="card-title">Stock Summary</h3>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '12px' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: 'var(--text-secondary)' }}>
                  <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#3b82f6' }} />
                  Raw Scrap
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: 'var(--text-secondary)' }}>
                  <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#ea8c1e' }} />
                  Finished Products
                </span>
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-around',
                gap: '16px',
                flexWrap: 'wrap',
                padding: '8px 0',
              }}
            >
              <div style={{ position: 'relative', width: '140px', height: '140px' }}>
                <svg width="140" height="140" viewBox="0 0 140 140">
                  <circle
                    cx="70"
                    cy="70"
                    r={radius}
                    fill="none"
                    stroke="#f1f5f9"
                    strokeWidth="20"
                  />
                  <circle
                    cx="70"
                    cy="70"
                    r={radius}
                    fill="none"
                    stroke="#3b82f6"
                    strokeWidth="20"
                    strokeDasharray={`${rawArc} ${circumference}`}
                    strokeDashoffset={circumference * 0.25}
                    strokeLinecap="butt"
                  />
                  <circle
                    cx="70"
                    cy="70"
                    r={radius}
                    fill="none"
                    stroke="#ea8c1e"
                    strokeWidth="20"
                    strokeDasharray={`${finishedArc} ${circumference}`}
                    strokeDashoffset={circumference * 0.25 - rawArc}
                    strokeLinecap="butt"
                  />
                </svg>
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    textAlign: 'center',
                  }}
                >
                  <strong style={{ fontSize: '15px', fontWeight: 800 }}>
                    {totalStock.toLocaleString('en-IN')} KG
                  </strong>
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Total Stock</span>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                    <span style={{ width: '9px', height: '9px', borderRadius: '50%', background: '#3b82f6' }} />
                    Raw Scrap
                  </div>
                  <div style={{ fontSize: '18px', fontWeight: 800, marginTop: '2px' }}>
                    {rawScrapKg.toLocaleString('en-IN')} KG
                  </div>
                </div>

                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                    <span style={{ width: '9px', height: '9px', borderRadius: '50%', background: '#ea8c1e' }} />
                    Finished Products
                  </div>
                  <div style={{ fontSize: '18px', fontWeight: 800, marginTop: '2px' }}>
                    {finishedStockKg.toLocaleString('en-IN')} KG
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Promo Banner */}
          <div className="promo-banner">
            <h3>Manage Your Scrap Business Smarter &amp; Easier</h3>
            <div className="promo-tagline">Track &bull; Process &bull; Grow</div>
            <svg className="promo-art" viewBox="0 0 220 160" fill="none" aria-hidden="true">
              <path d="M20 155 Q70 110 120 130 Q175 100 220 140 L220 160 L20 160 Z" fill="#0d1b2a" opacity="0.7" />
              <path d="M60 155 Q110 115 160 135 Q195 118 220 145 L220 160 L60 160 Z" fill="#334155" opacity="0.6" />
              {/* Excavator */}
              <rect x="125" y="102" width="52" height="22" rx="6" fill="#ea8c1e" />
              <rect x="135" y="84" width="26" height="20" rx="4" fill="#f59e0b" />
              <rect x="139" y="88" width="14" height="12" rx="2" fill="#1e293b" />
              <rect x="120" y="124" width="60" height="12" rx="6" fill="#0f172a" />
              <path d="M128 106 L88 66 L54 92" stroke="#f59e0b" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M46 88 L58 98 L44 106 Z" fill="#cbd5e1" />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
