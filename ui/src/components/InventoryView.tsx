import { Box, Flame, Package, Plus, X } from 'lucide-react';
import { useState } from 'react';
import { getStockStatus } from '../data/initialData';
import type { InventoryItem, InventoryType, MeltingBatch } from '../types';

interface InventoryViewProps {
  inventory: InventoryItem[];
  batches: MeltingBatch[];
  searchQuery: string;
  onAddItem: (item: Omit<InventoryItem, 'id'>) => void;
}

interface FinishedDateRow {
  key: string;
  date: string;
  item: InventoryItem;
  rawGiven: number;
  finishedGot: number;
  loss: number;
}

function buildFinishedDateRows(
  finishedItems: InventoryItem[],
  batches: MeltingBatch[]
): FinishedDateRow[] {
  const grouped = new Map<string, FinishedDateRow>();

  for (const b of batches) {
    const batchOutTotal = b.outputs.reduce((s, o) => s + o.quantity, 0);
    const batchInTotal = b.inputs.reduce((s, i) => s + i.quantity, 0);

    for (const o of b.outputs) {
      const matchedItem = finishedItems.find(
        (fi) => fi.item.toLowerCase() === o.material.toLowerCase()
      );
      if (!matchedItem) continue;

      const share = batchOutTotal > 0 ? o.quantity / batchOutTotal : 0;
      const rawShare = Math.round(batchInTotal * share * 100) / 100;
      const key = `${b.date}__${matchedItem.item.toLowerCase()}`;
      const existing = grouped.get(key);

      if (existing) {
        existing.rawGiven = Math.round((existing.rawGiven + rawShare) * 100) / 100;
        existing.finishedGot = Math.round((existing.finishedGot + o.quantity) * 100) / 100;
        existing.loss = Math.max(
          0,
          Math.round((existing.rawGiven - existing.finishedGot) * 100) / 100
        );
      } else {
        grouped.set(key, {
          key,
          date: b.date,
          item: matchedItem,
          rawGiven: rawShare,
          finishedGot: o.quantity,
          loss: Math.max(0, Math.round((rawShare - o.quantity) * 100) / 100),
        });
      }
    }
  }

  const rows = Array.from(grouped.values()).sort((a, b) => b.date.localeCompare(a.date));

  // Include finished items that don't have any melting batches yet
  for (const fi of finishedItems) {
    const hasRow = rows.some((r) => r.item.id === fi.id);
    if (!hasRow) {
      rows.push({
        key: `none__${fi.id}`,
        date: '—',
        item: fi,
        rawGiven: 0,
        finishedGot: 0,
        loss: 0,
      });
    }
  }

  return rows;
}

