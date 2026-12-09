import { Eye, MapPin, Pencil, Phone, Plus, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { formatINR } from '../data/initialData';
import type { Party } from '../types';

interface DirectoryViewProps {
  kind: 'Sellers' | 'Customers';
  parties: Party[];
  searchQuery: string;
  onAddParty: (party: Omit<Party, 'id' | 'totalTransactions' | 'totalAmount' | 'totalPaid' | 'due'>) => void;
  onEditParty: (id: string, updates: { name: string; phone: string; location: string }) => void;
  onDeleteParty: (party: Party) => void;
}

export function DirectoryView({
  kind,
  parties,
  searchQuery,
  onAddParty,
  onEditParty,
  onDeleteParty,
}: DirectoryViewProps) {
  const [showAdd, setShowAdd] = useState(false);
  const [viewParty, setViewParty] = useState<Party | null>(null);
  const [editParty, setEditParty] = useState<Party | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Party | null>(null);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');

  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editLocation, setEditLocation] = useState('');

  const singular = kind === 'Sellers' ? 'Seller' : 'Customer';
  const filtered = parties.filter((p) => {
    const q = searchQuery.toLowerCase();
    return (
      p.name.toLowerCase().includes(q) ||
      p.location.toLowerCase().includes(q) ||
      p.phone.toLowerCase().includes(q)
    );
  });

  const handleSubmitAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAddParty({
      name: name.trim(),
      phone: phone.trim() || '+91 90000 00000',
      location: location.trim() || 'Industrial Yard',
    });
    setName('');
    setPhone('');
    setLocation('');
    setShowAdd(false);
  };

  const openEditModal = (p: Party) => {
    setEditParty(p);
    setEditName(p.name);
    setEditPhone(p.phone);
    setEditLocation(p.location);
  };

  const handleSubmitEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editParty || !editName.trim()) return;
    onEditParty(editParty.id, {
      name: editName.trim(),
      phone: editPhone.trim(),
      location: editLocation.trim(),
    });
    setEditParty(null);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">{kind}</h2>
          <p className="page-subtitle">
            Manage {kind.toLowerCase()}, contact details, and outstanding balances.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setShowAdd(true)}>
          <Plus size={16} /> Add {singular}
        </button>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Contact</th>
                <th>{kind === 'Customers' ? 'Address' : 'Location'}</th>
                <th>{kind === 'Sellers' ? 'Purchases' : 'Orders'}</th>
                <th>Total Volume</th>
                <th>Paid</th>
                <th>Due Balance</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => (
                <tr key={p.id}>
                  <td style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>#{p.id}</td>
                  <td style={{ fontWeight: 700 }}>{p.name}</td>
                  <td>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'var(--text-secondary)' }}>
                      <Phone size={13} /> {p.phone}
                    </span>
                  </td>
                  <td>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'var(--text-secondary)' }}>
                      <MapPin size={13} /> {p.location}
                    </span>
                  </td>
                  <td>{p.totalTransactions}</td>
                  <td style={{ fontWeight: 600 }}>{formatINR(p.totalAmount)}</td>
                  <td>{formatINR(p.totalPaid)}</td>
                  <td>
                    <span className={`pill ${p.due > 0 ? 'pill-pending' : 'pill-paid'}`}>
                      {p.due > 0 ? formatINR(p.due) : 'Settled'}
                    </span>
                  </td>
                  <td>
                    <div className="table-actions">
                      <button
                        type="button"
                        className="action-icon-btn action-btn-view"
                        title={`View ${singular}`}
                        onClick={() => setViewParty(p)}
                      >
                        <Eye size={15} />
                      </button>
                      <button
                        type="button"
                        className="action-icon-btn action-btn-edit"
                        title={`Edit ${singular}`}
                        onClick={() => openEditModal(p)}
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        type="button"
                        className="action-icon-btn action-btn-delete"
                        title={`Delete ${singular}`}
                        onClick={() => setConfirmDelete(p)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', padding: '28px', color: 'var(--text-muted)' }}>
                    No matching {kind.toLowerCase()} found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* View Modal */}
      {viewParty && (
        <div className="modal-backdrop" onClick={() => setViewParty(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="card-title">{singular} Profile — {viewParty.name}</h3>
              <button type="button" className="action-icon-btn" onClick={() => setViewParty(null)}>
                <X size={16} />
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '13.5px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 12px', background: '#f8fafc', borderRadius: '9px' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Phone</span>
                <strong>{viewParty.phone}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 12px', background: '#f8fafc', borderRadius: '9px' }}>
                <span style={{ color: 'var(--text-secondary)' }}>{kind === 'Customers' ? 'Address' : 'Location'}</span>
                <strong>{viewParty.location}</strong>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', marginTop: '4px' }}>
                <div style={{ padding: '12px', background: '#eff6ff', borderRadius: '10px', textAlign: 'center' }}>
                  <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>Total Volume</div>
                  <div style={{ fontSize: '15px', fontWeight: 800, color: '#1d4ed8' }}>{formatINR(viewParty.totalAmount)}</div>
                </div>
                <div style={{ padding: '12px', background: '#f0fdf4', borderRadius: '10px', textAlign: 'center' }}>
                  <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>Paid</div>
                  <div style={{ fontSize: '15px', fontWeight: 800, color: '#15803d' }}>{formatINR(viewParty.totalPaid)}</div>
                </div>
                <div style={{ padding: '12px', background: '#fffbeb', borderRadius: '10px', textAlign: 'center' }}>
                  <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>Due</div>
                  <div style={{ fontSize: '15px', fontWeight: 800, color: '#b45309' }}>{formatINR(viewParty.due)}</div>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setViewParty(null)}>
                Close
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  const target = viewParty;
                  setViewParty(null);
                  openEditModal(target);
                }}
              >
                Edit {singular}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {editParty && (
        <div className="modal-backdrop" onClick={() => setEditParty(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="card-title">Edit {singular}</h3>
              <button type="button" className="action-icon-btn" onClick={() => setEditParty(null)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSubmitEdit}>
              <div className="form-grid">
                <div className="form-group full">
                  <label className="form-label">{singular} Name</label>
                  <input
                    type="text"
                    className="form-control"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone Number</label>
                  <input
                    type="text"
                    className="form-control"
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">{kind === 'Customers' ? 'Address' : 'Location'}</label>
                  <input
                    type="text"
                    className="form-control"
                    value={editLocation}
                    onChange={(e) => setEditLocation(e.target.value)}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEditParty(null)}>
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

      {/* Delete Confirmation Modal */}
      {confirmDelete && (
        <div className="modal-backdrop" onClick={() => setConfirmDelete(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="card-title">Delete {singular}</h3>
              <button
                type="button"
                className="action-icon-btn"
                onClick={() => setConfirmDelete(null)}
              >
                <X size={16} />
              </button>
            </div>
            <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              Are you sure you want to delete <strong>{confirmDelete.name}</strong>? All related{' '}
              {kind === 'Sellers' ? 'purchases and seller payments' : 'orders and customer payments'}{' '}
              will also be removed.
            </p>
            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setConfirmDelete(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary"
                style={{ background: '#dc2626' }}
                onClick={() => {
                  onDeleteParty(confirmDelete);
                  setConfirmDelete(null);
                }}
              >
                Delete {singular}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Modal */}
      {showAdd && (
        <div className="modal-backdrop" onClick={() => setShowAdd(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="card-title">Add {singular}</h3>
              <button type="button" className="action-icon-btn" onClick={() => setShowAdd(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSubmitAdd}>
              <div className="form-grid">
                <div className="form-group full">
                  <label className="form-label">{singular} Name</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder={`Enter ${singular.toLowerCase()} name`}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone Number</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="+91 98450 00000"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">{kind === 'Customers' ? 'Address' : 'Location'}</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder={kind === 'Customers' ? 'e.g. Bhimavaram' : 'Industrial Area'}
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowAdd(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save {singular}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
