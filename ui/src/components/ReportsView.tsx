import { BarChart3, Flame, TrendingUp } from 'lucide-react';
import { formatINR } from '../data/initialData';
import type { MeltingBatch } from '../types';

interface ReportsViewProps {
  totalPurchases: number;
  totalSales: number;
  sellerDues: number;
  customerDues: number;
  batches: MeltingBatch[];
}

export function ReportsView({
  totalPurchases,
  totalSales,
  sellerDues,
  customerDues,
  batches,
}: ReportsViewProps) {
  const grossMargin = totalSales - totalPurchases;
  const totalInputKg = batches.reduce(
    (sum, b) => sum + b.inputs.reduce((s, i) => s + i.quantity, 0),
    0
  );
  const totalProducedKg = batches.reduce(
    (sum, b) => sum + b.outputs.reduce((s, o) => s + o.quantity, 0),
    0
  );
  const totalLossKg = batches.reduce((sum, b) => sum + b.lossKg, 0);
  const avgYield = totalInputKg > 0 ? ((totalProducedKg / totalInputKg) * 100).toFixed(1) : '0';

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">Reports &amp; Analytics</h2>
          <p className="page-subtitle">Financial margin, melting yield efficiency, and dues summary.</p>
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: '18px',
          marginBottom: '20px',
        }}
      >
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
            <TrendingUp size={20} color="#16a34a" />
            <h3 className="card-title">Gross Trading Margin</h3>
          </div>
          <div style={{ fontSize: '28px', fontWeight: 800, color: '#15803d' }}>
            {formatINR(grossMargin)}
          </div>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '6px' }}>
            Sales ({formatINR(totalSales)}) minus Purchases ({formatINR(totalPurchases)})
          </p>
        </div>

        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
            <Flame size={20} color="#ea8c1e" />
            <h3 className="card-title">Melting Yield Efficiency</h3>
          </div>
          <div style={{ fontSize: '28px', fontWeight: 800, color: '#ea8c1e' }}>{avgYield}%</div>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '6px' }}>
            {totalProducedKg} KG produced from {totalInputKg} KG raw scrap ({totalLossKg} KG loss)
          </p>
        </div>

        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
            <BarChart3 size={20} color="#2563eb" />
            <h3 className="card-title">Net Dues Position</h3>
          </div>
          <div style={{ fontSize: '28px', fontWeight: 800, color: 'var(--text-primary)' }}>
            {formatINR(sellerDues - customerDues)}
          </div>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '6px' }}>
            Payable: {formatINR(sellerDues)} &bull; Receivable: {formatINR(customerDues)}
          </p>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Monthly Cashflow Breakdown</h3>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {[
            { label: 'Total Sales Revenue', value: totalSales, max: Math.max(totalSales, totalPurchases), color: '#16a34a' },
            { label: 'Total Scrap Purchases', value: totalPurchases, max: Math.max(totalSales, totalPurchases), color: '#ea8c1e' },
            { label: 'Seller Dues Pending', value: sellerDues, max: Math.max(totalSales, totalPurchases), color: '#ef4444' },
            { label: 'Customer Dues Receivable', value: customerDues, max: Math.max(totalSales, totalPurchases), color: '#0ea5e9' },
          ].map((row) => {
            const pct = row.max > 0 ? Math.min(100, Math.round((row.value / row.max) * 100)) : 0;
            return (
              <div key={row.label}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13.5px', marginBottom: '6px' }}>
                  <span style={{ fontWeight: 600 }}>{row.label}</span>
                  <span style={{ fontWeight: 700 }}>{formatINR(row.value)}</span>
                </div>
                <div style={{ height: '10px', background: '#f1f5f9', borderRadius: '999px', overflow: 'hidden' }}>
                  <div style={{ width: `${pct}%`, height: '100%', background: row.color, borderRadius: '999px' }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
