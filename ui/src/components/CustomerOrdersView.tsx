import { ChevronLeft, ChevronRight, Eye, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { formatINR } from '../data/initialData';
import type { CustomerOrder, CustomerOrderItem, OrderStatus, Party } from '../types';

interface CustomerOrdersViewProps {
  orders: CustomerOrder[];
  customers: Party[];
  finishedProducts: string[];
  searchQuery: string;
  openCreateModal: boolean;
  onOpenCreateModal: () => void;
  onCloseCreateModal: () => void;
  onAddOrder: (order: Omit<CustomerOrder, 'id'>) => void;
  onUpdateOrder: (id: number, updated: Omit<CustomerOrder, 'id'>) => void;
  onUpdateOrderStatus: (id: number, status: OrderStatus) => void;
}

interface DraftOrderItem {
  materialName: string;
  quantity: string;
  unit: 'KG' | 'PCS' | 'MT';
  rate: string;
}

export function CustomerOrdersView({
  orders,
  customers,
  finishedProducts,
  searchQuery,
  openCreateModal,
  onOpenCreateModal,
  onCloseCreateModal,
  onAddOrder,
  onUpdateOrder,
  onUpdateOrderStatus,
}: CustomerOrdersViewProps) {
  const [customerId, setCustomerId] = useState(customers[0]?.id ?? '');
  const [date, setDate] = useState('2026-12-08');
  const [deadline, setDeadline] = useState('2026-12-15');
  const [paid, setPaid] = useState('2000');
  const [paymentMethod, setPaymentMethod] = useState<'Cash' | 'UPI' | 'Bank Transfer'>('Cash');
  const [draftItems, setDraftItems] = useState<DraftOrderItem[]>([
    { materialName: finishedProducts[0] ?? 'Iron', quantity: '10', unit: 'KG', rate: '50' },
  ]);

  const [viewOrder, setViewOrder] = useState<CustomerOrder | null>(null);
  const [editOrder, setEditOrder] = useState<CustomerOrder | null>(null);
  const [editCustomerId, setEditCustomerId] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editDeadline, setEditDeadline] = useState('');
  const [editStatus, setEditStatus] = useState<OrderStatus>('Pending');
  const [editPaid, setEditPaid] = useState('');
  const [editPaymentMethod, setEditPaymentMethod] = useState<'Cash' | 'UPI' | 'Bank Transfer'>('Cash');
  const [editItems, setEditItems] = useState<DraftOrderItem[]>([]);

  const filtered = orders.filter((o) => {
    const q = searchQuery.toLowerCase();
    const itemsText = o.items.map((i) => i.materialName).join(' ').toLowerCase();
    return (
      o.customer.toLowerCase().includes(q) ||
      itemsText.includes(q) ||
      String(o.id).includes(q)
    );
  });

  const buildComputedItems = (rows: DraftOrderItem[]): CustomerOrderItem[] =>
    rows.map((d, idx) => {
      const qty = Math.max(0, Number(d.quantity) || 0);
      const rate = Math.max(0, Number(d.rate) || 0);
      return {
        id: Date.now() + idx,
        materialName: d.materialName.trim() || 'Material',
        quantity: qty,
        unit: d.unit,
        rate,
        amount: qty * rate,
      };
    });

  const computedItems = buildComputedItems(draftItems);
  const computedTotalQty = computedItems.reduce((s, i) => s + i.quantity, 0);
  const computedTotalAmt = computedItems.reduce((s, i) => s + i.amount, 0);

  const computedEditItems = buildComputedItems(editItems);
  const computedEditQty = computedEditItems.reduce((s, i) => s + i.quantity, 0);
  const computedEditAmt = computedEditItems.reduce((s, i) => s + i.amount, 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (computedItems.length === 0) return;
    const chosenCustomer = customers.find((c) => c.id === customerId) ?? customers[0];
    if (!chosenCustomer) return;
    const paidVal = Math.min(computedTotalAmt, Math.max(0, Number(paid) || 0));
    onAddOrder({
      customerId: chosenCustomer.id,
      customer: chosenCustomer.name,
      items: computedItems,
      totalQuantity: computedTotalQty,
      date,
      deadline,
      total: computedTotalAmt,
      paid: paidVal,
      due: Math.max(0, computedTotalAmt - paidVal),
      status: 'Pending',
    });
    onCloseCreateModal();
  };

  const openEditModal = (o: CustomerOrder) => {
    setEditOrder(o);
    const matched = customers.find((c) => c.id === o.customerId || c.name === o.customer);
    setEditCustomerId(matched?.id ?? customers[0]?.id ?? '');
    setEditDate(o.date);
    setEditDeadline(o.deadline);
    setEditStatus(o.status);
    setEditPaid(String(o.paid));
    setEditPaymentMethod('Cash');
    setEditItems(
      o.items.map((it) => ({
        materialName: it.materialName,
        quantity: String(it.quantity),
        unit: it.unit,
        rate: String(it.rate),
      }))
    );
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editOrder || computedEditItems.length === 0) return;
    const chosenCustomer = customers.find((c) => c.id === editCustomerId) ?? customers[0];
    if (!chosenCustomer) return;
    const paidVal = Math.min(computedEditAmt, Math.max(0, Number(editPaid) || 0));
    onUpdateOrder(editOrder.id, {
      customerId: chosenCustomer.id,
      customer: chosenCustomer.name,
      items: computedEditItems,
      totalQuantity: computedEditQty,
      date: editDate,
      deadline: editDeadline,
      total: computedEditAmt,
      paid: paidVal,
      due: Math.max(0, computedEditAmt - paidVal),
      status: editStatus,
    });
    setEditOrder(null);
  };

  const updateDraftItem = (index: number, patch: Partial<DraftOrderItem>) => {
    setDraftItems((prev) => prev.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">Customer Orders</h2>
          <p className="page-subtitle">
            Manage multi-material customer orders, unit quantities (KG / PCS), and dues.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={onOpenCreateModal}>
          <Plus size={16} /> New Order
        </button>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Customer</th>
                <th>Materials (Items)</th>
                <th>Total Qty</th>
                <th>Date</th>
                <th>Deadline</th>
                <th>Total</th>
                <th>Paid</th>
                <th>Due</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((o) => {
                const pillClass =
                  o.status === 'Delivered'
                    ? 'pill-delivered'
                    : o.status === 'Pending'
                      ? 'pill-pending'
                      : 'pill-purchase';

                return (
                  <tr key={o.id}>
                    <td style={{ fontWeight: 600 }}>{o.id}</td>
                    <td style={{ fontWeight: 600 }}>{o.customer}</td>
                    <td>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                        {o.items.map((it) => (
                          <span
                            key={it.id}
                            style={{
                              fontSize: '12px',
                              padding: '2px 8px',
                              borderRadius: '6px',
                              background: '#f1f5f9',
                              color: 'var(--text-primary)',
                              fontWeight: 500,
                            }}
                          >
                            {it.materialName}: {it.quantity} {it.unit}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td style={{ fontWeight: 600 }}>{o.totalQuantity}</td>
                    <td>{o.date}</td>
                    <td>{o.deadline}</td>
                    <td style={{ fontWeight: 600 }}>{formatINR(o.total)}</td>
                    <td>{formatINR(o.paid)}</td>
                    <td style={{ fontWeight: 600, color: o.due > 0 ? '#b45309' : 'var(--text-secondary)' }}>
                      {formatINR(o.due)}
                    </td>
                    <td>
                      <span className={`pill ${pillClass}`}>{o.status}</span>
                    </td>
                    <td>
                      <div className="table-actions">
                        <button
                          type="button"
                          className="action-icon-btn action-btn-view"
                          title="View Order Items"
                          onClick={() => setViewOrder(o)}
                        >
                          <Eye size={15} />
                        </button>
                        <button
                          type="button"
                          className="action-icon-btn action-btn-edit"
                          title="Edit Order"
                          onClick={() => openEditModal(o)}
                        >
                          <Pencil size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={11} style={{ textAlign: 'center', padding: '28px', color: 'var(--text-muted)' }}>
                    No customer orders found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="table-footer">
          <span>
            Showing 1–{filtered.length} of {filtered.length}
          </span>
          <div className="pagination">
            <button type="button" className="page-btn" aria-label="Previous page">
              <ChevronLeft size={14} />
            </button>
            <button type="button" className="page-btn active">
              1
            </button>
            <button type="button" className="page-btn" aria-label="Next page">
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* Create Multi-Item Order Modal */}
      {openCreateModal && (
        <div className="modal-backdrop" onClick={onCloseCreateModal}>
          <div
            className="modal-card"
            style={{ maxWidth: '640px' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h3 className="card-title">New Customer Order</h3>
              <button type="button" className="action-icon-btn" onClick={onCloseCreateModal}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-grid" style={{ marginBottom: '16px' }}>
                <div className="form-group">
                  <label className="form-label">Customer</label>
                  <select
                    className="form-control"
                    value={customerId || customers[0]?.id || ''}
                    onChange={(e) => setCustomerId(e.target.value)}
                    required
                  >
                    {customers.length === 0 && <option value="">No customers added yet</option>}
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} (#{c.id} • {c.phone})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Order Date</label>
                  <input
                    type="date"
                    className="form-control"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Deadline Date</label>
                  <input
                    type="date"
                    className="form-control"
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Paid Amount (₹)</label>
                  <input
                    type="number"
                    min="0"
                    className="form-control"
                    value={paid}
                    onChange={(e) => setPaid(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Payment Method</label>
                  <select
                    className="form-control"
                    value={paymentMethod}
                    onChange={(e) =>
                      setPaymentMethod(e.target.value as 'Cash' | 'UPI' | 'Bank Transfer')
                    }
                  >
                    <option value="Cash">Cash</option>
                    <option value="UPI">UPI</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                  </select>
                </div>
              </div>

              <div style={{ marginBottom: '12px' }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '8px',
                  }}
                >
                  <span className="form-label">Order Materials (customer_order_items)</span>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() =>
                      setDraftItems((prev) => [
                        ...prev,
                        { materialName: 'Iron', quantity: '1', unit: 'KG', rate: '50' },
                      ])
                    }
                  >
                    <Plus size={14} /> Add Material
                  </button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {draftItems.map((item, idx) => {
                    const lineAmount = (Number(item.quantity) || 0) * (Number(item.rate) || 0);
                    return (
                      <div
                        key={idx}
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'minmax(0, 1.4fr) minmax(0, 0.7fr) minmax(0, 0.7fr) minmax(0, 0.7fr) auto auto',
                          gap: '8px',
                          alignItems: 'center',
                        }}
                      >
                        <input
                          type="text"
                          className="form-control"
                          placeholder="Material (e.g. Iron)"
                          value={item.materialName}
                          onChange={(e) => updateDraftItem(idx, { materialName: e.target.value })}
                          required
                        />
                        <input
                          type="number"
                          min="0.01"
                          step="any"
                          className="form-control"
                          placeholder="Qty"
                          value={item.quantity}
                          onChange={(e) => updateDraftItem(idx, { quantity: e.target.value })}
                          required
                        />
                        <select
                          className="form-control"
                          value={item.unit}
                          onChange={(e) =>
                            updateDraftItem(idx, { unit: e.target.value as 'KG' | 'PCS' | 'MT' })
                          }
                        >
                          <option value="KG">KG</option>
                          <option value="PCS">PCS</option>
                          <option value="MT">MT</option>
                        </select>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          className="form-control"
                          placeholder="Rate ₹"
                          value={item.rate}
                          onChange={(e) => updateDraftItem(idx, { rate: e.target.value })}
                          required
                        />
                        <div style={{ fontSize: '13px', fontWeight: 700, textAlign: 'right' }}>
                          {formatINR(lineAmount)}
                        </div>
                        <button
                          type="button"
                          className="action-icon-btn"
                          disabled={draftItems.length === 1}
                          onClick={() =>
                            setDraftItems((prev) => prev.filter((_, i) => i !== idx))
                          }
                          title="Remove item"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div
                style={{
                  padding: '10px 14px',
                  borderRadius: '10px',
                  background: '#f8fafc',
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: '13.5px',
                  fontWeight: 600,
                }}
              >
                <span>Total Quantity: {computedTotalQty}</span>
                <span>Total Amount: {formatINR(computedTotalAmt)}</span>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={onCloseCreateModal}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Order
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Order Details Modal */}
      {viewOrder && (
        <div className="modal-backdrop" onClick={() => setViewOrder(null)}>
          <div
            className="modal-card"
            style={{ maxWidth: '580px' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h3 className="card-title">
                Order #{viewOrder.id} — {viewOrder.customer}
              </h3>
              <button
                type="button"
                className="action-icon-btn"
                onClick={() => setViewOrder(null)}
              >
                <X size={16} />
              </button>
            </div>

            <div className="table-wrap" style={{ marginBottom: '16px' }}>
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
                  {viewOrder.items.map((it) => (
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

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '13.5px',
                marginBottom: '16px',
                padding: '10px 12px',
                borderRadius: '8px',
                background: '#f8fafc',
              }}
            >
              <span>Total: <strong>{formatINR(viewOrder.total)}</strong></span>
              <span>Paid: <strong>{formatINR(viewOrder.paid)}</strong></span>
              <span>Due: <strong style={{ color: '#b45309' }}>{formatINR(viewOrder.due)}</strong></span>
            </div>

            <div className="form-group">
              <label className="form-label">Update Order Status</label>
              <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                {(['Pending', 'Processing', 'Delivered'] as OrderStatus[]).map((st) => (
                  <button
                    key={st}
                    type="button"
                    className={`btn btn-sm ${viewOrder.status === st ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => {
                      onUpdateOrderStatus(viewOrder.id, st);
                      setViewOrder(null);
                    }}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setViewOrder(null)}>
                Close
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  const target = viewOrder;
                  setViewOrder(null);
                  openEditModal(target);
                }}
              >
                Edit Order
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Full Edit Order Modal */}
      {editOrder && (
        <div className="modal-backdrop" onClick={() => setEditOrder(null)}>
          <div
            className="modal-card"
            style={{ maxWidth: '660px' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h3 className="card-title">
                Edit Order #{editOrder.id} — {editOrder.customer}
              </h3>
              <button
                type="button"
                className="action-icon-btn"
                onClick={() => setEditOrder(null)}
              >
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSaveEdit}>
              <div className="form-grid" style={{ marginBottom: '16px' }}>
                <div className="form-group">
                  <label className="form-label">Customer</label>
                  <select
                    className="form-control"
                    value={editCustomerId}
                    onChange={(e) => setEditCustomerId(e.target.value)}
                    required
                  >
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} (#{c.id} • {c.phone})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Order Status</label>
                  <select
                    className="form-control"
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as OrderStatus)}
                  >
                    <option value="Pending">Pending</option>
                    <option value="Processing">Processing</option>
                    <option value="Delivered">Delivered</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Order Date</label>
                  <input
                    type="date"
                    className="form-control"
                    value={editDate}
                    onChange={(e) => setEditDate(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Deadline Date</label>
                  <input
                    type="date"
                    className="form-control"
                    value={editDeadline}
                    onChange={(e) => setEditDeadline(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Paid Amount (₹)</label>
                  <input
                    type="number"
                    min="0"
                    max={computedEditAmt}
                    className="form-control"
                    value={editPaid}
                    onChange={(e) => setEditPaid(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Payment Method</label>
                  <select
                    className="form-control"
                    value={editPaymentMethod}
                    onChange={(e) =>
                      setEditPaymentMethod(e.target.value as 'Cash' | 'UPI' | 'Bank Transfer')
                    }
                  >
                    <option value="Cash">Cash</option>
                    <option value="UPI">UPI</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                  </select>
                </div>
              </div>

              <div style={{ marginBottom: '12px' }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '8px',
                  }}
                >
                  <span className="form-label">Order Materials</span>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() =>
                      setEditItems((prev) => [
                        ...prev,
                        { materialName: 'Iron', quantity: '1', unit: 'KG', rate: '50' },
                      ])
                    }
                  >
                    <Plus size={14} /> Add Material
                  </button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {editItems.map((item, idx) => {
                    const lineAmount = (Number(item.quantity) || 0) * (Number(item.rate) || 0);
                    return (
                      <div
                        key={idx}
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'minmax(0, 1.4fr) minmax(0, 0.7fr) minmax(0, 0.7fr) minmax(0, 0.7fr) auto auto',
                          gap: '8px',
                          alignItems: 'center',
                        }}
                      >
                        <input
                          type="text"
                          className="form-control"
                          value={item.materialName}
                          onChange={(e) =>
                            setEditItems((prev) =>
                              prev.map((it, i) =>
                                i === idx ? { ...it, materialName: e.target.value } : it
                              )
                            )
                          }
                          required
                        />
                        <input
                          type="number"
                          min="0.01"
                          step="any"
                          className="form-control"
                          value={item.quantity}
                          onChange={(e) =>
                            setEditItems((prev) =>
                              prev.map((it, i) =>
                                i === idx ? { ...it, quantity: e.target.value } : it
                              )
                            )
                          }
                          required
                        />
                        <select
                          className="form-control"
                          value={item.unit}
                          onChange={(e) =>
                            setEditItems((prev) =>
                              prev.map((it, i) =>
                                i === idx
                                  ? { ...it, unit: e.target.value as 'KG' | 'PCS' | 'MT' }
                                  : it
                              )
                            )
                          }
                        >
                          <option value="KG">KG</option>
                          <option value="PCS">PCS</option>
                          <option value="MT">MT</option>
                        </select>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          className="form-control"
                          value={item.rate}
                          onChange={(e) =>
                            setEditItems((prev) =>
                              prev.map((it, i) =>
                                i === idx ? { ...it, rate: e.target.value } : it
                              )
                            )
                          }
                          required
                        />
                        <div style={{ fontSize: '13px', fontWeight: 700, textAlign: 'right' }}>
                          {formatINR(lineAmount)}
                        </div>
                        <button
                          type="button"
                          className="action-icon-btn"
                          disabled={editItems.length === 1}
                          onClick={() =>
                            setEditItems((prev) => prev.filter((_, i) => i !== idx))
                          }
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div
                style={{
                  padding: '10px 14px',
                  borderRadius: '10px',
                  background: '#f8fafc',
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: '13.5px',
                  fontWeight: 600,
                }}
              >
                <span>Total Quantity: {computedEditQty}</span>
                <span>Total Amount: {formatINR(computedEditAmt)}</span>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setEditOrder(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