export function InventoryView({
  inventory,
  batches,
  searchQuery,
  onAddItem,
}: InventoryViewProps) {
  const [activeTab, setActiveTab] = useState<InventoryType>('RAW');
  const [showAdd, setShowAdd] = useState(false);
  const [itemName, setItemName] = useState('');
  const [itemType, setItemType] = useState<InventoryType>('RAW');
  const [unit, setUnit] = useState('KG');
  const [stockQty, setStockQty] = useState('100');
  const [minThreshold, setMinThreshold] = useState('40');

  const q = searchQuery.toLowerCase();
  const rawItems = inventory.filter(
    (i) => i.type === 'RAW' && i.item.toLowerCase().includes(q)
  );
  const finishedItems = inventory.filter(
    (i) => i.type === 'FINISHED' && i.item.toLowerCase().includes(q)
  );

  const finishedDateRows = buildFinishedDateRows(finishedItems, batches);

  const totalFinishedAvailable = finishedItems.reduce((s, i) => s + i.availableStock, 0);
  const totalRawGiven = batches.reduce(
    (s, b) => s + b.inputs.reduce((sum, inp) => sum + inp.quantity, 0),
    0
  );
  const totalFinishedGot = batches.reduce(
    (s, b) => s + b.outputs.reduce((sum, out) => sum + out.quantity, 0),
    0
  );
  const totalMeltingLoss = Math.max(0, totalRawGiven - totalFinishedGot);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemName.trim()) return;
    const qty = Math.max(0, Number(stockQty) || 0);
    onAddItem({
      item: itemName.trim(),
      type: itemType,
      unit,
      availableStock: qty,
      minThreshold: Math.max(10, Number(minThreshold) || 40),
      capacityKg: Math.max(200, qty * 2),
    });
    setItemName('');
    setShowAdd(false);
  };

  const visualCards = activeTab === 'RAW' ? rawItems : finishedItems;

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">Inventory Stock</h2>
          <p className="page-subtitle">
            Monitor available stock, raw scrap given to melting, finished output, and melting loss by date.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setShowAdd(true)}>
          <Plus size={16} /> Add Item
        </button>
      </div>

      <div className="tabs-bar">
        <button
          type="button"
          className={`tab-btn ${activeTab === 'RAW' ? 'active' : ''}`}
          onClick={() => setActiveTab('RAW')}
        >
          Raw Scrap ({rawItems.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'FINISHED' ? 'active' : ''}`}
          onClick={() => setActiveTab('FINISHED')}
        >
          Finished Products ({finishedItems.length})
        </button>
      </div>

      {/* Main Stock Table */}
      <div className="card" style={{ marginBottom: '20px' }}>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                {activeTab === 'FINISHED' && <th>Date</th>}
                <th>Item</th>
                <th>Type</th>
                <th>Unit</th>
                {activeTab === 'FINISHED' && (
                  <>
                    <th>Raw Given</th>
                    <th>Finished Got</th>
                    <th>Loss</th>
                  </>
                )}
                <th>Status</th>
                <th>Available Stock</th>
              </tr>
            </thead>
            <tbody>
              {activeTab === 'RAW' &&
                rawItems.map((row) => {
                  const status = getStockStatus(row.availableStock, row.minThreshold);
                  const pillClass =
                    status === 'OK' ? 'pill-ok' : status === 'Low' ? 'pill-low' : 'pill-out';

                  return (
                    <tr key={row.id}>
                      <td style={{ fontWeight: 600 }}>{row.item}</td>
                      <td style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>{row.type}</td>
                      <td>{row.unit}</td>
                      <td>
                        <span className={`pill ${pillClass}`}>{status}</span>
                      </td>
                      <td style={{ fontWeight: 700 }}>{row.availableStock}</td>
                    </tr>
                  );
                })}

              {activeTab === 'FINISHED' &&
                finishedDateRows.map((entry) => {
                  const status = getStockStatus(entry.item.availableStock, entry.item.minThreshold);
                  const pillClass =
                    status === 'OK' ? 'pill-ok' : status === 'Low' ? 'pill-low' : 'pill-out';

                  return (
                    <tr key={entry.key}>
                      <td style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>{entry.date}</td>
                      <td style={{ fontWeight: 600 }}>{entry.item.item}</td>
                      <td style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>{entry.item.type}</td>
                      <td>{entry.item.unit}</td>
                      <td style={{ fontWeight: 600, color: '#1d4ed8' }}>
                        {entry.rawGiven} {entry.item.unit}
                      </td>
                      <td style={{ fontWeight: 600, color: '#15803d' }}>
                        {entry.finishedGot} {entry.item.unit}
                      </td>
                      <td style={{ fontWeight: 700, color: '#b91c1c' }}>
                        {entry.loss} {entry.item.unit}
                      </td>
                      <td>
                        <span className={`pill ${pillClass}`}>{status}</span>
                      </td>
                      <td style={{ fontWeight: 700 }}>{entry.item.availableStock}</td>
                    </tr>
                  );
                })}

              {((activeTab === 'RAW' && rawItems.length === 0) ||
                (activeTab === 'FINISHED' && finishedDateRows.length === 0)) && (
                <tr>
                  <td
                    colSpan={activeTab === 'FINISHED' ? 9 : 5}
                    style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)' }}
                  >
                    No items in this category yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Visual Stock Level Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
          gap: '14px',
          marginBottom: '20px',
        }}
      >
        {visualCards.map((row) => {
          const pct = Math.min(100, Math.round((row.availableStock / row.capacityKg) * 100));
          const isRaw = row.type === 'RAW';
          const barColor =
            row.availableStock === 0
              ? '#ef4444'
              : row.availableStock <= row.minThreshold
                ? '#ea8c1e'
                : isRaw
                  ? '#3b82f6'
                  : '#22c55e';

          return (
            <div className="card" key={`card-${row.id}`} style={{ padding: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                <div
                  style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '10px',
                    background: isRaw ? '#eff6ff' : '#fff7ed',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {isRaw ? (
                    <Box size={20} color="#2563eb" />
                  ) : (
                    <Package size={20} color="#ea8c1e" />
                  )}
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '14px' }}>{row.item}</div>
                  <div style={{ fontSize: '20px', fontWeight: 800 }}>
                    {row.availableStock} {row.unit}
                  </div>
                </div>
              </div>
              <div
                style={{
                  height: '7px',
                  borderRadius: '999px',
                  background: '#eef2f6',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    width: `${pct}%`,
                    height: '100%',
                    background: barColor,
                    borderRadius: '999px',
                    transition: 'width 0.25s ease',
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Total Summary Below (Finished Products tab only) */}
      {activeTab === 'FINISHED' && (
        <div className="card">
          <div className="card-header" style={{ marginBottom: '12px' }}>
            <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Flame size={18} color="#ea8c1e" /> Total Raw, Finished &amp; Melting Loss Summary
            </h3>
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '12px',
            }}
          >
            <div style={{ padding: '14px', borderRadius: '10px', background: '#eff6ff' }}>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                Original Raw Given (Melting)
              </div>
              <div style={{ fontSize: '20px', fontWeight: 800, color: '#1d4ed8', marginTop: '4px' }}>
                {totalRawGiven} KG
              </div>
            </div>

            <div style={{ padding: '14px', borderRadius: '10px', background: '#f0fdf4' }}>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                Finished Product Got
              </div>
              <div style={{ fontSize: '20px', fontWeight: 800, color: '#15803d', marginTop: '4px' }}>
                {totalFinishedGot} KG
              </div>
            </div>

            <div style={{ padding: '14px', borderRadius: '10px', background: '#fef2f2' }}>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                Total Loss (Raw − Finished)
              </div>
              <div style={{ fontSize: '20px', fontWeight: 800, color: '#b91c1c', marginTop: '4px' }}>
                {totalMeltingLoss} KG
              </div>
            </div>

            <div
              style={{
                padding: '14px',
                borderRadius: '10px',
                background: '#f8fafc',
                border: '1px solid var(--border-light)',
              }}
            >
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                Available Finished Stock
              </div>
              <div style={{ fontSize: '20px', fontWeight: 800, marginTop: '4px' }}>
                {totalFinishedAvailable} KG
              </div>
            </div>
          </div>
        </div>
      )}

      {showAdd && (
        <div className="modal-backdrop" onClick={() => setShowAdd(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="card-title">Add Inventory Item</h3>
              <button type="button" className="action-icon-btn" onClick={() => setShowAdd(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleAdd}>
              <div className="form-grid">
                <div className="form-group full">
                  <label className="form-label">Item Name</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Iron, Copper, Steel"
                    value={itemName}
                    onChange={(e) => setItemName(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Type</label>
                  <select
                    className="form-control"
                    value={itemType}
                    onChange={(e) => setItemType(e.target.value as InventoryType)}
                  >
                    <option value="RAW">RAW</option>
                    <option value="FINISHED">FINISHED</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Unit</label>
                  <select
                    className="form-control"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                  >
                    <option value="KG">KG</option>
                    <option value="PCS">PCS</option>
                    <option value="MT">MT</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Initial Stock</label>
                  <input
                    type="number"
                    min="0"
                    className="form-control"
                    value={stockQty}
                    onChange={(e) => setStockQty(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Low Stock Alert Threshold</label>
                  <input
                    type="number"
                    min="1"
                    className="form-control"
                    value={minThreshold}
                    onChange={(e) => setMinThreshold(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowAdd(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
