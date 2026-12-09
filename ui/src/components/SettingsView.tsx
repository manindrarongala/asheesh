import { Save } from 'lucide-react';
import { useState } from 'react';
import type { AppSettings } from '../types';

interface SettingsViewProps {
  settings: AppSettings;
  onSaveSettings: (next: AppSettings) => void;
}

export function SettingsView({ settings, onSaveSettings }: SettingsViewProps) {
  const [form, setForm] = useState<AppSettings>(settings);
  const [saved, setSaved] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings(form);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">Settings</h2>
          <p className="page-subtitle">Configure business profile, units, and stock alert thresholds.</p>
        </div>
      </div>

      <form className="card" style={{ maxWidth: '680px' }} onSubmit={handleSubmit}>
        <div className="form-grid">
          <div className="form-group">
            <label className="form-label">Business Name</label>
            <input
              type="text"
              className="form-control"
              value={form.businessName}
              onChange={(e) => setForm({ ...form, businessName: e.target.value })}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">Owner / Manager Name</label>
            <input
              type="text"
              className="form-control"
              value={form.ownerName}
              onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">Profile Initials</label>
            <input
              type="text"
              maxLength={3}
              className="form-control"
              value={form.ownerInitials}
              onChange={(e) => setForm({ ...form, ownerInitials: e.target.value.toUpperCase() })}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">Default Currency</label>
            <input
              type="text"
              className="form-control"
              value={form.currency}
              onChange={(e) => setForm({ ...form, currency: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Weight Unit</label>
            <select
              className="form-control"
              value={form.defaultUnit}
              onChange={(e) => setForm({ ...form, defaultUnit: e.target.value })}
            >
              <option value="KG">KG (Kilograms)</option>
              <option value="MT">MT (Metric Tons)</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Default Low-Stock Alert (KG)</label>
            <input
              type="number"
              min="5"
              className="form-control"
              value={form.lowStockThreshold}
              onChange={(e) =>
                setForm({ ...form, lowStockThreshold: Math.max(5, Number(e.target.value) || 50) })
              }
            />
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '20px' }}>
          <button type="submit" className="btn btn-primary">
            <Save size={16} /> Save Settings
          </button>
          {saved && (
            <span style={{ fontSize: '13px', fontWeight: 600, color: '#15803d' }}>
              Settings saved!
            </span>
          )}
        </div>
      </form>
    </div>
  );
}
