import { ChevronLeft, ChevronRight, Eye, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { formatINR } from '../data/initialData';
import type { Party, Purchase, PurchaseItem } from '../types';

interface PurchasesViewProps {
  purchases: Purchase[];
  sellers: Party[];
  rawMaterials: string[];
  searchQuery: string;
  openCreateModal: boolean;
  onCloseCreateModal: () => void;
  onOpenCreateModal: () => void;
  onAddPurchase: (purchase: Omit<Purchase, 'id' | 'due' | 'status'>) => void;
  onUpdatePurchase: (id: number, updated: Omit<Purchase, 'id' | 'due' | 'status'>) => void;
}

interface DraftPurchaseItem {
  material: string;
  quantityKg: string;
  rate: string;
}

export function PurchasesView({
  purchases,
  sellers,
  rawMaterials,
  searchQuery,
  openCreateModal,
  onCloseCreateModal,
  onOpenCreateModal,
  onAddPurchase,
  onUpdatePurchase,
}: PurchasesViewProps) {
  const [sellerId, setSellerId] = useState(sellers[0]?.id ?? '');
  const [date, setDate] = useState('2026-12-08');
  const [paid, setPaid] = useState('2000');
  const [draftItems, setDraftItems] = useState<DraftPurchaseItem[]>([
    { material: rawMaterials[0] ?? 'Iron', quantityKg: '100', rate: '40' },
  ]);

  const [viewPurchase, setViewPurchase] = useState<Purchase | null>(null);
  const [editPurchase, setEditPurchase] = useState<Purchase | null>(null);
  const [editSellerId, setEditSellerId] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editPaid, setEditPaid] = useState('');
  const [editItems, setEditItems] = useState<DraftPurchaseItem[]>([]);

  const filtered = purchases.filter((p) => {
    const q = searchQuery.toLowerCase();
    const materialsText = p.items.map((i) => i.material).join(' ').toLowerCase();
    return (
      p.seller.toLowerCase().includes(q) ||
      materialsText.includes(q) ||
      String(p.id).includes(q)
    );
  });

  const computedItems: PurchaseItem[] = draftItems.map((d, idx) => {
    const qty = Math.max(0, Number(d.quantityKg) || 0);
    const rate = Math.max(0, Number(d.rate) || 0);
    return {
      id: Date.now() + idx,
      material: d.material,
      quantityKg: qty,
      rate,
      amount: qty * rate,
    };
  });
  const computedTotal = computedItems.reduce((s, i) => s + i.amount, 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (computedItems.length === 0) return;
    const chosenSeller = sellers.find((s) => s.id === sellerId) ?? sellers[0];
    if (!chosenSeller) return;
    const paidVal = Math.min(computedTotal, Math.max(0, Number(paid) || 0));
    onAddPurchase({
      sellerId: chosenSeller.id,
      seller: chosenSeller.name,
      items: computedItems,
      date,
      totalAmount: computedTotal,
      paid: paidVal,
    });
    onCloseCreateModal();
  };

  const openEditModal = (p: Purchase) => {
    setEditPurchase(p);
    const matched = sellers.find((s) => s.id === p.sellerId || s.name === p.seller);
    setEditSellerId(matched?.id ?? sellers[0]?.id ?? '');
    setEditDate(p.date);
    setEditPaid(String(p.paid));
    setEditItems(
      p.items.map((it) => ({
        material: it.material,
        quantityKg: String(it.quantityKg),
        rate: String(it.rate),
      }))
    );
  };

  const computedEditItems: PurchaseItem[] = editItems.map((d, idx) => {
    const qty = Math.max(0, Number(d.quantityKg) || 0);
    const rate = Math.max(0, Number(d.rate) || 0);
    return {
      id: Date.now() + idx,
      material: d.material,
      quantityKg: qty,
      rate,
      amount: qty * rate,
    };
  });
  const computedEditTotal = computedEditItems.reduce((s, i) => s + i.amount, 0);

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editPurchase || computedEditItems.length === 0) return;
    const chosenSeller = sellers.find((s) => s.id === editSellerId) ?? sellers[0];
    if (!chosenSeller) return;
    const paidVal = Math.min(computedEditTotal, Math.max(0, Number(editPaid) || 0));
    onUpdatePurchase(editPurchase.id, {
      sellerId: chosenSeller.id,
      seller: chosenSeller.name,
      date: editDate,
      items: computedEditItems,
      totalAmount: computedEditTotal,
      paid: paidVal,
    });
    setEditPurchase(null);
  };

  const updateDraftItem = (idx: number, patch: Partial<DraftPurchaseItem>) => {
    setDraftItems((prev) => prev.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">Purchase Management</h2>
          <p className="page-subtitle">
            Record raw scrap purchases from sellers; stock increases automatically on save.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={onOpenCreateModal}>
          <Plus size={16} /> New Purchase
        </button>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Seller</th>
                <th>Materials (purchase_items)</th>
                <th>Date</th>
                <th>Total Amount</th>
                <th>Paid</th>
                <th>Due</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => {
                const pillClass =
                  p.status === 'Paid'
                    ? 'pill-paid'
                    : p.status === 'Pending'
                      ? 'pill-pending'
                      : 'pill-partial';

                return (
                  <tr key={p.id}>
                    <td style={{ fontWeight: 600 }}>{p.id}</td>
                    <td style={{ fontWeight: 600 }}>{p.seller}</td>
                    <td>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                        {p.items.map((it) => (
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
                            {it.material}: {it.quantityKg} KG
                          </span>
                        ))}
                      </div>
                    </td>
                    <td>{p.date}</td>
                    <td style={{ fontWeight: 600 }}>{formatINR(p.totalAmount)}</td>
                    <td>{formatINR(p.paid)}</td>
                    <td style={{ fontWeight: 600, color: p.due > 0 ? '#b45309' : 'var(--text-secondary)' }}>
                      {formatINR(p.due)}
                    </td>
                    <td>
                      <span className={`pill ${pillClass}`}>{p.status}</span>
                    </td>
                    <td>
                      <div className="table-actions">
                        <button
                          type="button"
                          className="action-icon-btn action-btn-view"
                          title="View Details"
                          onClick={() => setViewPurchase(p)}
                        >
                          <Eye size={15} />
                        </button>
                        <button
                          type="button"
                          className="action-icon-btn action-btn-edit"
                          title="Edit Purchase"
                          onClick={() => openEditModal(p)}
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
                  <td colSpan={9} style={{ textAlign: 'center', padding: '28px', color: 'var(--text-muted)' }}>
                    No matching purchases found.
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

      {/* Create Multi-Item Purchase Modal */}
      {openCreateModal && (
        <div className="modal-backdrop" onClick={onCloseCreateModal}>
          <div
            className="modal-card"
            style={{ maxWidth: '620px' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h3 className="card-title">New Purchase</h3>
              <button type="button" className="action-icon-btn" onClick={onCloseCreateModal}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-grid" style={{ marginBottom: '14px' }}>
                <div className="form-group">
                  <label className="form-label">Scrap Seller</label>
                  <select
                    className="form-control"
                    value={sellerId || sellers[0]?.id || ''}
                    onChange={(e) => setSellerId(e.target.value)}
                    required
                  >
                    {sellers.length === 0 && <option value="">No sellers added yet</option>}
                    {sellers.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} (#{s.id} • {s.phone})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Purchase Date</label>
                  <input
                    type="date"
                    className="form-control"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div style={{ marginBottom: '14px' }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '8px',
                  }}
                >
                  <span className="form-label">Raw Scrap Items (purchase_items)</span>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() =>
                      setDraftItems((prev) => [
                        ...prev,
                        { material: rawMaterials[1] ?? rawMaterials[0] ?? 'Copper', quantityKg: '50', rate: '100' },
                      ])
                    }
                  >
                    <Plus size={14} /> Add Material
                  </button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <datalist id="raw-materials-list">
                    {rawMaterials.map((m) => (
                      <option key={m} value={m} />
                    ))}
                  </datalist>
                  {draftItems.map((item, idx) => {
                    const lineAmt = (Number(item.quantityKg) || 0) * (Number(item.rate) || 0);
                    return (
                      <div
                        key={idx}
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'minmax(0, 1.4fr) minmax(0, 0.7fr) minmax(0, 0.7fr) auto auto',
                          gap: '8px',
                          alignItems: 'center',
                        }}
                      >
                        <input
                          type="text"
                          list="raw-materials-list"
                          className="form-control"
                          placeholder="Material (e.g. Iron)"
                          value={item.material}
                          onChange={(e) => updateDraftItem(idx, { material: e.target.value })}
                          required
                        />
                        <input
                          type="number"
                          min="0.01"
                          step="any"
                          className="form-control"
                          placeholder="Qty KG"
                          value={item.quantityKg}
                          onChange={(e) => updateDraftItem(idx, { quantityKg: e.target.value })}
                          required
                        />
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
                          {formatINR(lineAmt)}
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

              <div className="form-grid" style={{ alignItems: 'end' }}>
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
                <div
                  style={{
                    padding: '10px 14px',
                    borderRadius: '10px',
                    background: '#f8fafc',
                    fontSize: '13.5px',
                    fontWeight: 700,
                    textAlign: 'right',
                  }}
                >
                  Total Purchase: {formatINR(computedTotal)}
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={onCloseCreateModal}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save Purchase
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Purchase Modal */}
      {viewPurchase && (
        <div className="modal-backdrop" onClick={() => setViewPurchase(null)}>
          <div className="modal-card" style={{ maxWidth: '540px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="card-title">
                Purchase #{viewPurchase.id} — {viewPurchase.seller}
              </h3>
              <button
                type="button"
                className="action-icon-btn"
                onClick={() => setViewPurchase(null)}
              >
                <X size={16} />
              </button>
            </div>
            <div className="table-wrap" style={{ marginBottom: '14px' }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Material</th>
                    <th>Qty (KG)</th>
                    <th>Rate</th>
                    <th>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {viewPurchase.items.map((it) => (
                    <tr key={it.id}>
                      <td style={{ fontWeight: 600 }}>{it.material}</td>
                      <td>{it.quantityKg}</td>
                      <td>{formatINR(it.rate)}</td>
                      <td style={{ fontWeight: 700 }}>{formatINR(it.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13.5px', padding: '10px 12px', background: '#f8fafc', borderRadius: '8px' }}>
              <span>Total: <strong>{formatINR(viewPurchase.totalAmount)}</strong></span>
              <span>Paid: <strong>{formatINR(viewPurchase.paid)}</strong></span>
              <span>Due: <strong style={{ color: '#b45309' }}>{formatINR(viewPurchase.due)}</strong></span>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setViewPurchase(null)}>
                Close
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  const target = viewPurchase;
                  setViewPurchase(null);
                  openEditModal(target);
                }}
              >
                Edit Purchase
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Full Edit Purchase Modal */}
      {editPurchase && (
        <div className="modal-backdrop" onClick={() => setEditPurchase(null)}>
          <div className="modal-card" style={{ maxWidth: '620px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="card-title">
                Edit Purchase #{editPurchase.id} — {editPurchase.seller}
              </h3>
              <button
                type="button"
                className="action-icon-btn"
                onClick={() => setEditPurchase(null)}
              >
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSaveEdit}>
              <div className="form-grid" style={{ marginBottom: '14px' }}>
                <div className="form-group">
                  <label className="form-label">Scrap Seller</label>
                  <select
                    className="form-control"
                    value={editSellerId}
                    onChange={(e) => setEditSellerId(e.target.value)}
                    required
                  >
                    {sellers.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} (#{s.id} • {s.phone})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Purchase Date</label>
                  <input
                    type="date"
                    className="form-control"
                    value={editDate}
                    onChange={(e) => setEditDate(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div style={{ marginBottom: '14px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <span className="form-label">Raw Scrap Items</span>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() =>
                      setEditItems((prev) => [
                        ...prev,
                        { material: rawMaterials[0] ?? 'Iron Scrap', quantityKg: '10', rate: '40' },
                      ])
                    }
                  >
                    <Plus size={14} /> Add Material
                  </button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {editItems.map((item, idx) => {
                    const lineAmt = (Number(item.quantityKg) || 0) * (Number(item.rate) || 0);
                    return (
                      <div
                        key={idx}
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'minmax(0, 1.4fr) minmax(0, 0.7fr) minmax(0, 0.7fr) auto auto',
                          gap: '8px',
                          alignItems: 'center',
                        }}
                      >
                        <select
                          className="form-control"
                          value={item.material}
                          onChange={(e) =>
                            setEditItems((prev) =>
                              prev.map((it, i) => (i === idx ? { ...it, material: e.target.value } : it))
                            )
                          }
                        >
                          {rawMaterials.map((m) => (
                            <option key={m} value={m}>
                              {m}
                            </option>
                          ))}
                        </select>
                        <input
                          type="number"
                          min="0.01"
                          step="any"
                          className="form-control"
                          placeholder="Qty KG"
                          value={item.quantityKg}
                          onChange={(e) =>
                            setEditItems((prev) =>
                              prev.map((it, i) => (i === idx ? { ...it, quantityKg: e.target.value } : it))
                            )
                          }
                          required
                        />
                        <input
                          type="number"
                          min="0"
                          step="any"
                          className="form-control"
                          placeholder="Rate ₹"
                          value={item.rate}
                          onChange={(e) =>
                            setEditItems((prev) =>
                              prev.map((it, i) => (i === idx ? { ...it, rate: e.target.value } : it))
                            )
                          }
                          required
                        />
                        <div style={{ fontSize: '13px', fontWeight: 700, textAlign: 'right' }}>
                          {formatINR(lineAmt)}
                        </div>
                        <button
                          type="button"
                          className="action-icon-btn"
                          disabled={editItems.length === 1}
                          onClick={() => setEditItems((prev) => prev.filter((_, i) => i !== idx))}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="form-grid" style={{ alignItems: 'end' }}>
                <div className="form-group">
                  <label className="form-label">Paid Amount (₹)</label>
                  <input
                    type="number"
                    min="0"
                    max={computedEditTotal}
                    className="form-control"
                    value={editPaid}
                    onChange={(e) => setEditPaid(e.target.value)}
                    required
                  />
                </div>
                <div
                  style={{
                    padding: '10px 14px',
                    borderRadius: '10px',
                    background: '#f8fafc',
                    fontSize: '13.5px',
                    fontWeight: 700,
                    textAlign: 'right',
                  }}
                >
                  Total: {formatINR(computedEditTotal)}
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setEditPurchase(null)}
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
