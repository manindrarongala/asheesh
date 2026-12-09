import { AlertTriangle, CheckCircle2, Eye, Flame, Plus, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import type { InventoryItem, MeltingBatch, MeltingBatchItem } from '../types';

interface MeltingViewProps {
  batches: MeltingBatch[];
  inventory: InventoryItem[];
  rawMaterials: string[];
  finishedProducts: string[];
  searchQuery: string;
  onAddBatch: (batch: Omit<MeltingBatch, 'id' | 'lossKg'>) => Promise<string | null> | string | null;
}

interface DraftRow {
  material: string;
  quantity: string;
}

export function MeltingView({
  batches,
  inventory,
  rawMaterials,
  finishedProducts,
  searchQuery,
  onAddBatch,
}: MeltingViewProps) {
  const [meltingDate, setMeltingDate] = useState('2026-12-09');
  const [description, setDescription] = useState('Iron melting');
  const [inputs, setInputs] = useState<DraftRow[]>([
    { material: rawMaterials[0] ?? 'Iron', quantity: '60' },
  ]);
  const [outputs, setOutputs] = useState<DraftRow[]>([
    { material: finishedProducts[0] ?? 'Iron', quantity: '50' },
  ]);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [viewBatch, setViewBatch] = useState<MeltingBatch | null>(null);

  const usedNum = inputs.reduce((s, r) => s + Math.max(0, Number(r.quantity) || 0), 0);
  const producedNum = outputs.reduce((s, r) => s + Math.max(0, Number(r.quantity) || 0), 0);
  const lossKg = Math.max(0, usedNum - producedNum);
  const yieldPct = usedNum > 0 ? Math.round((producedNum / usedNum) * 100) : 0;
  const lossPct = usedNum > 0 ? 100 - yieldPct : 0;

  const filteredBatches = batches.filter((b) => {
    const q = searchQuery.toLowerCase();
    const text = [
      b.description,
      ...b.inputs.map((i) => i.material),
      ...b.outputs.map((o) => o.material),
      String(b.id),
    ]
      .join(' ')
      .toLowerCase();
    return text.includes(q);
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (usedNum <= 0) return;

    const parsedInputs: MeltingBatchItem[] = inputs.map((i) => ({
      material: i.material.trim(),
      quantity: Math.max(0, Number(i.quantity) || 0),
    }));
    const parsedOutputs: MeltingBatchItem[] = outputs.map((o) => ({
      material: o.material.trim(),
      quantity: Math.max(0, Number(o.quantity) || 0),
    }));

    if (parsedInputs.some((i) => !i.material) || parsedOutputs.some((o) => !o.material)) {
      setNotice({ type: 'err', text: 'Please enter material names for all inputs and outputs.' });
      return;
    }

    const error = await onAddBatch({
      date: meltingDate,
      description: description.trim() || 'Melting batch',
      inputs: parsedInputs,
      outputs: parsedOutputs,
    });

    if (error) {
      setNotice({ type: 'err', text: error });
    } else {
      setNotice({
        type: 'ok',
        text: `Batch saved: ${usedNum} KG raw − ${producedNum} KG finished = ${lossKg} KG melting loss`,
      });
    }
    setTimeout(() => setNotice(null), 4500);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">Melting / Processing</h2>
          <p className="page-subtitle">
            Track raw scrap given to melting, finished products received, and melting loss (Original Raw − Finished).
          </p>
        </div>
      </div>

      {notice && (
        <div
          style={{
            marginBottom: '16px',
            padding: '12px 16px',
            borderRadius: '10px',
            background: notice.type === 'ok' ? '#dcfce7' : '#fee2e2',
            color: notice.type === 'ok' ? '#15803d' : '#b91c1c',
            fontWeight: 600,
            fontSize: '13.5px',
          }}
        >
          {notice.text}
        </div>
      )}

      <div className="melting-layout">
        <form className="card" onSubmit={handleSubmit}>
          <div className="form-grid" style={{ marginBottom: '16px' }}>
            <div className="form-group">
              <label className="form-label">Melting Date</label>
              <input
                type="date"
                className="form-control"
                value={meltingDate}
                onChange={(e) => setMeltingDate(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Batch Description</label>
              <input
                type="text"
                className="form-control"
                placeholder="e.g. Iron melting"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
          </div>

          {/* Inputs (melting_inputs) */}
          <div style={{ marginBottom: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <span className="form-label">Original Raw Scrap Given (melting_inputs)</span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() =>
                  setInputs((prev) => [
                    ...prev,
                    { material: rawMaterials[1] ?? rawMaterials[0] ?? 'Copper', quantity: '20' },
                  ])
                }
              >
                <Plus size={14} /> Add Raw Input
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <datalist id="melting-raw-list">
                {rawMaterials.map((rm) => (
                  <option key={rm} value={rm} />
                ))}
              </datalist>
              {inputs.map((inp, idx) => {
                const stock = inventory.find(
                  (it) => it.item.toLowerCase() === inp.material.toLowerCase()
                )?.availableStock ?? 0;
                return (
                  <div
                    key={idx}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'minmax(0, 1.5fr) minmax(0, 1fr) auto auto',
                      gap: '8px',
                      alignItems: 'center',
                    }}
                  >
                    <input
                      type="text"
                      list="melting-raw-list"
                      className="form-control"
                      placeholder="Material (e.g. Iron)"
                      value={inp.material}
                      onChange={(e) =>
                        setInputs((prev) =>
                          prev.map((r, i) => (i === idx ? { ...r, material: e.target.value } : r))
                        )
                      }
                      required
                    />
                    <input
                      type="number"
                      min="0.01"
                      step="any"
                      className="form-control"
                      placeholder="Qty Used (KG)"
                      value={inp.quantity}
                      onChange={(e) =>
                        setInputs((prev) =>
                          prev.map((r, i) => (i === idx ? { ...r, quantity: e.target.value } : r))
                        )
                      }
                      required
                    />
                    <span style={{ fontSize: '12px', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                      Avail: {stock} KG
                    </span>
                    <button
                      type="button"
                      className="action-icon-btn"
                      disabled={inputs.length === 1}
                      onClick={() => setInputs((prev) => prev.filter((_, i) => i !== idx))}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Outputs (melting_outputs) */}
          <div style={{ marginBottom: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <span className="form-label">Finished Product Received (melting_outputs)</span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() =>
                  setOutputs((prev) => [
                    ...prev,
                    { material: finishedProducts[1] ?? 'Copper', quantity: '18' },
                  ])
                }
              >
                <Plus size={14} /> Add Finished Output
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <datalist id="melting-finished-list">
                {finishedProducts.map((fp) => (
                  <option key={fp} value={fp} />
                ))}
              </datalist>
              {outputs.map((out, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'minmax(0, 1.5fr) minmax(0, 1fr) auto',
                    gap: '8px',
                    alignItems: 'center',
                  }}
                >
                  <input
                    type="text"
                    list="melting-finished-list"
                    className="form-control"
                    placeholder="Product (e.g. Iron)"
                    value={out.material}
                    onChange={(e) =>
                      setOutputs((prev) =>
                        prev.map((r, i) => (i === idx ? { ...r, material: e.target.value } : r))
                      )
                    }
                    required
                  />
                  <input
                    type="number"
                    min="0.01"
                    step="any"
                    className="form-control"
                    placeholder="Qty Produced (KG)"
                    value={out.quantity}
                    onChange={(e) =>
                      setOutputs((prev) =>
                        prev.map((r, i) => (i === idx ? { ...r, quantity: e.target.value } : r))
                      )
                    }
                    required
                  />
                  <button
                    type="button"
                    className="action-icon-btn"
                    disabled={outputs.length === 1}
                    onClick={() => setOutputs((prev) => prev.filter((_, i) => i !== idx))}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
            Save Batch
          </button>

          {/* Yield & Loss Summary Strip */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '12px',
              marginTop: '18px',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '12px 14px',
                borderRadius: '12px',
                background: '#f0fdf4',
                border: '1px solid #bbf7d0',
              }}
            >
              <CheckCircle2 size={24} color="#16a34a" />
              <div>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                  Finished Product Got
                </div>
                <div style={{ fontSize: '16px', fontWeight: 800, color: '#15803d' }}>
                  {producedNum} KG ({yieldPct}% Yield)
                </div>
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '12px 14px',
                borderRadius: '12px',
                background: '#fff7ed',
                border: '1px solid #fed7aa',
              }}
            >
              <AlertTriangle size={24} color="#ea8c1e" />
              <div>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                  Loss (Raw − Finished)
                </div>
                <div style={{ fontSize: '16px', fontWeight: 800, color: '#c2410c' }}>
                  {usedNum} − {producedNum} = {lossKg} KG
                </div>
              </div>
            </div>
          </div>
        </form>

        {/* Right-side Detailed Melting Loss Card */}
        <div className="loss-highlight-card" style={{ textAlign: 'left', alignItems: 'stretch' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
            <div
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '11px',
                background: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 2px 8px rgba(185, 28, 28, 0.1)',
              }}
            >
              <Flame size={20} color="#dc2626" />
            </div>
            <div>
              <div style={{ fontSize: '14px', fontWeight: 700, color: '#7f1d1d' }}>
                Melting Loss Calculation
              </div>
              <div style={{ fontSize: '11.5px', color: '#991b1b' }}>
                Original Raw − Finished Product
              </div>
            </div>
          </div>

          <div
            style={{
              background: 'rgba(255,255,255,0.75)',
              borderRadius: '10px',
              padding: '12px',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
              fontSize: '13px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#7f1d1d' }}>Original Raw Given:</span>
              <strong style={{ color: '#1a2433' }}>{usedNum} KG</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#15803d' }}>− Finished Got:</span>
              <strong style={{ color: '#15803d' }}>{producedNum} KG</strong>
            </div>
            <div
              style={{
                borderTop: '1px dashed #fca5a5',
                paddingTop: '8px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
              }}
            >
              <span style={{ fontWeight: 700, color: '#991b1b' }}>= Melting Loss:</span>
              <span className="loss-value" style={{ fontSize: '24px' }}>
                {lossKg} KG
              </span>
            </div>
          </div>

          <div style={{ fontSize: '12px', color: '#991b1b', textAlign: 'center', marginTop: '4px' }}>
            {usedNum > 0 ? `${lossPct}% process loss (${yieldPct}% yield)` : 'Enter input weight'}
          </div>
        </div>
      </div>

      {/* Detailed Batch History */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Recent Melting Batches (Detailed)</h3>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Batch ID</th>
                <th>Date</th>
                <th>Description</th>
                <th>Raw Given (Input)</th>
                <th>Finished Got (Output)</th>
                <th>Loss (Raw − Finished)</th>
                <th>Yield</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {filteredBatches.map((b) => {
                const totalRaw = b.inputs.reduce((s, i) => s + i.quantity, 0);
                const totalFin = b.outputs.reduce((s, o) => s + o.quantity, 0);
                const pct = totalRaw > 0 ? Math.round((totalFin / totalRaw) * 100) : 0;

                return (
                  <tr key={b.id}>
                    <td style={{ fontWeight: 700 }}>#{b.id}</td>
                    <td>{b.date}</td>
                    <td>{b.description}</td>
                    <td>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                        {b.inputs.map((i, idx) => (
                          <span key={idx} className="pill pill-purchase">
                            {i.material}: {i.quantity} KG
                          </span>
                        ))}
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                        {b.outputs.map((o, idx) => (
                          <span key={idx} className="pill pill-paid">
                            {o.material}: {o.quantity} KG
                          </span>
                        ))}
                      </div>
                    </td>
                    <td>
                      <span className="pill pill-partial">
                        {totalRaw} − {totalFin} = {b.lossKg} KG
                      </span>
                    </td>
                    <td style={{ fontWeight: 700, color: '#15803d' }}>{pct}%</td>
                    <td>
                      <button
                        type="button"
                        className="action-icon-btn action-btn-view"
                        title="View Batch Details"
                        onClick={() => setViewBatch(b)}
                      >
                        <Eye size={15} />
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filteredBatches.length === 0 && (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: '28px', color: 'var(--text-muted)' }}>
                    No melting batches recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detailed Batch Breakdown Modal */}
      {viewBatch && (
        <div className="modal-backdrop" onClick={() => setViewBatch(null)}>
          <div className="modal-card" style={{ maxWidth: '560px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="card-title">
                Melting Batch #{viewBatch.id} — {viewBatch.description}
              </h3>
              <button
                type="button"
                className="action-icon-btn"
                onClick={() => setViewBatch(null)}
              >
                <X size={16} />
              </button>
            </div>
            <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '14px' }}>
              Melting Date: <strong>{viewBatch.date}</strong>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '16px' }}>
              <div style={{ background: '#eff6ff', borderRadius: '10px', padding: '12px' }}>
                <div style={{ fontSize: '12px', fontWeight: 700, color: '#1d4ed8', marginBottom: '6px' }}>
                  Original Raw Given
                </div>
                {viewBatch.inputs.map((i, idx) => (
                  <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '4px' }}>
                    <span>{i.material}</span>
                    <strong>{i.quantity} KG</strong>
                  </div>
                ))}
              </div>
              <div style={{ background: '#f0fdf4', borderRadius: '10px', padding: '12px' }}>
                <div style={{ fontSize: '12px', fontWeight: 700, color: '#15803d', marginBottom: '6px' }}>
                  Finished Product Got
                </div>
                {viewBatch.outputs.map((o, idx) => (
                  <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '4px' }}>
                    <span>{o.material}</span>
                    <strong>{o.quantity} KG</strong>
                  </div>
                ))}
              </div>
            </div>

            {(() => {
              const rawSum = viewBatch.inputs.reduce((s, i) => s + i.quantity, 0);
              const finSum = viewBatch.outputs.reduce((s, o) => s + o.quantity, 0);
              const yPct = rawSum > 0 ? Math.round((finSum / rawSum) * 100) : 0;
              return (
                <div style={{ background: '#fff5f5', border: '1px solid #fecaca', borderRadius: '10px', padding: '12px', fontSize: '13.5px' }}>
                  <strong>Loss Calculation:</strong> {rawSum} KG (Original Raw) − {finSum} KG (Finished) ={' '}
                  <strong style={{ color: '#b91c1c' }}>{viewBatch.lossKg} KG Loss</strong> ({yPct}% Yield)
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
}
