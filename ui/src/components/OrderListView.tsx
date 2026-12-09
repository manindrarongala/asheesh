import { Calendar, Clock, Package, User } from 'lucide-react';
import { useState } from 'react';
import { formatINR } from '../data/initialData';
import type { CustomerOrder, OrderStatus } from '../types';

interface OrderListViewProps {
  orders: CustomerOrder[];
  searchQuery: string;
  onUpdateOrderStatus: (id: number, status: OrderStatus) => void;
}

function getDeadlineInfo(deadlineStr: string, status: OrderStatus) {
  if (status === 'Delivered') {
    return { label: 'Completed', bg: '#dcfce7', color: '#15803d' };
  }
  const parsed = new Date(deadlineStr);
  if (Number.isNaN(parsed.getTime())) {
    return { label: `Due ${deadlineStr}`, bg: '#f1f5f9', color: '#475569' };
  }
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  parsed.setHours(0, 0, 0, 0);
  const diffDays = Math.ceil((parsed.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return { label: `Overdue by ${Math.abs(diffDays)}d`, bg: '#fee2e2', color: '#b91c1c' };
  }
  if (diffDays === 0) {
    return { label: 'Due Today', bg: '#fef3c7', color: '#b45309' };
  }
  if (diffDays <= 3) {
    return { label: `${diffDays}d left`, bg: '#ffedd5', color: '#c2410c' };
  }
  return { label: `${diffDays}d left`, bg: '#dbeafe', color: '#1d4ed8' };
}

export function OrderListView({
  orders,
  searchQuery,
  onUpdateOrderStatus,
}: OrderListViewProps) {
  const [statusFilter, setStatusFilter] = useState<'ALL' | OrderStatus>('ALL');

  const q = searchQuery.toLowerCase();
  const filtered = orders.filter((o) => {
    const matchesStatus = statusFilter === 'ALL' || o.status === statusFilter;
    const materialsText = o.items.map((i) => i.materialName).join(' ').toLowerCase();
    const matchesQuery =
      o.customer.toLowerCase().includes(q) ||
      materialsText.includes(q) ||
      String(o.id).includes(q);
    return matchesStatus && matchesQuery;
  });

  const pendingCount = orders.filter((o) => o.status !== 'Delivered').length;
  const deliveredCount = orders.filter((o) => o.status === 'Delivered').length;
  const totalValue = orders.reduce((s, o) => s + o.total, 0);
  const totalDue = orders.reduce((s, o) => s + o.due, 0);

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">Order List</h2>
          <p className="page-subtitle">
            Complete overview of every order, materials, quantities, deadlines, and payment status.
          </p>
        </div>
      </div>

      {/* Summary Strip */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: '14px',
          marginBottom: '20px',
        }}
      >
        <div className="card" style={{ padding: '16px' }}>
          <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Total Orders</div>
          <div style={{ fontSize: '22px', fontWeight: 800, marginTop: '4px' }}>{orders.length}</div>
        </div>
        <div className="card" style={{ padding: '16px' }}>
          <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Active / Pending</div>
          <div style={{ fontSize: '22px', fontWeight: 800, color: '#b45309', marginTop: '4px' }}>
            {pendingCount}
          </div>
        </div>
        <div className="card" style={{ padding: '16px' }}>
          <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Delivered</div>
          <div style={{ fontSize: '22px', fontWeight: 800, color: '#15803d', marginTop: '4px' }}>
            {deliveredCount}
          </div>
        </div>
        <div className="card" style={{ padding: '16px' }}>
          <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Total Order Value</div>
          <div style={{ fontSize: '22px', fontWeight: 800, marginTop: '4px' }}>
            {formatINR(totalValue)}
          </div>
        </div>
        <div className="card" style={{ padding: '16px' }}>
          <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Pending Due</div>
          <div style={{ fontSize: '22px', fontWeight: 800, color: '#b91c1c', marginTop: '4px' }}>
            {formatINR(totalDue)}
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="tabs-bar">
        {(['ALL', 'Pending', 'Processing', 'Delivered'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            className={`tab-btn ${statusFilter === tab ? 'active' : ''}`}
            onClick={() => setStatusFilter(tab)}
          >
            {tab === 'ALL' ? `All Orders (${orders.length})` : tab}
          </button>
        ))}
      </div>

      {/* Detailed Order Cards */}
      {filtered.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-muted)' }}>
          No orders to display. Create an order in Customer Orders to track it here.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {filtered.map((order) => {
            const deadlineBadge = getDeadlineInfo(order.deadline, order.status);
            const statusPill =
              order.status === 'Delivered'
                ? 'pill-delivered'
                : order.status === 'Pending'
                  ? 'pill-pending'
                  : 'pill-purchase';

            return (
              <div className="card" key={order.id} style={{ padding: '20px' }}>
                {/* Top Header */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: '12px',
                    flexWrap: 'wrap',
                    paddingBottom: '14px',
                    borderBottom: '1px solid var(--border-light)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '17px', fontWeight: 800 }}>Order #{order.id}</span>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        fontSize: '13.5px',
                        fontWeight: 600,
                        color: 'var(--text-primary)',
                      }}
                    >
                      <User size={15} color="#64748b" /> {order.customer}
                    </span>
                    <span className={`pill ${statusPill}`}>{order.status}</span>
                    <span
                      className="pill"
                      style={{ background: deadlineBadge.bg, color: deadlineBadge.color }}
                    >
                      <Clock size={12} style={{ marginRight: '4px' }} />
                      {deadlineBadge.label}
                    </span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <select
                      className="form-control"
                      style={{ height: '32px', fontSize: '12.5px', width: 'auto' }}
                      value={order.status}
                      onChange={(e) => onUpdateOrderStatus(order.id, e.target.value as OrderStatus)}
                    >
                      <option value="Pending">Pending</option>
                      <option value="Processing">Processing</option>
                      <option value="Delivered">Delivered</option>
                    </select>
                  </div>
                </div>

                {/* Dates & Financials Row */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                    gap: '12px',
                    padding: '14px 0',
                    fontSize: '13px',
                  }}
                >
                  <div>
                    <div style={{ color: 'var(--text-muted)', fontSize: '11.5px' }}>Order Date</div>
                    <div style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: '5px', marginTop: '2px' }}>
                      <Calendar size={13} color="#64748b" /> {order.date}
                    </div>
                  </div>
                  <div>
                    <div style={{ color: 'var(--text-muted)', fontSize: '11.5px' }}>Deadline Date</div>
                    <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: '5px', marginTop: '2px' }}>
                      <Clock size={13} color="#ea8c1e" /> {order.deadline}
                    </div>
                  </div>
                  <div>
                    <div style={{ color: 'var(--text-muted)', fontSize: '11.5px' }}>Total Quantity</div>
                    <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: '5px', marginTop: '2px' }}>
                      <Package size={13} color="#2563eb" /> {order.totalQuantity}
                    </div>
                  </div>
                  <div>
                    <div style={{ color: 'var(--text-muted)', fontSize: '11.5px' }}>Total Amount</div>
                    <div style={{ fontWeight: 700, marginTop: '2px' }}>{formatINR(order.total)}</div>
                  </div>
                  <div>
                    <div style={{ color: 'var(--text-muted)', fontSize: '11.5px' }}>Paid Amount</div>
                    <div style={{ fontWeight: 700, color: '#15803d', marginTop: '2px' }}>
                      {formatINR(order.paid)}
                    </div>
                  </div>
                  <div>
                    <div style={{ color: 'var(--text-muted)', fontSize: '11.5px' }}>Due Amount</div>
                    <div
                      style={{
                        fontWeight: 700,
                        color: order.due > 0 ? '#b45309' : 'var(--text-secondary)',
                        marginTop: '2px',
                      }}
                    >
                      {formatINR(order.due)}
                    </div>
                  </div>
                </div>

                {/* Itemized Materials Table */}
                <div className="table-wrap" style={{ background: '#f8fafc', borderRadius: '10px', padding: '6px' }}>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Material</th>
                        <th>Quantity</th>
                        <th>Unit</th>
                        <th>Rate</th>
                        <th>Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {order.items.map((it) => (
                        <tr key={it.id}>
                          <td style={{ fontWeight: 600 }}>{it.materialName}</td>
                          <td>{it.quantity}</td>
                          <td>{it.unit}</td>
                          <td>{formatINR(it.rate)}</td>
                          <td style={{ fontWeight: 700 }}>{formatINR(it.amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
