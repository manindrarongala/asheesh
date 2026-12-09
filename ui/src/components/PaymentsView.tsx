import { Plus, X } from 'lucide-react';
import { useState } from 'react';
import { formatINR } from '../data/initialData';
import type { CustomerOrder, Party, PaymentRecord, Purchase } from '../types';

interface PaymentsViewProps {
  kind: 'Seller Payments' | 'Customer Payments';
  payments: PaymentRecord[];
  parties: Party[];
  orders?: CustomerOrder[];
  purchases?: Purchase[];
  totalDues: number;
  searchQuery: string;
  onAddPayment: (payment: Omit<PaymentRecord, 'id'>) => void;
}

export function PaymentsView({
  kind,
  payments,
  parties,
  orders = [],
  purchases = [],
  totalDues,
  searchQuery,
  onAddPayment,
}: PaymentsViewProps) {
  const isSeller = kind === 'Seller Payments';
  const [showAdd, setShowAdd] = useState(false);
  const [partyId, setPartyId] = useState(parties[0]?.id ?? '');
  const [amount, setAmount] = useState('2500');
  const [mode, setMode] = useState<'Cash' | 'UPI' | 'Bank Transfer'>('UPI');
  const [date, setDate] = useState('2026-12-08');
  const [referenceId, setReferenceId] = useState('');
  const [note, setNote] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const filtered = payments.filter((p) => {
    const q = searchQuery.toLowerCase();
    return (
      p.partyName.toLowerCase().includes(q) ||
      p.id.toLowerCase().includes(q) ||
      p.note.toLowerCase().includes(q)
    );
  });

  const activeParty = parties.find((p) => p.id === partyId) ?? parties[0];

  const openOrders = orders.filter((o) => o.due > 0);
  const openPurchases = purchases.filter((p) => p.due > 0);

  const selectedDueLimit = (() => {
    const refNum = Number(referenceId.replace('#', ''));
    if (isSeller && !Number.isNaN(refNum) && referenceId) {
      const p = purchases.find((x) => x.id === refNum);
      if (p) return p.due;
    }
    if (!isSeller && !Number.isNaN(refNum) && referenceId) {
      const o = orders.find((x) => x.id === refNum);
      if (o) return o.due;
    }
    return activeParty?.due ?? 0;
  })();

  const handleOpenAdd = () => {
    setErrorMsg('');
    if (isSeller && openPurchases[0]) {
      setReferenceId(`#${openPurchases[0].id}`);
      const matched = parties.find(
        (p) => p.id === openPurchases[0].sellerId || p.name === openPurchases[0].seller
      );
      setPartyId(matched?.id ?? parties[0]?.id ?? '');
      setAmount(String(openPurchases[0].due));
    } else if (!isSeller && openOrders[0]) {
      setReferenceId(`#${openOrders[0].id}`);
      const matched = parties.find(
        (p) => p.id === openOrders[0].customerId || p.name === openOrders[0].customer
      );
      setPartyId(matched?.id ?? parties[0]?.id ?? '');
      setAmount(String(openOrders[0].due));
    } else {
      setReferenceId('');
      setPartyId(parties[0]?.id ?? '');
      setAmount(String(parties[0]?.due ?? 0));
    }
    setShowAdd(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const chosenParty = activeParty;
    if (!chosenParty) return;

    const amt = Number(amount) || 0;
    if (amt <= 0) {
      setErrorMsg('Amount must be greater than ₹0.');
      return;
    }
    if (selectedDueLimit <= 0) {
      setErrorMsg('No remaining due balance to pay.');
      return;
    }
    if (amt > selectedDueLimit) {
      setErrorMsg(`Cannot pay more than remaining due (${formatINR(selectedDueLimit)}).`);
      return;
    }

    onAddPayment({
      partyId: chosenParty.id,
      partyName: chosenParty.name,
      amount: amt,
      mode,
      date,
      referenceId: referenceId || 'On Account',
      note: note || (isSeller ? 'Seller due payment' : 'Customer payment received'),
    });
    setShowAdd(false);
    setNote('');
    setReferenceId('');
    setErrorMsg('');
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">{kind}</h2>
          <p className="page-subtitle">
            {isSeller
              ? `Track payouts to scrap sellers. Outstanding Seller Dues: ${formatINR(totalDues)}`
              : `Track collections from customers. Outstanding Customer Dues: ${formatINR(totalDues)}`}
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={handleOpenAdd}>
          <Plus size={16} /> {isSeller ? 'Pay Seller' : 'Record Receipt'}
        </button>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Payment ID</th>
                <th>{isSeller ? 'Seller' : 'Customer'}</th>
                <th>Date</th>
                <th>Mode</th>
                <th>Reference</th>
                <th>Amount</th>
                <th>Note</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => (
                <tr key={p.id}>
                  <td style={{ fontWeight: 600 }}>{p.id}</td>
                  <td style={{ fontWeight: 600 }}>
                    {p.partyName}{' '}
                    {p.partyId && (
                      <span style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                        (#{p.partyId})
                      </span>
                    )}
                  </td>
                  <td>{p.date}</td>
                  <td>
                    <span className="pill pill-purchase">{p.mode}</span>
                  </td>
                  <td style={{ color: 'var(--text-secondary)' }}>{p.referenceId}</td>
                  <td style={{ fontWeight: 700, color: isSeller ? '#c2410c' : '#15803d' }}>
                    {formatINR(p.amount)}
                  </td>
                  <td style={{ color: 'var(--text-secondary)' }}>{p.note}</td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '28px', color: 'var(--text-muted)' }}>
                    No payments recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showAdd && (
        <div className="modal-backdrop" onClick={() => setShowAdd(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="card-title">{isSeller ? 'Record Seller Payout' : 'Record Customer Payment'}</h3>
              <button type="button" className="action-icon-btn" onClick={() => setShowAdd(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              {errorMsg && (
                <div
                  style={{
                    marginBottom: '12px',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    background: '#fee2e2',
                    color: '#b91c1c',
                    fontSize: '12.5px',
                    fontWeight: 600,
                  }}
                >
                  {errorMsg}
                </div>
              )}
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">{isSeller ? 'Seller' : 'Customer'}</label>
                  <select
                    className="form-control"
                    value={activeParty?.id ?? ''}
                    onChange={(e) => {
                      setPartyId(e.target.value);
                      setErrorMsg('');
                    }}
                    required
                  >
                    {parties.length === 0 && <option value="">No records yet</option>}
                    {parties.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} (#{p.id} • Due: {formatINR(p.due)})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">
                    Amount (₹) — Max: {formatINR(selectedDueLimit)}
                  </label>
                  <input
                    type="number"
                    min="1"
                    max={selectedDueLimit > 0 ? selectedDueLimit : undefined}
                    className="form-control"
                    value={amount}
                    onChange={(e) => {
                      setAmount(e.target.value);
                      setErrorMsg('');
                    }}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Payment Mode</label>
                  <select
                    className="form-control"
                    value={mode}
                    onChange={(e) => setMode(e.target.value as 'Cash' | 'UPI' | 'Bank Transfer')}
                  >
                    <option value="UPI">UPI</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Cash">Cash</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Payment Date</label>
                  <input
                    type="date"
                    className="form-control"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    required
                  />
                </div>
                {isSeller && openPurchases.length > 0 && (
                  <div className="form-group full">
                    <label className="form-label">Purchase ID (purchases with due)</label>
                    <select
                      className="form-control"
                      value={referenceId}
                      onChange={(e) => {
                        setReferenceId(e.target.value);
                        const match = openPurchases.find((p) => `#${p.id}` === e.target.value);
                        if (match) {
                          const sellerMatch = parties.find(
                            (s) => s.id === match.sellerId || s.name === match.seller
                          );
                          if (sellerMatch) setPartyId(sellerMatch.id);
                          setAmount(String(match.due));
                        }
                        setErrorMsg('');
                      }}
                    >
                      {openPurchases.map((p) => (
                        <option key={p.id} value={`#${p.id}`}>
                          Purchase #{p.id} — {p.seller} (Due: {formatINR(p.due)})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                {!isSeller && openOrders.length > 0 && (
                  <div className="form-group full">
                    <label className="form-label">Order ID (customer_orders with due)</label>
                    <select
                      className="form-control"
                      value={referenceId}
                      onChange={(e) => {
                        setReferenceId(e.target.value);
                        const match = openOrders.find((o) => `#${o.id}` === e.target.value);
                        if (match) {
                          const custMatch = parties.find(
                            (c) => c.id === match.customerId || c.name === match.customer
                          );
                          if (custMatch) setPartyId(custMatch.id);
                          setAmount(String(match.due));
                        }
                        setErrorMsg('');
                      }}
                    >
                      {openOrders.map((o) => (
                        <option key={o.id} value={`#${o.id}`}>
                          Order #{o.id} — {o.customer} (Due: {formatINR(o.due)})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <div className="form-group full">
                  <label className="form-label">Note / Reference</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Partial settlement"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowAdd(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
